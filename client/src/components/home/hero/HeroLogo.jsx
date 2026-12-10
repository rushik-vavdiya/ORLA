/**
 * The ORLA logo (same geometry as assets/logo.svg), animated in CSS:
 * ring + arch trace themselves, the wordmark is wiped in, the diamond pops,
 * then a small spark keeps orbiting the ring. Colours follow the brand (ink / clay).
 */
const HeroLogo = ({ className = '', tone = 'dark' }) => {
  const main = tone === 'light' ? 'var(--white)' : 'var(--ink)'
  const accent = 'var(--clay)'

  return (
  <svg viewBox='0 0 232 76' role='img' aria-label='ORLA — independent labels' className={className}>
    <defs>
      <clipPath id='orla-wordmark-wipe'>
        <rect className='logo-wipe' x='70' y='0' width='230' height='76' />
      </clipPath>
    </defs>
    <g fill='none' strokeWidth='1.35' strokeLinecap='round'>
      <circle className='logo-draw' pathLength='1' cx='35' cy='35' r='29' stroke={accent} style={{ '--d': '200ms' }} />
      <path
        className='logo-draw'
        pathLength='1'
        stroke={main}
        style={{ '--d': '700ms' }}
        d='M35 17c-8.5 0-13.5 6.1-13.5 18S26.5 53 35 53s13.5-6.1 13.5-18S43.5 17 35 17Z'
      />
    </g>
    <g className='logo-orbit' style={{ '--d': '2200ms' }}>
      <circle cx='35' cy='6' r='1.8' fill={accent} />
    </g>
    <path className='logo-pop' style={{ '--d': '1500ms' }} d='m53 49 3.2 3.2L53 55.4l-3.2-3.2Z' fill={accent} />
    <g clipPath='url(#orla-wordmark-wipe)'>
      <text x='76' y='45' fill={main} fontFamily="Georgia, 'Times New Roman', serif" fontSize='43' letterSpacing='7'>
        ORLA
      </text>
      <text className='logo-rise' style={{ '--d': '1700ms' }} x='81' y='65' fill={accent} fontFamily='Arial, sans-serif' fontSize='8.5' letterSpacing='2.65'>
        INDEPENDENT LABELS
      </text>
    </g>
  </svg>
  )
}

export default HeroLogo

