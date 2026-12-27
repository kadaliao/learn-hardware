/** 能打字的地方才需要全选：文本框、代码编辑器。滑块虽然也是 input，但在它上面按全选会选中整页 */
const TYPING = 'textarea, .cm-editor, [contenteditable="true"], input:not([type=range], [type=checkbox], [type=radio], [type=button], [type=submit])'

/** 不让整个页面被全选。拖动选一段文字不受影响 */
export function noSelectAll() {
  addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== 'a') return
    if (!(e.target instanceof Element && e.target.closest(TYPING))) e.preventDefault()
  }, true)
  // 浏览器菜单里的“全选”不经过键盘，它从整个文档开始选
  document.addEventListener('selectstart', e => {
    if (e.target === document || e.target === document.body || e.target === document.documentElement) e.preventDefault()
  })
}
