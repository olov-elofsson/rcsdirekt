// A select value as a small coloured tag in list views, as in Twenty's tables. The colour comes
// from the value (see .rd-chip--* in custom.scss); the text is the option's Swedish label.
type Option = string | { label?: unknown; value: string }

export function Chip({ cellData, field }: { cellData?: unknown; field?: { name?: string; options?: Option[] } }) {
  if (typeof cellData !== 'string' || !cellData) return null
  const option = field?.options?.find((o) => (typeof o === 'string' ? o : o.value) === cellData)
  const label = option && typeof option === 'object' && typeof option.label === 'string' ? option.label : cellData
  return <span className={`rd-chip rd-chip--${field?.name ?? 'value'}-${cellData}`}>{label}</span>
}
