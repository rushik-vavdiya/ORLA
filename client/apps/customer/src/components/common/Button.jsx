import { Link } from 'react-router-dom'

const scrollToHash = (hash) => {
  const id = hash.startsWith('#') ? hash.slice(1) : hash
  const target = document.getElementById(id)
  if (!target) return false
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  if (window.location.hash !== `#${id}`) {
    window.history.pushState(null, '', `#${id}`)
  }
  return true
}

const Button = ({
  link,
  label,
  type = 'black',
  height = 'h-16 max-[600px]:h-14',
  width = 'w-fit'
}) => {
  const isOrange = type === 'orange'
  const isLight = type === 'light'
  const isHashLink = typeof link === 'string' && link.startsWith('#')
  let variantClass = 'bg-ink text-ivory before:bg-clay'
  if (isOrange) {
    variantClass = 'bg-clay text-ivory before:bg-ivory hover:text-ink'
  } else if (isLight) {
    variantClass = 'bg-ivory text-ink before:bg-clay hover:text-white'
  }
  const sizeClass = isLight
    ? 'gap-4 pl-5 pr-1 text-[11px] max-[600px]:gap-3 max-[600px]:pl-4 max-[600px]:text-[10px]'
    : 'gap-[22px] pl-[30px] pr-2 text-[12.5px] max-[600px]:gap-3 max-[600px]:pl-5 max-[600px]:text-[11px]'
  const iconClass = isLight
    ? 'size-10 bg-ink text-ivory max-[600px]:size-9'
    : 'size-12 bg-ivory text-ink max-[600px]:size-10'
  const className = `group relative isolate inline-flex ${height} ${width} items-center justify-between overflow-hidden py-0 font-semibold uppercase tracking-[.1em] transition-colors before:absolute before:inset-0 before:-z-10 before:-translate-x-full before:transition-transform before:duration-[550ms] before:ease-[cubic-bezier(.22,.61,.36,1)] hover:before:translate-x-0 ${sizeClass} ${variantClass}`

  if (isHashLink) {
    return (
      <a
        href={link}
        className={className}
        onClick={event => {
          event.preventDefault()
          scrollToHash(link)
        }}
      >
        <span>{label}</span>
        <i
          className={`grid shrink-0 place-items-center rounded-full transition-transform duration-500 group-hover:-rotate-45 group-hover:scale-[1.06] ${iconClass}`}
        >
          <svg
            aria-hidden='true'
            viewBox='0 0 24 24'
            className='size-5'
            fill='none'
            stroke='currentColor'
            strokeWidth='1.6'
          >
            <path d='M5 12h14M13 6l6 6-6 6' />
          </svg>
        </i>
      </a>
    )
  }

  return (
    <Link
      to={link}
      className={className}
    >
      <span>{label}</span>
      <i
        className={`grid shrink-0 place-items-center rounded-full transition-transform duration-500 group-hover:-rotate-45 group-hover:scale-[1.06] ${iconClass}`}
      >
        <svg
          aria-hidden='true'
          viewBox='0 0 24 24'
          className='size-5'
          fill='none'
          stroke='currentColor'
          strokeWidth='1.6'
        >
          <path d='M5 12h14M13 6l6 6-6 6' />
        </svg>
      </i>
    </Link>
  )
}

export default Button
