// Horizontal bars for a short ranked list. items: [{ key, label, value, note }]
const BarList = ({ items, formatValue, color = 'bg-clay' }) => {
  const max = Math.max(...items.map(item => item.value), 1)

  return (
    <ul className='grid gap-4'>
      {items.map(item => (
        <li key={item.key}>
          <div className='flex items-baseline justify-between gap-3 text-sm'>
            <span className='truncate font-medium'>{item.label}</span>
            <span className='shrink-0 tabular-nums'>
              <strong>{formatValue(item.value)}</strong>
              {item.note && <span className='ml-2 text-xs text-ink-soft'>{item.note}</span>}
            </span>
          </div>
          <div className='mt-1.5 h-2 bg-stone/60'>
            <div className={`h-full ${color}`} style={{ width: `${Math.max(3, (item.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export default BarList
