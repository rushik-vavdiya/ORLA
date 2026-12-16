// Grey placeholder rows shown while a table loads. Each name in "columns" picks
// the shape of one cell, so the rows look like the ones that are coming.
const Bar = ({ className }) => <span className={`skeleton relative block ${className}`} />

const TwoLines = () => (
  <span className='grid gap-2'>
    <Bar className='h-3.5 w-32 max-w-full' />
    <Bar className='h-3 w-20' />
  </span>
)

const SHAPES = {
  avatar: (
    <span className='flex items-center gap-3.5'>
      <Bar className='size-10 shrink-0 rounded-full' />
      <TwoLines />
    </span>
  ),
  text: <TwoLines />,
  pill: <Bar className='h-6 w-24 rounded-full' />,
  line: <Bar className='h-3.5 w-24' />,
  button: <Bar className='ml-auto h-8 w-20' />
}

const TableSkeleton = ({ columns, rows = 6, label }) =>
  Array.from({ length: rows }, (_, row) => (
    // Lower rows are fainter, so the list fades out at the bottom
    <tr key={row} style={{ opacity: 1 - row * (0.7 / rows) }}>
      {columns.map((shape, column) => (
        <td key={column} className='px-4 py-4 sm:px-6'>
          {row === 0 && column === 0 && <span role='status' className='sr-only'>{label}</span>}
          <span aria-hidden='true' className='block'>{SHAPES[shape]}</span>
        </td>
      ))}
    </tr>
  ))

export default TableSkeleton
