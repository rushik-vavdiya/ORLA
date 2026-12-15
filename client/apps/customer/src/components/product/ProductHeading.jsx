// Eyebrow + large heading with an italic clay accent, used by the product sections
const ProductHeading = ({
  eyebrow,
  id,
  title,
  accent,
  titleClassName = 'text-[clamp(32px,3.5vw,60px)] tracking-[-0.035em] text-ink',
  accentClassName = 'text-[1.1em] italic'
}) => (
  <>
    <p className='mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>{eyebrow}</p>
    <h2 id={id} className={`font-display font-semibold leading-[1.02] ${titleClassName}`}>
      {title}
      {accent && (
        <>
          {' '}
          <em className={`font-editorial font-normal text-clay ${accentClassName}`}>{accent}</em>
        </>
      )}
    </h2>
  </>
)

export default ProductHeading
