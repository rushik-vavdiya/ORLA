import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { getAllProducts } from '../../features/products/redux/products.api.js'
import ProductCard from './ProductCard'
import { ProductGridSkeleton } from '../ui/Skeleton.jsx'
import Container from '../ui/Container.jsx'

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
  showPagination = true
} = {}) => {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const requestedPage = Number(searchParams.get('page'))
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1
  const selectedCategory = searchParams.get('category')?.trim() || 'all'
  const filterParams = {}
  FILTER_QUERY_KEYS.forEach(key => {
    const value = searchParams.get(key)
    if (value != null && value !== '') filterParams[key] = value
  })
  if (seller) filterParams.seller = seller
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

  // Every filter change = update the URL query. Changes: { key: value | '' }.
  // An empty value removes the key. The page always goes back to 1.
  const updateQuery = (changes, keepPage = false) => {
    const nextParams = new URLSearchParams(location.search)
    if (!keepPage) nextParams.delete('page')
    Object.entries(changes).forEach(([key, value]) => {
      if (value) nextParams.set(key, value)
      else nextParams.delete(key)
    })
    const search = nextParams.toString()
    navigate({
      pathname: location.pathname,
      search: search ? `?${search}` : '',
      hash: '#products'
    })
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
    if (
      changes.category !== undefined &&
      changes.category !== (selectedCategory === 'all' ? '' : selectedCategory)
    ) {
      changes.categories = ''
    }

    // Several sellers can be checked: send them as "slug-one,slug-two"
    changes.seller = form.getAll('seller').join(',')
    changes.categories = form.getAll('categories').join(',')

    // The sort select holds one value like "price-asc"
    const [sortBy, order] = (form.get('sort') || '').toString().split('-')
    changes.sortBy = sortBy === 'price' ? sortBy : ''
    changes.order = sortBy === 'price' ? order : ''

    updateQuery(changes)
  }

  const clearFilters = () =>
    updateQuery(Object.fromEntries(FILTER_QUERY_KEYS.map(key => [key, ''])))

  // Category tree: top-level categories first; once one is picked (or one
  // of its children), its children show as a second row
  const matchesCategory = (category, value) =>
    category.slug?.toLowerCase() === value.toLowerCase() ||
    category.name?.toLowerCase() === value.toLowerCase()
  const parentIdOf = category => (category.parent ? String(category.parent) : '')
  const activeCategory =
    selectedCategory === 'all'
      ? null
      : categories.find(category => category.slug?.toLowerCase() === selectedCategory.toLowerCase()) ||
        categories.find(category => matchesCategory(category, selectedCategory))
  const parentCategories = categories.filter(category => !category.parent)
  const activeParentId = activeCategory
    ? parentIdOf(activeCategory) || String(activeCategory._id)
    : ''
  const activeParent = categories.find(
    category => String(category._id) === activeParentId
  )
  const childCategories = categories.filter(
    category => activeParentId && parentIdOf(category) === activeParentId
  )
  const selectedCategoryIds = (searchParams.get('categories') || '')
    .split(',')
    .filter(Boolean)
  const categoryLabel = value => {
    const category = categories.find(
      item =>
        String(item._id) === value || matchesCategory(item, value)
    )
    if (!category) return value
    const parent = categories.find(
      item => String(item._id) === parentIdOf(category)
    )
    return parent ? `${parent.name} › ${category.name}` : category.name
  }

  const selectedStock = searchParams.get('inStock') || ''
  const selectedSellers = (searchParams.get('seller') || '').split(',')
  const selectedSort =
    searchParams.get('sortBy') === 'price'
      ? `price-${searchParams.get('order') === 'asc' ? 'asc' : 'desc'}`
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
  }, [location.search])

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
                    ? value.split(',').map(categoryLabel).join(', ')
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
  const setPage = nextPage =>
    updateQuery({ page: nextPage === 1 ? '' : String(nextPage) }, true)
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
      className='grid grid-cols-2 gap-[clamp(12px,2vw,26px)] min-[641px]:grid-cols-3 min-[901px]:grid-cols-4 max-[600px]:gap-x-3 max-[600px]:gap-y-[18px]'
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
    <div className='grid grid-cols-2 gap-[clamp(12px,2vw,26px)] min-[641px]:grid-cols-3 min-[901px]:grid-cols-4 max-[600px]:gap-x-3 max-[600px]:gap-y-[18px]'>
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

  // Department tab (All / Men / Women): equal-width segments in one bar
  const departmentTab = (key, value, label, isActive) => (
    <label
      key={key}
      className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center px-3 text-[12px] font-semibold uppercase tracking-[0.1em] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink ${
        isActive ? 'bg-ink text-ivory' : 'text-ink-soft hover:bg-stone hover:text-ink'
      }`}
    >
      <input
        type='radio'
        name='category'
        value={value}
        defaultChecked={isActive}
        className='sr-only'
      />
      {label}
    </label>
  )

  // Type row: each category is independently selectable
  const typeRow = (key, value, label, isActive) => (
    <label
      key={key}
      className={`group flex cursor-pointer items-center justify-between gap-3 border-b border-line/70 py-2.5 text-[13px] transition-colors last:border-b-0 has-[:focus-visible]:bg-stone ${
        isActive ? 'font-semibold text-ink' : 'text-ink-soft hover:text-ink'
      }`}
    >
      <input
        type='checkbox'
        name='categories'
        value={value}
        defaultChecked={isActive}
        className='sr-only'
      />
      <span className='flex items-center gap-2.5'>
        <span
          aria-hidden='true'
          className={`h-3.5 w-px transition-colors ${isActive ? 'bg-clay' : 'bg-transparent group-hover:bg-line'}`}
        />
        {label}
      </span>
      <span
        aria-hidden='true'
        className={`grid size-[18px] shrink-0 place-items-center rounded-sm border text-[10px] transition-colors ${
          isActive
            ? 'border-ink bg-ink text-ivory'
            : 'border-line text-transparent group-hover:border-ink-soft'
        }`}
      >
        ✓
      </span>
    </label>
  )

  const filterFieldsetContent = (
    <>
      <fieldset>
        <legend className={labelClass}>Department</legend>
        <div className='flex border border-line bg-ivory p-1'>
          {departmentTab('all', '', 'All', selectedCategory === 'all')}
          {parentCategories.map(category =>
            departmentTab(
              category._id,
              category.slug,
              category.name,
              String(category._id) === activeParentId
            )
          )}
        </div>
      </fieldset>

      {activeParent && childCategories.length > 0 && (
        <fieldset>
          <legend className={`${labelClass} flex w-full items-baseline justify-between`}>
            <span>{activeParent.name} — type</span>
            <span className='font-normal normal-case tracking-normal text-ink-soft/70'>
              {childCategories.length} types
            </span>
          </legend>
          <div className='max-h-[340px] overflow-y-auto border-y border-line pr-1 [scrollbar-width:thin]'>
            <button
              type='button'
              aria-pressed={selectedCategoryIds.length === 0}
              onClick={() => updateQuery({ categories: '' })}
              className={`group flex w-full cursor-pointer items-center justify-between gap-3 border-b border-line/70 py-2.5 text-left text-[13px] transition-colors ${
                selectedCategoryIds.length === 0
                  ? 'font-semibold text-ink'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              <span className='flex items-center gap-2.5'>
                <span
                  aria-hidden='true'
                  className={`h-3.5 w-px ${
                    selectedCategoryIds.length === 0
                      ? 'bg-clay'
                      : 'bg-transparent group-hover:bg-line'
                  }`}
                />
                All {activeParent.name.toLowerCase()}
              </span>
              <span
                aria-hidden='true'
                className={`grid size-[18px] shrink-0 place-items-center rounded-sm border text-[10px] transition-colors ${
                  selectedCategoryIds.length === 0
                    ? 'border-ink bg-ink text-ivory'
                    : 'border-line text-transparent group-hover:border-ink-soft'
                }`}
              >
                ✓
              </span>
            </button>
            {childCategories.map(category =>
              typeRow(
                category._id,
                category._id,
                category.name,
                selectedCategoryIds.includes(String(category._id))
              )
            )}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className={labelClass}>Price range (USD)</legend>
        <div className='grid grid-cols-2 gap-2'>
          <label className='relative block'>
            <span className='sr-only'>Minimum price</span>
            <span className='pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-soft'>$</span>
            <input
              name='minPrice'
              type='number'
              min='0'
              step='0.01'
              defaultValue={searchParams.get('minPrice') || ''}
              placeholder='Min'
              className={`${inputClass} pl-6 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
            />
          </label>
          <label className='relative block'>
            <span className='sr-only'>Maximum price</span>
            <span className='pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-soft'>$</span>
            <input
              name='maxPrice'
              type='number'
              min='0'
              step='0.01'
              defaultValue={searchParams.get('maxPrice') || ''}
              placeholder='Max'
              className={`${inputClass} pl-6 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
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
      key={formVersion}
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
    >
      <div className='mb-8 flex flex-wrap items-end justify-between gap-6 sm:mb-10'>
        <div>
          <p className='mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
            {eyebrow || 'Just landed'}
          </p>
          <h2
            id={title ? 'all-products' : 'new'}
            className='font-display text-[clamp(32px,3.5vw,60px)] font-semibold leading-[1.02] tracking-[-0.035em] text-ink'
          >
            {gridTitle === 'New arrivals' ? (
              <>
                New{' '}
                <em className='font-editorial text-[1.1em] font-normal italic text-clay'>
                  arrivals
                </em>
              </>
            ) : gridTitle === 'Shop all pieces' ? (
              <>
                Shop all{' '}
                <em className='font-editorial text-[1.1em] font-normal italic text-[#9A4E32]'>
                  pieces
                </em>
              </>
            ) : (
              gridTitle
            )}
          </h2>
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
