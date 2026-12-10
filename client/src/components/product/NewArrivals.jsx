import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAllProducts } from '../../features/products/redux/products.api.js'
import Container from '../ui/Container.jsx'
import ProductCard from './ProductCard.jsx'
import { ProductGridSkeleton } from '../ui/Skeleton.jsx'

const PRODUCT_COUNT = 8

const DEPARTMENTS = [
  { value: 'women', label: 'Women' },
  { value: 'men', label: 'Men' }
]

/** Home page "New arrivals": the newest pieces for women and men, switchable by tab. */
const NewArrivals = () => {
  const [department, setDepartment] = useState('women')
  // { women: { products, loading, error }, men: { ... } } — each tab loads once
  const [results, setResults] = useState({})
  const current = results[department]

  useEffect(() => {
    if (results[department]) return undefined

    let isCurrentRequest = true

    getAllProducts(1, PRODUCT_COUNT, {
      category: department,
      sortBy: 'publishedAt',
      order: 'desc'
    })
      .then(response => ({
        products: response.data.data.products,
        error: ''
      }))
      .catch(requestError => ({
        products: [],
        error:
          requestError.response?.data?.message ||
          requestError.message ||
          'Unable to load new arrivals.'
      }))
      .then(result => {
        if (isCurrentRequest) {
          setResults(previous => ({ ...previous, [department]: result }))
        }
      })

    return () => {
      isCurrentRequest = false
    }
  }, [department, results])

  const label = DEPARTMENTS.find(item => item.value === department).label

  return (
    <Container as='section' aria-labelledby='new' className='home-section'>
      <header className='mb-8 flex flex-wrap items-end justify-between gap-6 sm:mb-10'>
        <div>
          <p className='mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
            Just landed
          </p>
          <h2
            id='new'
            className='font-display text-[clamp(32px,3.5vw,60px)] font-semibold leading-[1.02] tracking-[-0.035em] text-ink'
          >
            New{' '}
            <em className='font-editorial text-[1.1em] font-normal italic text-clay'>
              arrivals
            </em>
          </h2>
        </div>

        <div
          role='tablist'
          aria-label='New arrivals by department'
          className='flex gap-2'
        >
          {DEPARTMENTS.map(item => {
            const selected = item.value === department

            return (
              <button
                key={item.value}
                id={`new-tab-${item.value}`}
                type='button'
                role='tab'
                aria-selected={selected}
                aria-controls='new-arrivals-panel'
                onClick={() => setDepartment(item.value)}
                className={`whitespace-nowrap border px-[22px] py-[10px] text-[13px] font-medium uppercase tracking-[0.12em] transition-all duration-200 ${
                  selected
                    ? 'border-ink bg-ink text-ivory'
                    : 'border-transparent text-ink hover:border-line'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </header>

      <div
        id='new-arrivals-panel'
        role='tabpanel'
        aria-labelledby={`new-tab-${department}`}
      >
        {!current ? (
          <ProductGridSkeleton
            count={PRODUCT_COUNT}
            label='Loading new arrivals'
            className='grid grid-cols-2 gap-[clamp(12px,2vw,26px)] min-[641px]:grid-cols-3 min-[901px]:grid-cols-4'
          />
        ) : current.error ? (
          <p role='alert' className='border border-bad/20 bg-bad/5 p-4 text-center text-bad'>
            {current.error}
          </p>
        ) : current.products.length === 0 ? (
          <p className='border border-dashed border-line bg-white py-20 text-center text-ink-soft'>
            New {label.toLowerCase()} pieces are on their way.
          </p>
        ) : (
          <div className='grid grid-cols-2 gap-[clamp(12px,2vw,26px)] max-[600px]:gap-x-3 max-[600px]:gap-y-[18px] min-[641px]:grid-cols-3 min-[901px]:grid-cols-4'>
            {current.products.map(product => (
              <ProductCard
                key={product._id || product.id || product.slug}
                product={product}
                layout='grid'
                href={`/products/${product.slug}`}
              />
            ))}
          </div>
        )}
      </div>

      <div className='mt-10 flex justify-center'>
        <Link
          to={`/collection?category=${department}`}
          className='group inline-flex min-h-12 items-center gap-3 border-b border-ink pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink transition-colors duration-300 hover:border-clay hover:text-clay'
        >
          Shop all {label.toLowerCase()}
          <span className='transition-transform duration-300 ease-orla group-hover:translate-x-1.5'>→</span>
        </Link>
      </div>
    </Container>
  )
}

export default NewArrivals
