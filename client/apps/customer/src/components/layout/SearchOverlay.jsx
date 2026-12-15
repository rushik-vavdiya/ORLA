import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getAllCategories } from '@shared/api/category.api.js'
import { getAllProducts } from '@shared/api/products.api.js'
import { formatUsdPrice } from '@shared/utils/formatPrice.js'
import { resizedImage } from '@shared/utils/image.js'
import Container from '../common/Container.jsx'

const SUGGESTION_LIMIT = 5
const DEBOUNCE_MS = 250

const SearchIcon = () => (
  <svg aria-hidden='true' viewBox='0 0 24 24' className='size-6 shrink-0' fill='none' stroke='currentColor' strokeWidth='1.4'>
    <circle cx='11' cy='11' r='6.5' />
    <path d='m20 20-4.2-4.2' />
  </svg>
)

const productPrice = product => {
  const price = Number.isFinite(Number(product.price))
    ? Number(product.price)
    : product.pricePaise != null
      ? Number(product.pricePaise) / 100
      : null

  return price == null ? '' : formatUsdPrice(price)
}

// Full-width search panel under the header: live product and category suggestions
const SearchOverlay = ({ open, onClose }) => {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const requestId = useRef(0)
  const [query, setQuery] = useState('')
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  const term = query.trim()

  // Categories are loaded once, the first time the panel opens
  useEffect(() => {
    if (!open || categories.length) return
    getAllCategories()
      .then(response => setCategories(response.data.data || []))
      .catch(() => {})
  }, [open, categories.length])

  useEffect(() => {
    if (!open) return undefined
    inputRef.current?.focus()
    const onKeyDown = event => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  // Product suggestions, requested after you stop typing. Old answers are ignored.
  useEffect(() => {
    if (!open || !term) {
      setProducts([])
      setTotal(0)
      setLoading(false)
      setFailed(false)
      return undefined
    }

    setLoading(true)
    const id = ++requestId.current
    const timer = setTimeout(() => {
      getAllProducts(1, SUGGESTION_LIMIT, { search: term })
        .then(response => {
          if (id !== requestId.current) return
          const data = response.data.data
          setProducts(data.products || [])
          setTotal(data.pagination?.totalProducts ?? (data.products || []).length)
          setFailed(false)
        })
        .catch(() => {
          if (id !== requestId.current) return
          setProducts([])
          setTotal(0)
          setFailed(true)
        })
        .finally(() => {
          if (id === requestId.current) setLoading(false)
        })
    }, DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [open, term])

  const topCategories = useMemo(() => categories.filter(category => !category.parent), [categories])

  const matchedCategories = useMemo(() => {
    if (!term) return []
    const lower = term.toLowerCase()
    return categories.filter(category => category.name.toLowerCase().includes(lower)).slice(0, 6)
  }, [categories, term])

  const close = () => {
    setQuery('')
    onClose()
  }

  const submit = event => {
    event.preventDefault()
    if (!term) return

    // A search that is exactly a category name opens that category
    const exact = categories.find(category => category.name.toLowerCase() === term.toLowerCase())
    navigate(exact ? `/collection?category=${encodeURIComponent(exact.slug)}` : `/collection?search=${encodeURIComponent(term)}`)
    close()
  }

  if (!open) return null

  const popular = topCategories.slice(0, 8)

  return (
    <>
      <div aria-hidden='true' onClick={close} className='fixed inset-0 top-20 z-[99] bg-ink/40 max-[860px]:top-16' />
      <div role='dialog' aria-label='Search' className='absolute left-0 right-0 top-full z-[100] max-h-[calc(100vh-5rem)] overflow-y-auto border-b border-line bg-white'>
        <Container className='py-8 sm:py-10'>
          <form onSubmit={submit} role='search' className='flex items-center gap-4 border-b border-ink pb-3'>
            <SearchIcon />
            <label htmlFor='site-search' className='sr-only'>Search products and categories</label>
            <input
              id='site-search'
              ref={inputRef}
              value={query}
              onChange={event => setQuery(event.target.value)}
              type='search'
              autoComplete='off'
              placeholder='Search products or categories'
              className='min-w-0 flex-1 bg-transparent font-[Inter_Tight,Inter,sans-serif] text-[clamp(22px,3.4vw,40px)] outline-none placeholder:text-ink/30 [&::-webkit-search-cancel-button]:hidden'
            />
            <button type='button' onClick={close} className='text-xs font-semibold uppercase tracking-widest hover:text-clay'>Close</button>
          </form>

          {!term && (
            <div className='mt-8'>
              <p className='text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>Shop by category</p>
              <div className='mt-4 flex flex-wrap gap-3'>
                {popular.length === 0 && <span className='text-sm text-ink-soft'>Start typing to search the store.</span>}
                {popular.map(category => (
                  <Link
                    key={category._id}
                    to={`/collection?category=${encodeURIComponent(category.slug)}`}
                    onClick={close}
                    className='border border-line px-5 py-2.5 text-sm transition-colors hover:border-ink hover:bg-ink hover:text-ivory'
                  >
                    {category.name}
                  </Link>
                ))}
                <Link
                  to='/collection'
                  onClick={close}
                  className='border border-line px-5 py-2.5 text-sm transition-colors hover:border-ink hover:bg-ink hover:text-ivory'
                >
                  Shop all
                </Link>
              </div>
            </div>
          )}

          {term && (
            <div className='mt-8 grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)]'>
              <div>
                <p className='text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>Categories</p>
                {matchedCategories.length === 0 ? (
                  <p className='mt-4 text-sm text-ink-soft'>No matching categories</p>
                ) : (
                  <ul className='mt-3 grid'>
                    {matchedCategories.map(category => (
                      <li key={category._id}>
                        <Link
                          to={`/collection?category=${encodeURIComponent(category.slug)}`}
                          onClick={close}
                          className='flex items-center justify-between border-b border-line py-3 text-sm transition-colors hover:text-clay'
                        >
                          {category.name}
                          <span aria-hidden='true'>→</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <div className='flex items-center justify-between gap-4'>
                  <p className='text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
                    Products {!loading && !failed && total > 0 && <span className='tabular-nums'>({total})</span>}
                  </p>
                  {total > products.length && (
                    <Link
                      to={`/collection?search=${encodeURIComponent(term)}`}
                      onClick={close}
                      className='text-[11px] font-semibold uppercase tracking-[0.12em] underline-offset-4 hover:text-clay hover:underline'
                    >
                      View all {total} results
                    </Link>
                  )}
                </div>

                {loading && products.length === 0 && (
                  <div className='mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5' aria-hidden='true'>
                    {Array.from({ length: SUGGESTION_LIMIT }, (_, n) => (
                      <div key={n} className='aspect-[4/5] animate-pulse bg-stone/60' />
                    ))}
                  </div>
                )}

                {!loading && failed && (
                  <p className='mt-4 text-sm text-ink-soft'>Search is unavailable right now. Press Enter to try the full results page.</p>
                )}

                {!loading && !failed && products.length === 0 && (
                  <div className='mt-4 text-sm text-ink-soft'>
                    <p>No products found for “{term}”.</p>
                    <Link to='/collection' onClick={close} className='mt-2 inline-block font-semibold text-ink underline underline-offset-4 hover:text-clay'>
                      Browse everything
                    </Link>
                  </div>
                )}

                {products.length > 0 && (
                  <ul className={`mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 ${loading ? 'opacity-60' : ''}`}>
                    {products.map(product => {
                      const image = product.images?.[0]?.url || product.image

                      return (
                        <li key={product._id || product.id || product.slug}>
                          <Link to={`/products/${product.slug || product._id || product.id}`} onClick={close} className='group block'>
                            <div className='aspect-[4/5] overflow-hidden bg-stone/50'>
                              {image && (
                                <img
                                  src={resizedImage(image, 360)}
                                  alt={product.images?.[0]?.altText || product.title || ''}
                                  loading='lazy'
                                  className='size-full object-cover transition-transform duration-500 group-hover:scale-105'
                                />
                              )}
                            </div>
                            <p className='mt-3 truncate text-sm font-medium'>{product.title || product.name}</p>
                            <p className='mt-0.5 text-[13px] text-ink-soft'>{productPrice(product)}</p>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}

                {term && (
                  <Link
                    to={`/collection?search=${encodeURIComponent(term)}`}
                    onClick={close}
                    className='mt-6 inline-flex min-h-11 items-center bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
                  >
                    Search all for “{term}”
                  </Link>
                )}
              </div>
            </div>
          )}
        </Container>
      </div>
    </>
  )
}

export default SearchOverlay
