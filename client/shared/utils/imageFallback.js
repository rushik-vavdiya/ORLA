import placeholder from '../assets/images/image-placeholder.svg'

// Shows the ORLA placeholder whenever a picture cannot be loaded. Image errors
// do not bubble, so one capture listener covers every <img> in the app.
// An <img data-no-fallback> handles its own error.
export const installImageFallback = () => {
  window.addEventListener(
    'error',
    ({ target }) => {
      if (!(target instanceof HTMLImageElement)) return
      if ('noFallback' in target.dataset) return

      const src = target.getAttribute('src')
      if (!src || src === placeholder) return

      target.closest('picture')?.querySelectorAll('source').forEach(source => source.remove())
      target.removeAttribute('srcset')
      target.src = placeholder
    },
    true
  )
}
