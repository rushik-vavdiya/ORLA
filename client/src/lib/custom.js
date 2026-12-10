const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const ease = (value) => value < 0.5
  ? 4 * value * value * value
  : 1 - Math.pow(-2 * value + 2, 3) / 2

const frameSize = () => window.innerWidth < 700
  ? { width: 80, height: 44, radius: 18 }
  : window.innerWidth < 960
    ? { width: 62, height: 52, radius: 22 }
    : { width: 40, height: 58, radius: 28 }

const applyOpenState = (hero) => {
  const frame = hero.querySelector('[data-hero-frame]')
  const image = hero.querySelector('[data-hero-image]')
  const shade = hero.querySelector('[data-hero-shade]')
  const label = hero.querySelector('[data-hero-label]')
  const final = hero.querySelector('[data-hero-final]')
  const scrollCue = hero.querySelector('[data-hero-scroll]')
  if (frame) {
    frame.style.inset = '0'
    frame.style.borderRadius = '0px'
    frame.style.boxShadow = 'none'
  }
  if (image) image.style.transform = 'scale(1.02)'
  if (shade) shade.style.opacity = '0.6'
  if (label) label.style.opacity = '0'
  if (final) {
    final.style.opacity = '1'
    final.style.transform = 'translate3d(0,0,0)'
  }
  if (scrollCue) scrollCue.style.opacity = '0'
}

const attachHeroScene = (hero, stage) => {
  if (!hero || !stage) return undefined

  const frame = hero.querySelector('[data-hero-frame]')
  const image = hero.querySelector('[data-hero-image]')
  const shade = hero.querySelector('[data-hero-shade]')
  const label = hero.querySelector('[data-hero-label]')
  const final = hero.querySelector('[data-hero-final]')
  const scrollCue = hero.querySelector('[data-hero-scroll]')

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    applyOpenState(hero)
    return undefined
  }

  let target = 0
  let current = 0
  let animationFrame = 0
  let running = false

  const readScroll = () => {
    const total = hero.offsetHeight - window.innerHeight
    const top = hero.getBoundingClientRect().top
    target = total <= 0 ? 0 : clamp(-top / total)
  }

  const paint = () => {
    current += (target - current) * 0.09
    if (Math.abs(target - current) < 0.0005) current = target

    const progress = ease(clamp(current / 0.8))
    const { width, height, radius } = frameSize()
    const insetX = ((100 - width) / 2) * (1 - progress)
    const insetY = ((100 - height) / 2) * (1 - progress)

    frame.style.top = `${insetY.toFixed(2)}%`
    frame.style.bottom = `${insetY.toFixed(2)}%`
    frame.style.left = `${insetX.toFixed(2)}%`
    frame.style.right = `${insetX.toFixed(2)}%`
    frame.style.borderRadius = `${(radius * (1 - progress)).toFixed(1)}px`
    frame.style.boxShadow = progress >= 0.999
      ? 'none'
      : `0 ${(50 * (1 - progress)).toFixed(0)}px ${(100 * (1 - progress)).toFixed(0)}px -30px rgba(23,22,20,${(0.45 * (1 - progress)).toFixed(2)})`

    image.style.transform = `scale(${(1.12 - progress * 0.1).toFixed(3)})`
    shade.style.opacity = (0.08 + progress * 0.52).toFixed(3)

    label.style.opacity = clamp(1 - progress * 1.7).toFixed(3)
    label.style.transform = `translate3d(0,${(-progress * 26).toFixed(1)}px,0)`

    const finalOpacity = ease(clamp((current - 0.52) / 0.34))
    final.style.opacity = finalOpacity.toFixed(3)
    final.style.transform = `translate3d(0,${((1 - finalOpacity) * 34).toFixed(1)}px,0)`
    final.style.pointerEvents = finalOpacity > 0.6 ? 'auto' : 'none'

    if (scrollCue) scrollCue.style.opacity = clamp(1 - current / 0.1).toFixed(3)

    const settling = Math.abs(target - current) > 0.0005
    if (settling) animationFrame = requestAnimationFrame(paint)
    else running = false
  }

  const kick = () => {
    if (!running) {
      running = true
      animationFrame = requestAnimationFrame(paint)
    }
  }
  const onScroll = () => {
    readScroll()
    kick()
  }

  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  readScroll()
  current = target
  kick()

  return () => {
    cancelAnimationFrame(animationFrame)
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
  }
}

export default attachHeroScene
