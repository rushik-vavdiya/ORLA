import Loader from '../common/Loader.jsx'

// Full-width table row for loading and empty states.
// Pass `title` (and optional `hint`) for an empty state, or children for plain text.
const TableMessage = ({ colSpan, title, hint, children }) => (
  <tr>
    <td colSpan={colSpan} className={`px-6 py-16 text-center ${title ? '' : 'text-ink-soft'}`}>
      {title ? (
        <>
          <p className='font-medium'>{title}</p>
          {hint && <p className='mt-1 text-sm text-ink-soft'>{hint}</p>}
        </>
      ) : String(children).startsWith('Loading') ? (
        <Loader label={children} className='' />
      ) : (
        children
      )}
    </td>
  </tr>
)

export default TableMessage
