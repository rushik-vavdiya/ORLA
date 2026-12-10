// The address as it is printed on a delivery label
const AddressLines = ({ address }) => (
  <address className='text-sm not-italic leading-6'>
    <strong className='font-semibold'>{address.fullName}</strong>
    <br />
    {address.addressLine1}
    {address.addressLine2 && <><br />{address.addressLine2}</>}
    <br />
    {address.city}, {address.state} {address.postalCode}
    <br />
    {address.country}
    <br />
    <span className='text-ink-soft'>{address.phone}</span>
  </address>
)

export default AddressLines
