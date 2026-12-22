import { siteImages } from '@shared/assets/cloudImages.js'

// Campaign slides shown in the hero arch. `to` is where "Shop the edit" goes.
export const heroSlides = [
  { key: 'winter', label: 'The winter edit', caption: 'Tailoring for cold mornings', to: '/collection', image: siteImages['orla-campaign-desktop-wide-faces'], tablet: siteImages['orla-campaign-tablet'], mobile: siteImages['orla-campaign-mobile-4k'], alt: 'Two models in winter coats in a stone courtyard' },
  { key: 'camel', label: 'Camel season', caption: 'One blazer, five ways', to: '/collection', image: siteImages['camel-blazer'], alt: 'A camel blazer on a model' },
  { key: 'women', label: 'Women', caption: 'New labels, new silhouettes', to: '/collection/women', image: siteImages['collection-women'], alt: 'Women’s collection campaign' }
]

export const SLIDE_SECONDS = 6
