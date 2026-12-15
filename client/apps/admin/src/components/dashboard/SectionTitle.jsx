const SectionTitle = ({ id, title, description }) => (
  <div className='mb-4'>
    <h2 id={id} className='font-display text-lg font-semibold tracking-[-0.02em]'>{title}</h2>
    <p className='mt-0.5 text-sm text-ink-soft'>{description}</p>
  </div>
)

export default SectionTitle
