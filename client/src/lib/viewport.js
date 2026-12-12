const subscriptions = new Set()
let frameId = null
let listening = false

const marginValue = value => {
  const parsed = Number.parseFloat(value) || 0
  return value.endsWith('%') ? (parsed / 100) * window.innerWidth : parsed
}

const getMargins = rootMargin => {
  const values = rootMargin.trim().split(/\s+/)
  const expanded =
    values.length === 1
      ? [values[0], values[0], values[0], values[0]]
      : values.length === 2
        ? [values[0], values[1], values[0], values[1]]
        : values.length === 3
          ? [values[0], values[1], values[2], values[1]]
          : values.slice(0, 4)

  return expanded.map(marginValue)
}

const isInViewport = (element, rootMargin) => {
  const rect = element.getBoundingClientRect()
  const [topMargin, rightMargin, bottomMargin, leftMargin] =
    getMargins(rootMargin)
  const rootTop = -topMargin
  const rootRight = window.innerWidth + rightMargin
  const rootBottom = window.innerHeight + bottomMargin
  const rootLeft = -leftMargin

  return (
    rect.bottom > rootTop &&
    rect.top < rootBottom &&
    rect.right > rootLeft &&
    rect.left < rootRight
  )
}

const stopListening = () => {
  if (!listening) return

  window.removeEventListener('scroll', scheduleCheck)
  window.removeEventListener('resize', scheduleCheck)
  window.removeEventListener('pageshow', scheduleCheck)
  document.removeEventListener('load', scheduleCheck, true)
  listening = false
}

const checkVisibility = () => {
  frameId = null

  subscriptions.forEach(subscription => {
    if (!isInViewport(subscription.element, subscription.rootMargin)) return

    subscriptions.delete(subscription)
    subscription.onEnter()
  })

  if (!subscriptions.size) stopListening()
}

function scheduleCheck() {
  if (frameId !== null) return
  frameId = window.requestAnimationFrame(checkVisibility)
}

const startListening = () => {
  if (listening) return

  window.addEventListener('scroll', scheduleCheck, { passive: true })
  window.addEventListener('resize', scheduleCheck)
  window.addEventListener('pageshow', scheduleCheck)
  document.addEventListener('load', scheduleCheck, true)
  listening = true
}

export const onEnterViewport = (
  element,
  onEnter,
  { rootMargin = '0px' } = {}
) => {
  const subscription = { element, onEnter, rootMargin }
  const wasEmpty = subscriptions.size === 0
  subscriptions.add(subscription)

  if (wasEmpty) startListening()
  scheduleCheck()

  return () => {
    subscriptions.delete(subscription)
    if (!subscriptions.size) {
      if (frameId !== null) window.cancelAnimationFrame(frameId)
      frameId = null
      stopListening()
    }
  }
}
