import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { getAllCategoriesThunk } from '@shared/redux/thunks/category.thunk.js'
import Container from '../common/Container.jsx'
import SectionHeading from '../common/SectionHeading.jsx'
import { Skeleton } from '../common/Skeleton.jsx'
import { getAllProducts } from '@shared/api/products.api.js'
import { resizedImage } from '@shared/utils/image.js'
import { categoryLink } from '@shared/utils/categoryLink.js'

const tileLayouts = [
  'min-[961px]:col-start-1 min-[961px]:row-start-1 min-[961px]:row-span-2 max-[960px]:col-start-1 max-[960px]:row-start-1 max-[960px]:row-span-2',
  'min-[961px]:col-start-2 min-[961px]:row-start-1 min-[961px]:row-span-2 max-[960px]:col-start-2 max-[960px]:row-start-1 max-[960px]:row-span-2',
  'min-[961px]:col-start-3 min-[961px]:row-start-1 max-[960px]:col-start-1 max-[960px]:row-start-3',
  'min-[961px]:col-start-4 min-[961px]:row-start-1 max-[960px]:col-start-2 max-[960px]:row-start-3',
  'min-[961px]:col-start-3 min-[961px]:row-start-2 max-[960px]:col-start-1 max-[960px]:row-start-4',
  'min-[961px]:col-start-4 min-[961px]:row-start-2 max-[960px]:col-start-2 max-[960px]:row-start-4',
]

const imagePositions = [
  'object-[center_30%]',
  'object-[center_20%]',
  'object-[center_30%]', // Topwear: the upper body
  'object-[center_74%]', // Bottomwear: the trousers
  'object-[center_100%]', // Footwear: the shoes
  'object-[center_56%]' // Accessories: the belt line
]

// The four small tiles, in this order. Each name covers women's and men's items.
const groupNames = ['Topwear', 'Bottomwear', 'Footwear', 'Accessories']

const CategoryShowcaseSkeleton = () => (
  <div
    role='status'
    aria-label='Loading categories'
    className='grid grid-cols-2 auto-rows-[clamp(170px,30vw,260px)] gap-[clamp(12px,1.2vw,18px)] min-[961px]:grid-cols-4 min-[961px]:grid-rows-[repeat(2,clamp(200px,17vw,290px))] max-[600px]:auto-rows-[170px] max-[600px]:gap-[10px]'
  >
    {tileLayouts.map((layoutClass, index) => (
      <div
        key={layoutClass}
        aria-hidden='true'
        className={`relative isolate min-h-[170px] overflow-hidden bg-stone ${layoutClass}`}
      >
        <Skeleton dark className='absolute inset-0' />
        <span className='absolute bottom-[clamp(16px,1.6vw,22px)] left-[clamp(16px,1.6vw,24px)] right-[clamp(14px,1.4vw,20px)] flex items-center justify-between gap-2 max-[600px]:left-3 max-[600px]:right-[10px]'>
          <span className='flex flex-1 flex-col items-start gap-2'>
            <Skeleton
              dark
              className={`h-6 ${
                index < 2 ? 'w-2/3 max-w-36' : 'w-1/2 max-w-24'
              }`}
            />
            <Skeleton dark className='h-3 w-16' />
          </span>
          <Skeleton dark className='size-10 shrink-0 rounded-full max-[600px]:size-[26px]' />
        </span>
      </div>
    ))}
  </div>
)

const mainCategoryRank = (category) => {
  const name = category.name || ''
  if (/women|woman/i.test(name)) return 0
  if (/\bmen\b/i.test(name)) return 1
  return 2
}

const CategoryTile = ({ category, layoutIndex }) => {
  const image =
    category.mainImage ||
    category.bannerImage
  const isFeature = layoutIndex < 2
  const layoutClass = tileLayouts[layoutIndex] || ''
  const imagePosition = imagePositions[layoutIndex] || 'object-center'
  const titleClassName = isFeature
    ? 'text-[clamp(24px,2vw,32px)] max-[600px]:text-[22px] max-[360px]:text-[18px]'
    : 'text-[clamp(18px,1.35vw,22px)] max-[600px]:text-[clamp(14px,4.2vw,18px)] max-[360px]:text-[12px]'

  return (
    <Link
      // A group tile ("Jeans" for women and men) has no path, so it searches by name
      to={category.path ? categoryLink(category) : `/collection?category=${encodeURIComponent(category.slug)}`}
      aria-label={`Shop ${category.name}`}
      className={`group relative isolate block min-h-[170px] overflow-hidden bg-stone ${layoutClass}`}
    >
      {image && (
        <img
          src={resizedImage(image, 900)}
          alt={category.name}
          loading={layoutIndex < 2 ? 'eager' : 'lazy'}
          className={`absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(.22,.61,.36,1)] group-hover:scale-[1.05] ${imagePosition}`}
        />
      )}
      <span className='pointer-events-none absolute inset-0 z-[1] bg-[linear-gradient(180deg,rgba(var(--ink-rgb),0)_45%,rgba(var(--ink-rgb),.62)_100%)]' />
      <span className='absolute bottom-[clamp(16px,1.6vw,22px)] left-[clamp(16px,1.6vw,24px)] right-[clamp(14px,1.4vw,20px)] z-[2] flex items-center justify-between gap-1 text-ivory max-[600px]:left-3 max-[600px]:right-[10px] max-[600px]:gap-2'>
        <span className='flex min-w-0 flex-1 flex-col items-start gap-[2px]'>
          <span
            className={`block font-display font-semibold leading-[1.15] tracking-[-.02em] ${titleClassName}`}
          >
            {category.name}
          </span>
          <span className='text-[11px] font-semibold uppercase tracking-[.14em] text-white/80 max-[360px]:text-[10px] max-[360px]:tracking-[.1em]'>
            Shop now
          </span>
        </span>
        <span className='grid size-10 shrink-0 place-items-center rounded-full border border-ivory/60 text-ivory transition-[background-color,color,border-color,rotate] duration-[350ms] ease-[cubic-bezier(.22,.61,.36,1)] group-hover:rotate-45 group-hover:border-ivory group-hover:bg-ivory group-hover:text-ink group-focus-visible:rotate-45 group-focus-visible:border-ivory group-focus-visible:bg-ivory group-focus-visible:text-ink max-[600px]:size-[26px]'>
          <svg
            viewBox='0 0 24 24'
            aria-hidden='true'
            className='size-4 max-[600px]:size-[14px]'
            fill='none'
            stroke='currentColor'
            strokeWidth='1.6'
          >
            <path d='M7 17 17 7M9 7h8v8' />
          </svg>
        </span>
      </span>
    </Link>
  )
}

const CategoryShowcase = () => {
  const dispatch = useDispatch()
  const { categories, loading, error } = useSelector(state => state.category)
  // Photo of the top-rated product, for a group whose category has no photo
  const [fallbackImages, setFallbackImages] = useState({})

  useEffect(() => {
    dispatch(getAllCategoriesThunk())
  }, [dispatch])

  useEffect(() => {
    if (loading || categories.length === 0) return undefined

    // Only fetch a fallback photo when the category group has no image of its own
    const groupsNeedingFallback = groupNames.filter(name => {
      const matches = categories.filter(
        category => category.parent && category.name === name
      )
      return !matches.some(category => category.mainImage || category.bannerImage)
    })

    if (groupsNeedingFallback.length === 0) return undefined

    let isCurrent = true

    Promise.all(
      groupsNeedingFallback.map(name =>
        getAllProducts(1, 1, { category: name, sortBy: 'rating' })
          .then(response => {
            const products = response.data.data.products || []
            const image = products
              .map(product => product.images?.[0]?.url)
              .find(url => /^https?:/.test(url || ''))
            return [name, image]
          })
          .catch(() => [name, undefined])
      )
    ).then(entries => {
      if (isCurrent) setFallbackImages(Object.fromEntries(entries.filter(([, image]) => image)))
    })

    return () => {
      isCurrent = false
    }
  }, [categories, loading])

  const mainCategories = categories
    .filter(
      category =>
        !category.parent && /women|woman|\bmen\b/i.test(category.name || '')
    )
    .sort((a, b) => mainCategoryRank(a) - mainCategoryRank(b))
  // A group tile uses the first photo found on a category of that name
  const groupCategories = groupNames.map(name => {
    const matches = categories.filter(category => category.parent && category.name === name)
    const image = matches.map(category => category.mainImage || category.bannerImage).find(Boolean)

    return { _id: `group-${name}`, name, slug: name, mainImage: image || fallbackImages[name] }
  })
  const displayCategories = [...mainCategories.slice(0, 2), ...groupCategories]

  return (
    <Container
      as='section'
      id='categories'
      aria-labelledby='category-title'
      className='home-section'
    >
      <SectionHeading
        id='category-title'
        className='!mb-[30px] max-[960px]:gap-5'
        eyebrow='Shop by category'
        title='Begin with what '
        emphasis='you need.'
      />
      {loading && categories.length === 0 ? (
        <CategoryShowcaseSkeleton />
      ) : error && categories.length === 0 ? (
        <p role='alert'>
          {typeof error === 'string'
            ? error
            : error.message || 'Unable to load categories.'}
        </p>
      ) : (
        <div className='grid grid-cols-2 auto-rows-[clamp(170px,30vw,260px)] gap-[clamp(12px,1.2vw,18px)] min-[961px]:grid-cols-4 min-[961px]:grid-rows-[repeat(2,clamp(200px,17vw,290px))] max-[600px]:auto-rows-[170px] max-[600px]:gap-[10px]'>
          {displayCategories.map((category, layoutIndex) => (
            <CategoryTile
              key={category._id || category.id}
              category={category}
              layoutIndex={layoutIndex}
            />
          ))}
        </div>
      )}
    </Container>
  )
}

export default CategoryShowcase
