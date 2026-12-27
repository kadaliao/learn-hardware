import type { ReactNode } from 'react'
/** 极简行内标记：**加粗** 和 `代码` */
export const Rich = ({ t }: { t: string }): ReactNode => t.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((s, i) => s.startsWith('**') ? <strong key={i}>{s.slice(2, -2)}</strong> : s.startsWith('`') ? <code key={i}>{s.slice(1, -1)}</code> : s)
