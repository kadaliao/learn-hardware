import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { cpp } from '@codemirror/lang-cpp'
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { EditorState, StateEffect, StateField, type Range } from '@codemirror/state'
import { Decoration, drawSelection, EditorView, highlightActiveLineGutter, keymap, lineNumbers, type DecorationSet } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import { useEffect, useRef } from 'react'

const setMarks = StateEffect.define<{ run: number; err: number; warn: number[] }>()
const marks = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(d, tr) {
    d = d.map(tr.changes)
    for (const e of tr.effects) if (e.is(setMarks)) {
      const r: Range<Decoration>[] = [], doc = tr.state.doc
      const add = (n: number, c: string) => { if (n >= 1 && n <= doc.lines) r.push(Decoration.line({ class: c }).range(doc.line(n).from)) }
      add(e.value.run, 'ln-run'); add(e.value.err, 'ln-err'); e.value.warn.forEach(n => add(n, 'ln-warn'))
      d = Decoration.set(r, true)
    }
    return d
  },
  provide: f => EditorView.decorations.from(f),
})
const theme = EditorView.theme({
  '&': { height: '100%', fontSize: '14px', backgroundColor: 'transparent' },
  '.cm-scroller': { fontFamily: '"Red Hat Mono Variable", ui-monospace, Menlo, monospace', lineHeight: '1.62', overscrollBehavior: 'contain' },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: '#a69aa8' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#23244a' },
  '.cm-content': { caretColor: '#e23d36', paddingBottom: '80px' },
  '&.cm-focused': { outline: 'none' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { backgroundColor: '#f3cfd5 !important' },
  '.ln-run': { backgroundColor: '#ffe88f' }, '.ln-err': { backgroundColor: '#ffd3cf', boxShadow: 'inset 3px 0 #e23d36' }, '.ln-warn': { boxShadow: 'inset 3px 0 #f0742b' },
})
const hl = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.modifier], color: '#7a3fc4', fontWeight: '600' }, { tag: [t.typeName, t.standard(t.typeName)], color: '#0a7d86', fontWeight: '600' },
  { tag: [t.string, t.character], color: '#b1481c' }, { tag: t.number, color: '#c2281f' }, { tag: [t.comment, t.lineComment, t.blockComment], color: '#8a7f92', fontStyle: 'normal' },
  { tag: [t.processingInstruction, t.meta], color: '#8a5a00' }, { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#1f55b8' }, { tag: t.bool, color: '#c2281f' },
])

export function CodeEditor({ value, onChange, run = 0, err = 0, warn = [], readOnly = false }: { value: string; onChange?: (s: string) => void; run?: number; err?: number; warn?: number[]; readOnly?: boolean }) {
  const host = useRef<HTMLDivElement>(null), view = useRef<EditorView | null>(null), cb = useRef(onChange)
  cb.current = onChange
  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [lineNumbers(), highlightActiveLineGutter(), history(), drawSelection(), indentOnInput(), indentUnit.of('  '), bracketMatching(), cpp(), syntaxHighlighting(hl), theme, marks, keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          EditorState.readOnly.of(readOnly), EditorView.contentAttributes.of({ 'aria-label': '代码编辑器', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }), EditorView.updateListener.of(u => { if (u.docChanged) cb.current?.(u.state.doc.toString()) })],
      }),
    })
    view.current = v
    return () => v.destroy()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const v = view.current!; if (v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } }) }, [value])
  const wk = warn.join()
  useEffect(() => {
    const v = view.current!
    v.dispatch({ effects: setMarks.of({ run, err, warn }) })
    if (err >= 1 && err <= v.state.doc.lines) v.dispatch({ effects: EditorView.scrollIntoView(v.state.doc.line(err).from, { y: 'center' }) })
    else if (run >= 1 && run <= v.state.doc.lines) v.dispatch({ effects: EditorView.scrollIntoView(v.state.doc.line(run).from, { y: 'nearest', yMargin: 40 }) })
  }, [run, err, wk, value]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="code" ref={host} />
}
