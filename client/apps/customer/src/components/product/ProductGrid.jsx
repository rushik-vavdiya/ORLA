import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getAllProducts } from '@shared/api/products.api.js'
import { findCategory } from '@shared/utils/categoryLink.js'
import ProductCard from './ProductCard'
import { ProductGridSkeleton } from '../common/Skeleton.jsx'
import Container from '../common/Container.jsx'
import ProductHeading from './ProductHeading.jsx'
import { CURRENCY_SYMBOLS, formatPrice, fromPaise, getCurrency, toPaise } from '@shared/utils/formatPrice.js'

const FILTER_LABELS = {
  search: 'Search',
  category: 'Category',
  categories: 'Type',
  seller: 'Seller',
  minPrice: 'Min price',
  maxPrice: 'Max price',
  inStock: 'Availability'
}

const PRODUCT_LIMIT = 12
const VISIBLE_PAGE_COUNT = 5
const FILTER_QUERY_KEYS = [
  'search',
  'category',
  'categories',
  'seller',
  'minPrice',
  'maxPrice',
  'inStock',
  'sortBy',
  'order'
]

const MIXED_DEPARTMENTS = ['women', 'men']

// Fetches every department and alternates them (women, men, women, men…).
// If one department runs short, the others fill the remaining slots.
// Returns the same shape as getAllProducts so callers can treat it alike.
const fetchMixedProducts = async page => {
  const responses = await Promise.all(
    MIXED_DEPARTMENTS.map(category =>
      getAllProducts(page, PRODUCT_LIMIT, { category })
    )
  )
  const lists = responses.map(response => response.data.data.products)
  const seen = new Set()
  const products = []

  for (let index = 0; products.length < PRODUCT_LIMIT; index += 1) {
    if (lists.every(list => index >= list.length)) break
    for (const list of lists) {
      const product = list[index]
      const id = product && (product._id || product.id || product.slug)
      if (!product || seen.has(id) || products.length >= PRODUCT_LIMIT) continue
      seen.add(id)
      products.push(product)
    }
  }

  const totalProducts = responses.reduce(
    (sum, response) => sum + (response.data.data.pagination?.totalProducts || 0),
    0
  )

  return {
    data: {
      data: {
        products,
        pagination: {
          totalProducts,
          totalPages: Math.ceil(totalProducts / PRODUCT_LIMIT)
        }
      }
    }
  }
}

const ProductGrid = ({
  title,
  eyebrow,
  categories = [],
  sellers = [],
  categoryError = '',
  seller = '',
  showFilters = false,
  showPagination = true,
  defaultSort = '',
  showHeading = true,
  labelledBy = ''
} = {}) => {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const requestedPage = Number(searchParams.get('page'))
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1
  // The collection page keeps the category in the path, other pages in ?category=
  const categoryPathInUrl = useParams()['*'] || ''
  const selectedCategory = categoryPathInUrl || searchParams.get('category')?.trim() || 'all'
  const filterParams = {}
  FILTER_QUERY_KEYS.forEach(key => {
    const value = searchParams.get(key)
    if (value != null && value !== '') filterParams[key] = value
  })
  if (seller) filterParams.seller = seller
  if (categoryPathInUrl) filterParams.category = categoryPathInUrl
  // A page can start with a sort of its own until the shopper picks another
  if (defaultSort && !filterParams.sortBy) filterParams.sortBy = defaultSort
  const filtersKey = JSON.stringify(filterParams)
  const gridTitle =
    title || (selectedCategory === 'all' ? 'New arrivals' : selectedCategory)
  const [productState, setProductState] = useState(() => ({
    filtersKey,
    page,
    products: [],
    pagination: null,
    loading: true,
    error: ''
  }))
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const stateMatchesRequest =
    productState.filtersKey === filtersKey && productState.page === page
  const products = stateMatchesRequest ? productState.products : []
  const pagination = stateMatchesRequest ? productState.pagination : null
  const loading = !stateMatchesRequest || productState.loading
  const error = stateMatchesRequest ? productState.error : ''

  // Home "All" view: fetch each department and interleave them, so a fresh
  // import of one category doesn't fill the whole grid
  const mixDepartments = !showFilters && Object.keys(filterParams).length === 0

  useEffect(() => {
    let isCurrentRequest = true
    const requestFilters = JSON.parse(filtersKey)
    if (requestFilters.categories) delete requestFilters.category

    const request = mixDepartments
      ? fetchMixedProducts(page)
      : getAllProducts(page, PRODUCT_LIMIT, requestFilters)

    request
      .then(response => {
        if (isCurrentRequest) {
          setProductState({
            filtersKey,
            page,
            products: response.data.data.products,
            pagination: response.data.data.pagination,
            loading: false,
            error: ''
          })
        }
      })
      .catch(requestError => {
        if (isCurrentRequest) {
          setProductState({
            filtersKey,
            page,
            products: [],
            pagination: null,
            loading: false,
            error:
              requestError.response?.data?.message ||
              requestError.message ||
              'Unable to load products.'
          })
        }
      })

    return () => {
      isCurrentRequest = false
    }
  }, [filtersKey, page, mixDepartments])

  const filterOptions = [
    { value: 'all', label: 'All' },
    { value: 'women', label: 'Women' },
    { value: 'men', label: 'Men' }
  ]
  if (
    selectedCategory !== 'all' &&
    !filterOptions.some(
      option => option.value === selectedCategory.toLowerCase()
    )
  ) {
    filterOptions.push({
      value: selectedCategory,
      label: selectedCategory
    })
  }

  const currency = getCurrency()
  const shownPrice = key => {
    const rupees = searchParams.get(key)
    return rupees ? fromPaise(rupees * 100, currency) : ''
  }

  // Every filter change = update the URL query. Changes: { key: value | '' }.
  // An empty value removes the key. The page always goes back to 1.
  const updateQuery = (changes, keepPage = false) => {
    const nextParams = new URLSearchParams(location.search)
    if (!keepPage) nextParams.delete('page')
    Object.entries(changes).forEach(([key, value]) => {
      if (value) nextParams.set(key, value)
      else nextParams.delete(key)
    })

    let { pathname } = location

    // On the collection page the category goes into the path
    if (showFilters) {
      const category = 'category' in changes ? changes.category : selectedCategory
      pathname = category && category !== 'all' ? `/collection/${category}` : '/collection'
      nextParams.delete('category')
    }

    const search = nextParams.toString()
    navigate(
      { pathname, search: search ? `?${search}` : '' },
      { state: { keepScroll: true } } // filtering should not jump to the top
    )
  }

  const selectCategory = category =>
    updateQuery({
      category: category === 'all' ? '' : category,
      categories: ''
    })

  const applyFilters = event => {
    event.preventDefault()
    changedByForm.current = true
    const form = new FormData(event.currentTarget)
    const changes = {}

    // Only the fields that are in this form change (the search box is separate)
    FILTER_QUERY_KEYS.filter(
      key => key !== 'categories' && key !== 'seller' && form.has(key)
    ).forEach(key => {
      changes[key] = form.get(key).toString().trim()
    })

    // Prices are typed in the chosen currency, but the address and API use rupees
    for (const key of ['minPrice', 'maxPrice']) {
      if (changes[key]) {
        const saved = searchParams.get(key)
        changes[key] = String(toPaise(changes[key], currency, saved && saved * 100) / 100)
      }
    }

    // Several sellers can be checked: send them as "slug-one,slug-two"
    changes.seller = form.getAll('seller').join(',')
    changes.categories = form.getAll('categories').join(',')

    // One ticked type gets its own address: /collection/men/bottomwear-men/jeans-men
    const ticked = form.getAll('categories')
    const onlyType = ticked.length === 1 && categories.find(item => String(item._id) === ticked[0])
    if (onlyType?.path) {
      changes.category = onlyType.path
      changes.categories = ''
    }

    // The sort select holds one value like "price-asc"
    const [sortBy, order] = (form.get('sort') || '').toString().split('-')
    changes.sortBy = sortBy === 'price' || sortBy === 'rating' ? sortBy : ''
    changes.order = sortBy === 'price' ? order : ''

    updateQuery(changes)
  }

  const clearFilters = () =>
    updateQuery(Object.fromEntries(FILTER_QUERY_KEYS.map(key => [key, ''])))

  // Category tree: top-level categories first; once one is picked (or one
  // of its children), its children show as a second row
  const matchesCategory = (category, value) =>
    category.path === value.toLowerCase() ||
    category.slug?.toLowerCase() === value.toLowerCase() ||
    category.name?.toLowerCase() === value.toLowerCase()
  const parentIdOf = category => (category.parent ? String(category.parent) : '')
  const activeCategory =
    selectedCategory === 'all' ? null : findCategory(categories, selectedCategory)
  const parentCategories = categories.filter(category => !category.parent)
  // The category and its parents, top-level first: Women › Footwear › Heels
  const categoryPath = category => {
    const path = []
    let current = category
    while (current && !path.includes(current)) {
      path.unshift(current)
      const parentId = parentIdOf(current)
      current = categories.find(item => String(item._id) === parentId)
    }
    return path
  }
  const childrenOf = parentId =>
    categories.filter(category => parentId && parentIdOf(category) === parentId)
  const categoryLabel = value => {
    const category = categories.find(
      item =>
        String(item._id) === value || matchesCategory(item, value)
    )
    if (!category) return value
    return categoryPath(category).map(item => item.name).join(' › ')
  }

  const selectedStock = searchParams.get('inStock') || ''
  const selectedSellers = (searchParams.get('seller') || '').split(',')
  const selectedSort =
    searchParams.get('sortBy') === 'price'
      ? `price-${searchParams.get('order') === 'asc' ? 'asc' : 'desc'}`
      : searchParams.get('sortBy') === 'rating'
        ? 'rating'
        : 'newest'

  useEffect(() => {
    if (!mobileFiltersOpen) return undefined
    const onKeyDown = event => {
      if (event.key === 'Escape') setMobileFiltersOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [mobileFiltersOpen])

  // Filters apply live: a click applies at once, typing waits until you stop
  const applyTimer = useRef(null)
  const searchTimer = useRef(null)
  const [formVersion, setFormVersion] = useState(0)
  const changedByForm = useRef(true)

  // The URL changed from outside the form (chip, "Clear all", back button):
  // rebuild the form so its fields show the new values
  useEffect(() => {
    if (changedByForm.current) changedByForm.current = false
    else setFormVersion(version => version + 1)
  }, [location.pathname, location.search])

  const applyLive = event => {
    const form = event.currentTarget
    const isTyping = ['text', 'search', 'number'].includes(event.target.type)

    clearTimeout(applyTimer.current)
    applyTimer.current = setTimeout(
      () => form.requestSubmit(),
      isTyping ? 600 : 0
    )
  }

  useEffect(
    () => () => {
      clearTimeout(applyTimer.current)
      clearTimeout(searchTimer.current)
    },
    []
  )

  // Search box: apply 0.5 seconds after you stop typing (Enter applies at once)
  const searchProducts = (value, delay = 500) => {
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      if (value.trim() === (searchParams.get('search') || '')) return
      changedByForm.current = true // keep the box (and its cursor) as it is
      updateQuery({ search: value.trim() })
    }, delay)
  }

  const activeFilterChips = showFilters
    ? Object.entries(filterParams)
        .filter(([key]) => key !== 'sortBy' && key !== 'order')
        .map(([key, value]) => ({
          key,
          label: FILTER_LABELS[key] || key,
          value:
            key === 'inStock'
              ? value === 'true'
                ? 'In stock'
                : 'Out of stock'
              : key === 'seller'
                ? value
                    .split(',')
                    .map(slug => sellers.find(item => item.storeSlug === slug)?.storeName || slug)
                    .join(', ')
                : key === 'category'
                  ? categoryLabel(value)
                  : key === 'categories'
                    ? value
                      .split(',')
                      .map(id => categories.find(item => String(item._id) === id)?.name || id)
                      .join(', ')
                  : key === 'minPrice' || key === 'maxPrice'
                    ? formatPrice(value)
                    : value
        }))
    : []

  const removeFilter = key =>
    updateQuery(
      key === 'category' ? { category: '', categories: '' } : { [key]: '' }
    )

  const resultCount = pagination?.totalProducts ?? products.length
  const totalPages = pagination?.totalPages ?? 0
  const firstVisiblePage = Math.max(
    1,
    Math.min(page - Math.floor(VISIBLE_PAGE_COUNT / 2), totalPages - VISIBLE_PAGE_COUNT + 1)
  )
  const visiblePages = Array.from(
    { length: Math.min(VISIBLE_PAGE_COUNT, totalPages) },
    (_, index) => firstVisiblePage + index
  )
  const setPage = nextPage => {
    updateQuery({ page: nextPage === 1 ? '' : String(nextPage) }, true)
    // A new page starts from the top of the grid
    document.getElementById('products')?.scrollIntoView()
  }
  const paginationControls =
    showPagination && !loading && !error && totalPages > 1 ? (
      <nav
        aria-label='Product pagination'
        className='mt-12 flex flex-col gap-6 border-t border-line pt-6 sm:flex-row sm:items-end sm:justify-between'
      >
        <div className='flex items-end gap-4'>
          <p className='font-editorial text-3xl leading-none text-clay tabular-nums'>
            <span className='sr-only'>Showing products </span>
            {String((page - 1) * PRODUCT_LIMIT + 1).padStart(2, '0')}
            <span className='px-1.5 text-ink/35'>—</span>
            {String(Math.min(page * PRODUCT_LIMIT, resultCount)).padStart(
              2,
              '0'
            )}
          </p>
          <div className='pb-0.5'>
            <p className='text-[9px] font-semibold uppercase tracking-[0.16em] text-ink'>
              Pieces
            </p>
            <p className='mt-1 text-[11px] text-ink-soft'>
              of {resultCount} in this edit
            </p>
          </div>
        </div>
        <div className='flex items-center justify-between gap-2 sm:justify-end'>
          <button
            type='button'
            onClick={() => setPage(page - 1)}
            disabled={page <= 1}
            aria-label='Previous page'
            className='group inline-flex min-h-10 items-center gap-2 px-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-soft transition-colors hover:text-clay disabled:cursor-not-allowed disabled:opacity-35'
          >
            <span
              aria-hidden='true'
              className='text-sm transition-transform group-hover:-translate-x-1'
            >
              ←
            </span>
            <span className='hidden sm:inline'>Previous</span>
          </button>
          <div className='flex items-center gap-1'>
            {visiblePages.map(pageNumber => (
              <button
                key={pageNumber}
                type='button'
                onClick={() => setPage(pageNumber)}
                aria-current={pageNumber === page ? 'page' : undefined}
                aria-label={`Go to page ${pageNumber}`}
                className={`grid size-9 place-items-center rounded-full text-[11px] tabular-nums transition-colors ${
                  pageNumber === page
                    ? 'bg-clay text-ivory'
                    : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
                }`}
              >
                {pageNumber}
              </button>
            ))}
          </div>
          <button
            type='button'
            onClick={() => setPage(page + 1)}
            disabled={page >= totalPages}
            aria-label='Next page'
            className='group inline-flex min-h-10 items-center gap-2 px-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-soft transition-colors hover:text-clay disabled:cursor-not-allowed disabled:opacity-35'
          >
            <span className='hidden sm:inline'>Next</span>
            <span
              aria-hidden='true'
              className='text-sm transition-transform group-hover:translate-x-1'
            >
              →
            </span>
          </button>
        </div>
      </nav>
    ) : null
  const inputClass =
    'w-full border border-line bg-ivory px-3.5 py-3 text-sm outline-none transition-colors focus:border-ink focus:bg-white'
  const labelClass = 'mb-2 block text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'

  const productResults = loading ? (
    <ProductGridSkeleton
      count={8}
      className='grid grid-cols-2 gap-x-[clamp(12px,2vw,26px)] gap-y-[clamp(32px,4.5vw,64px)] min-[641px]:grid-cols-3 min-[901px]:grid-cols-4 max-[600px]:gap-x-3 max-[600px]:gap-y-9'
    />
  ) : error ? (
    <div role='alert' className='border border-bad/20 bg-bad/5 p-4 text-center text-bad'>
      {typeof error === 'string'
        ? error
        : 'Unable to load products. Please try again.'}
    </div>
  ) : products.length === 0 ? (
    <div className='flex flex-col items-center gap-4 border border-dashed border-line bg-white py-24 text-center text-ink-soft'>
      <p>No products found for these filters.</p>
      {showFilters && (
        <button
          type='button'
          onClick={clearFilters}
          className='border border-ink px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-ink hover:text-ivory'
        >
          Clear filters
        </button>
      )}
    </div>
  ) : (
    <div className='grid grid-cols-2 gap-x-[clamp(12px,2vw,26px)] gap-y-[clamp(32px,4.5vw,64px)] min-[641px]:grid-cols-3 min-[901px]:grid-cols-4 max-[600px]:gap-x-3 max-[600px]:gap-y-9'>
      {products.map(product => (
        <ProductCard
          key={product._id || product.id || product.slug}
          product={product}
          layout='grid'
          href={`/products/${product.slug}`}
        />
      ))}
    </div>
  )

  // Categories are chosen one level at a time: each pick shows what is under it
  const activePath = categoryPath(activeCategory)
  // Only one list shows: the deepest category that has something under it
  const listLevel = activePath.findLastIndex(
    category => childrenOf(String(category._id)).length > 0
  )
  const listParent = activePath[listLevel]
  const listOptions = listParent ? childrenOf(String(listParent._id)) : []
  // On the last level (nothing below any option) several can be ticked at once
  const allowMany =
    listLevel > 0 &&
    listOptions.every(category => childrenOf(String(category._id)).length === 0)
  const tickedIds = (searchParams.get('categories') || '').split(',').filter(Boolean)
  const openedType = activePath[listLevel + 1]
  const isTicked = category =>
    tickedIds.length
      ? tickedIds.includes(String(category._id))
      : category === openedType

  // Department tab (All / Men / Women): equal-width segments in one bar
  const departmentTab = (key, value, label, isActive) => (
    <button
      key={key}
      type='button'
      aria-pressed={isActive}
      onClick={() => selectCategory(value)}
      className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center px-3 text-[12px] font-semibold uppercase tracking-[0.1em] transition-colors ${
        isActive ? 'bg-ink text-ivory' : 'text-ink-soft hover:bg-stone hover:text-ink'
      }`}
    >
      {label}
    </button>
  )

  // One choice inside a level. An arrow marks a category with more below it
  const levelRow = (key, value, label, isActive, hasMore = false) => (
    <button
      key={key}
      type='button'
      aria-pressed={isActive}
      onClick={() => selectCategory(value)}
      className={`group flex w-full cursor-pointer items-center justify-between gap-3 border-b border-line/70 py-2.5 text-left text-[13px] transition-colors last:border-b-0 ${
        isActive ? 'font-semibold text-ink' : 'text-ink-soft hover:text-ink'
      }`}
    >
      <span className='flex items-center gap-2.5'>
        <span
          aria-hidden='true'
          className={`h-3.5 w-px transition-colors ${isActive ? 'bg-clay' : 'bg-transparent group-hover:bg-line'}`}
        />
        {label}
      </span>
      <span aria-hidden='true' className={`pr-1 ${isActive ? 'text-clay' : 'text-ink-soft/60'}`}>
        {hasMore ? '›' : isActive ? '✓' : ''}
      </span>
    </button>
  )

  // Last level: a tick box, part of the filter form
  const tickRow = category => {
    const ticked = isTicked(category)
    return (
      <label
        key={category._id}
        className={`group flex cursor-pointer items-center justify-between gap-3 border-b border-line/70 py-2.5 text-[13px] transition-colors last:border-b-0 has-[:focus-visible]:bg-stone ${
          ticked ? 'font-semibold text-ink' : 'text-ink-soft hover:text-ink'
        }`}
      >
        <input
          type='checkbox'
          name='categories'
          value={category._id}
          defaultChecked={ticked}
          className='sr-only'
        />
        <span className='flex items-center gap-2.5'>
          <span
            aria-hidden='true'
            className={`h-3.5 w-px transition-colors ${ticked ? 'bg-clay' : 'bg-transparent group-hover:bg-line'}`}
          />
          {category.name}
        </span>
        <span aria-hidden='true' className='pr-1 text-clay'>
          {ticked ? '✓' : ''}
        </span>
      </label>
    )
  }

  const filterFieldsetContent = (
    <>
      <fieldset>
        <legend className={labelClass}>Department</legend>
        <div className='flex border border-line bg-ivory p-1'>
          {departmentTab('all', 'all', 'All', selectedCategory === 'all')}
          {parentCategories.map(category =>
            departmentTab(
              category._id,
              category.path,
              category.name,
              category === activePath[0]
            )
          )}
        </div>
      </fieldset>

      {listParent && (
        <fieldset key={listParent._id} className='content-in'>
          <legend className={labelClass}>
            {listParent.name} — {listLevel === 0 ? 'category' : 'type'}
          </legend>

          {/* One level back, to the list this one opened from */}
          {listLevel > 0 && (
            <button
              type='button'
              onClick={() => selectCategory(activePath[listLevel - 1].path)}
              className='mb-2 flex min-h-9 cursor-pointer items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-soft transition-colors hover:text-clay'
            >
              <span aria-hidden='true'>‹</span>
              Back to {activePath[listLevel - 1].name}
            </button>
          )}

          <div className='border-y border-line'>
            {levelRow(
              'all',
              listParent.path,
              `All ${listParent.name.toLowerCase()}`,
              !openedType && tickedIds.length === 0
            )}
            {allowMany
              ? listOptions.map(tickRow)
              : listOptions.map(category =>
                  levelRow(
                    category._id,
                    category.path,
                    category.name,
                    category === openedType,
                    childrenOf(String(category._id)).length > 0
                  )
                )}
          </div>
          {/* Keeps this list open while several types are ticked */}
          {allowMany && <input type='hidden' name='category' value={listParent.path} />}
        </fieldset>
      )}

      <fieldset>
        <legend className={labelClass}>Price range ({currency})</legend>
        <div className='grid grid-cols-2 gap-2'>
          <label className='relative block'>
            <span className='sr-only'>Minimum price</span>
            <span className='pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-soft'>{CURRENCY_SYMBOLS[currency]}</span>
            <input
              name='minPrice'
              type='number'
              min='0'
              step='0.01'
              defaultValue={shownPrice('minPrice')}
              placeholder='Min'
              style={{ paddingLeft: `calc(${CURRENCY_SYMBOLS[currency].length}ch + 22px)` }}
              className={`${inputClass} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
            />
          </label>
          <label className='relative block'>
            <span className='sr-only'>Maximum price</span>
            <span className='pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-soft'>{CURRENCY_SYMBOLS[currency]}</span>
            <input
              name='maxPrice'
              type='number'
              min='0'
              step='0.01'
              defaultValue={shownPrice('maxPrice')}
              placeholder='Max'
              style={{ paddingLeft: `calc(${CURRENCY_SYMBOLS[currency].length}ch + 22px)` }}
              className={`${inputClass} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
            />
          </label>
        </div>
      </fieldset>

      {sellers.length > 0 && (
        <fieldset>
          <legend className={labelClass}>Seller</legend>
          <div className='space-y-2'>
            {sellers.map(seller => (
              <label
                key={seller._id}
                className='flex cursor-pointer items-center gap-3 border border-line bg-ivory px-3.5 py-3 text-sm transition-colors hover:border-ink'
              >
                <input
                  name='seller'
                  type='checkbox'
                  value={seller.storeSlug}
                  defaultChecked={selectedSellers.includes(seller.storeSlug)}
                  className='size-4 shrink-0 accent-ink'
                />
                {seller.storeName}
              </label>
            ))}
          </div>
        </fieldset>
      )}

            <fieldset>
        <legend className={labelClass}>Availability</legend>
        <div className='flex flex-wrap gap-2'>
          {[
            ['', 'All'],
            ['true', 'In stock'],
            ['false', 'Out of stock']
          ].map(([value, label]) => (
            <label
              key={label}
              className={`cursor-pointer border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                selectedStock === value
                  ? 'border-ink bg-ink text-ivory'
                  : 'border-line bg-ivory text-ink hover:border-ink'
              }`}
            >
              <input
                type='radio'
                name='inStock'
                value={value}
                defaultChecked={selectedStock === value}
                className='sr-only'
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className='block'>
        <span className={labelClass}>Sort by</span>
        <select
          name='sort'
          defaultValue={selectedSort}
          className={inputClass}
        >
          <option value='newest'>Newest</option>
          <option value='rating'>Top rated</option>
          <option value='price-asc'>Price: low to high</option>
          <option value='price-desc'>Price: high to low</option>
        </select>
      </label>

      <button
        type='button'
        onClick={() => setMobileFiltersOpen(false)}
        className='w-full bg-ink px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay lg:hidden'
      >
        {loading ? 'Loading…' : `Show ${resultCount} result${resultCount === 1 ? '' : 's'}`}
      </button>
    </>
  )

  const filterForm = (
    <form
      key={`${formVersion}-${currency}`}
      onChange={applyLive}
      onSubmit={applyFilters}
      className='space-y-6'
    >
      {filterFieldsetContent}
    </form>
  )

  return (
    <Container
      as='section'
      id='products'
      className='home-section'
      aria-labelledby={
        labelledBy || (showHeading ? (title ? 'all-products' : 'new') : undefined)
      }
    >
      {showHeading ? (
        <div className='mb-8 flex flex-wrap items-end justify-between gap-6 sm:mb-10'>
          <div>
            <ProductHeading
              eyebrow={eyebrow || 'Just landed'}
              id={title ? 'all-products' : 'new'}
              title={gridTitle === 'New arrivals' ? 'New' : gridTitle === 'Shop all pieces' ? 'Shop all' : gridTitle}
              accent={gridTitle === 'New arrivals' ? 'arrivals' : gridTitle === 'Shop all pieces' ? 'pieces' : null}
            />
          </div>
          {!showFilters && (
            <div
              role='group'
              aria-label='Filter products by department'
              className='flex flex-wrap gap-2'
            >
              {filterOptions.map(option => (
                <button
                  key={option.value}
                  type='button'
                  aria-pressed={
                    selectedCategory.toLowerCase() === option.value.toLowerCase()
                  }
                  onClick={() => selectCategory(option.value)}
                  className={`whitespace-nowrap border px-[22px] py-[10px] text-[13px] font-medium uppercase tracking-[0.12em] transition-all duration-200 ${
                    selectedCategory.toLowerCase() === option.value.toLowerCase()
                      ? 'border-ink bg-ink text-ivory'
                      : 'border-transparent text-ink hover:border-line'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        eyebrow && (
          <p className='mb-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
            {eyebrow}
          </p>
        )
      )}

      {showFilters ? (
        <div className='grid items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)]'>
          <aside className='hidden border border-line bg-white p-6 lg:sticky lg:top-24 lg:block'>
            <div className='mb-6 flex items-center justify-between border-b border-line pb-4'>
              <h3 className='font-display text-xl font-semibold'>Filters</h3>
              <button
                type='button'
                onClick={clearFilters}
                className='text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft underline underline-offset-4 hover:text-ink'
              >
                Clear all
              </button>
            </div>
            {categoryError && (
              <p role='alert' className='mb-4 text-xs text-bad'>
                {categoryError}
              </p>
            )}
            {filterForm}
          </aside>

          <div>
            <div className='mb-6 flex flex-wrap items-center justify-between gap-4 border border-line bg-white px-4 py-3'>
              <div className='flex flex-wrap items-center gap-3'>
                <button
                  type='button'
                  onClick={() => setMobileFiltersOpen(true)}
                  className='inline-flex items-center gap-2 border border-ink px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-ink hover:text-ivory lg:hidden'
                >
                  <svg aria-hidden='true' viewBox='0 0 24 24' className='size-4' fill='none' stroke='currentColor' strokeWidth='1.6'>
                    <path d='M4 6h16M7 12h10M10 18h4' />
                  </svg>
                  Filters
                  {activeFilterChips.length > 0 && (
                    <span className='grid size-5 place-items-center rounded-full bg-clay text-[10px] text-white'>
                      {activeFilterChips.length}
                    </span>
                  )}
                </button>
                <p className='text-[13px] text-ink-soft'>
                  {loading ? 'Loading…' : `${resultCount} result${resultCount === 1 ? '' : 's'}`}
                </p>
              </div>

              <form
                key={formVersion}
                role='search'
                onSubmit={event => {
                  event.preventDefault()
                  searchProducts(new FormData(event.currentTarget).get('search'), 0)
                }}
                className='relative w-full sm:w-80'
              >
                <svg aria-hidden='true' viewBox='0 0 24 24' className='pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft' fill='none' stroke='currentColor' strokeWidth='1.6'>
                  <circle cx='11' cy='11' r='6.5' />
                  <path d='m20 20-4.2-4.2' />
                </svg>
                <input
                  name='search'
                  type='search'
                  aria-label='Search products'
                  defaultValue={searchParams.get('search') || ''}
                  onChange={event => searchProducts(event.target.value)}
                  placeholder='Search products…'
                  className={`${inputClass} pl-10`}
                />
              </form>
            </div>

            {activeFilterChips.length > 0 && (
              <div className='mb-6 flex flex-wrap items-center gap-2'>
                {activeFilterChips.map(chip => (
                  <button
                    key={chip.key}
                    type='button'
                    onClick={() => removeFilter(chip.key)}
                    className='inline-flex items-center gap-2 border border-line bg-white px-3 py-1.5 text-[12px] text-ink transition-colors hover:border-ink'
                  >
                    <span className='text-ink-soft'>{chip.label}:</span> {chip.value}
                    <span aria-hidden='true' className='text-ink-soft'>×</span>
                  </button>
                ))}
                <button
                  type='button'
                  onClick={clearFilters}
                  className='text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-soft underline underline-offset-4 hover:text-ink'
                >
                  Clear all
                </button>
              </div>
            )}

            {productResults}
            {paginationControls}
          </div>

          {mobileFiltersOpen && (
            <div
              className='fixed inset-0 z-[110] bg-ink/45 lg:hidden'
              onClick={() => setMobileFiltersOpen(false)}
              aria-hidden='true'
            />
          )}
          <aside
            aria-label='Filters'
            aria-hidden={!mobileFiltersOpen}
            inert={!mobileFiltersOpen ? '' : undefined}
            className={`fixed bottom-0 left-0 top-0 z-[120] flex w-[min(380px,88vw)] flex-col overflow-y-auto bg-ivory transition-transform duration-500 lg:hidden ${
              mobileFiltersOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div className='flex items-center justify-between border-b border-line px-6 py-5'>
              <h3 className='font-display text-xl font-semibold'>Filters</h3>
              <button
                type='button'
                onClick={() => setMobileFiltersOpen(false)}
                aria-label='Close filters'
                className='grid h-10 w-10 place-items-center'
              >
                <svg aria-hidden='true' viewBox='0 0 24 24' className='size-5' fill='none' stroke='currentColor' strokeWidth='1.6'>
                  <path d='m6 6 12 12M18 6 6 18' />
                </svg>
              </button>
            </div>
            <div className='flex-1 px-6 py-6'>
              {categoryError && (
                <p role='alert' className='mb-4 text-xs text-bad'>
                  {categoryError}
                </p>
              )}
              {filterForm}
            </div>
          </aside>
        </div>
      ) : (
        <>
          {productResults}
          {paginationControls}
        </>
      )}
    </Container>
  )
}

export default ProductGrid
