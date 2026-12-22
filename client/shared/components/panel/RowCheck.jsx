// Checkbox used in table rows and in the header (select all)
const RowCheck = ({ label, checked, onChange }) => (
  <input type='checkbox' aria-label={label} checked={checked} onChange={onChange} className='size-4 accent-[var(--primary)]' />
)

export default RowCheck
