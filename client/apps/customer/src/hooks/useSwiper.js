import { useEffect, useState } from 'react'

let swiperLoading = null

// Loads Swiper (JS + CSS) once, only when a slider mounts
const loadSwiper = () => {
  if (!swiperLoading) {
    swiperLoading = Promise.all([
      import('swiper/react'),
      import('swiper/modules'),
      import('swiper/css'),
      import('swiper/css/scrollbar')
    ]).then(([swiperReact, swiperModules]) => ({
      Swiper: swiperReact.Swiper,
      SwiperSlide: swiperReact.SwiperSlide,
      A11y: swiperModules.A11y,
      Keyboard: swiperModules.Keyboard,
      Navigation: swiperModules.Navigation,
      Scrollbar: swiperModules.Scrollbar
    }))
  }

  return swiperLoading
}

// Returns Swiper pieces when ready; null while the chunk is loading
export const useSwiper = () => {
  const [swiper, setSwiper] = useState(null)

  useEffect(() => {
    let isCurrent = true

    loadSwiper().then(parts => {
      if (isCurrent) setSwiper(parts)
    })

    return () => {
      isCurrent = false
    }
  }, [])

  return swiper
}
