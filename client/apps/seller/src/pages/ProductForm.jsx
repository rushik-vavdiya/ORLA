import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FiArrowLeft, FiLayers } from 'react-icons/fi'
import { getAllCategoriesThunk } from '@shared/redux/thunks/category.thunk.js'
import {
  addProductImageThunk,
  createProductThunk,
  getSellerProductByIdThunk,
  updateProductThunk
} from '@shared/redux/thunks/products.thunk.js'
import { FileDrop, UploadHint } from '@shared/components/common/FileDrop.jsx'
import PreviewTile from '@shared/components/common/PreviewTile.jsx'
import { checkImageFile } from '@shared/utils/imageFile.js'
import { IMAGE_ACCEPT } from '@shared/utils/reviewForm.js'
import usePreviews from '@shared/utils/usePreviews.js'
import { CURRENCY_SYMBOLS, convertAmount, formatPaise, fromPaise, toPaise } from '@shared/utils/formatPrice.js'
import CategoryPicker from '../components/CategoryPicker.jsx'
import CurrencySelect from '../components/CurrencySelect.jsx'
import { finalCategoryIds } from '../utils/categoryPath.js'

const MAX_IMAGES = 10

const emptyForm = {
  title: '',
  slug: '',
  description: '',
  categories: [],
  sku: '',
  price: '',
  comparePrice: '',
  stock: '0'
}

const inputClass =
  'h-11 w-full border border-line bg-white px-3 text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

const labelClass = 'mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'

const cardClass = 'border border-line bg-white p-5 sm:p-6'

const makeSlug = text =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

// One form for both actions: /products/new adds a product, /products/:productId/edit edits it
const ProductForm = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { productId } = useParams()
  const isEdit = Boolean(productId)
  const categories = useSelector(state => state.category.categories)

  const [form, setForm] = useState(emptyForm)
  const [currency, setCurrency] = useState('INR') // what the price fields are typed in
  const [savedPrices, setSavedPrices] = useState({}) // paise, when editing
  const [slugEdited, setSlugEdited] = useState(isEdit)
  const [images, setImages] = useState([]) // images the product already has
  const [newFiles, setNewFiles] = useState([]) // images chosen to upload
  const [fileError, setFileError] = useState('')
  const previews = usePreviews(newFiles)
  const [loaded, setLoaded] = useState(!isEdit)
  const [loadError, setLoadError] = useState('')
  const [hasVariants, setHasVariants] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    dispatch(getAllCategoriesThunk())
  }, [dispatch])

  // When editing, load the product and fill the form
  useEffect(() => {
    if (!isEdit) return undefined

    let active = true

    dispatch(getSellerProductByIdThunk(productId)).then(result => {
      if (!active) return

      if (result.error) {
        setLoadError(result.payload || 'Product not found')
        return
      }

      const product = result.payload
      setHasVariants(product.variants?.length > 0)
      setSavedPrices({ price: product.pricePaise, comparePrice: product.compareAtPricePaise })
      setForm({
        title: product.title,
        slug: product.slug,
        description: product.description,
        categories: product.categories.map(category => category._id),
        sku: product.sku || '',
        price: product.pricePaise == null ? '' : fromPaise(product.pricePaise),
        comparePrice: product.compareAtPricePaise == null ? '' : fromPaise(product.compareAtPricePaise),
        stock: String(product.stockQuantity ?? 0)
      })
      setImages(product.images || [])
      setLoaded(true)
    })

    return () => {
      active = false
    }
  }, [dispatch, isEdit, productId])

  const handleChange = event => {
    const { name, value } = event.target

    // While adding, the slug follows the title until the seller types their own
    if (name === 'title' && !slugEdited) {
      setForm(current => ({ ...current, title: value, slug: makeSlug(value) }))
      return
    }

    if (name === 'slug') setSlugEdited(true)
    setForm(current => ({ ...current, [name]: value }))
  }

  const changeCurrency = next => {
    setForm(current => ({
      ...current,
      price: convertAmount(current.price, currency, next, savedPrices.price),
      comparePrice: convertAmount(current.comparePrice, currency, next, savedPrices.comparePrice)
    }))
    setCurrency(next)
  }

  // Under a price typed in another currency: what will be saved
  const savedAs = field =>
    currency !== 'INR' && form[field] !== '' && (
      <p className='mt-1.5 text-xs text-ink-soft'>
        Saved as {formatPaise(toPaise(form[field], currency, savedPrices[field]), 'INR')}
      </p>
    )

  // Adds the picked images to the ones already chosen
  const addFiles = files => {
    const valid = files.filter(file => !checkImageFile(file))
    const room = MAX_IMAGES - images.length - newFiles.length
    const problem = files.map(checkImageFile).find(Boolean)

    setFileError(problem || (valid.length > room ? `A product can have up to ${MAX_IMAGES} images.` : ''))
    setNewFiles([...newFiles, ...valid.slice(0, room)])
  }

  const removeFile = index => setNewFiles(newFiles.filter((_, position) => position !== index))

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')

    const categoryIds = finalCategoryIds(categories, form.categories)
    if (!categoryIds) {
      setError('Choose a category down to the last level.')
      return
    }

    const productData = {
      title: form.title.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      categories: categoryIds,
      pricePaise: toPaise(form.price, currency, savedPrices.price),
      compareAtPricePaise: form.comparePrice === '' ? null : toPaise(form.comparePrice, currency, savedPrices.comparePrice)
    }

    if (!isEdit || !hasVariants) {
      productData.stockQuantity = Number(form.stock)
    }

    if (form.sku.trim()) productData.sku = form.sku.trim()

    setSaving(true)

    const result = await dispatch(
      isEdit
        ? updateProductThunk({ id: productId, productData })
        : createProductThunk(productData)
    )

    if (result.error) {
      setSaving(false)
      setError(result.payload || 'Unable to save the product.')
      return
    }

    // Upload the chosen images one by one
    const savedId = result.payload._id

    for (const file of newFiles) {
      const upload = await dispatch(addProductImageThunk({ id: savedId, file }))

      if (upload.error) {
        setSaving(false)
        setError(`The product was saved, but an image failed: ${upload.payload}`)
        return
      }
    }

    navigate('/seller/products')
  }

  if (loadError) {
    return (
      <div className={cardClass}>
        <p className='text-sm text-bad'>{loadError}</p>
        <Link to='/seller/products' className='mt-4 inline-block text-sm font-medium underline underline-offset-4'>
          Back to products
        </Link>
      </div>
    )
  }

  if (!loaded) {
    return <div className='h-64 animate-pulse border border-line bg-white' aria-hidden='true' />
  }

  return (
    <form onSubmit={handleSubmit} className='mx-auto grid max-w-4xl gap-6'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <Link
            to='/seller/products'
            className='mb-2 inline-flex items-center gap-2 text-sm text-ink-soft transition-colors hover:text-ink'
          >
            <FiArrowLeft aria-hidden='true' className='size-4' />
            Products
          </Link>
          <h2 className='font-display text-2xl font-semibold tracking-[-0.03em]'>
            {isEdit ? 'Edit product' : 'Add product'}
          </h2>
        </div>
        {isEdit && (
          <Link
            to={`/seller/products/${productId}/variants`}
            className='inline-flex min-h-11 items-center gap-2 border border-line bg-white px-5 text-sm font-medium transition-colors hover:border-ink'
          >
            <FiLayers aria-hidden='true' className='size-4' />
            Manage variants
          </Link>
        )}
      </div>

      <div className={`${cardClass} grid gap-5`}>
        <h3 className='text-base font-semibold'>Details</h3>

        <div>
          <label htmlFor='product-title' className={labelClass}>Title</label>
          <input id='product-title' name='title' value={form.title} onChange={handleChange} required minLength={2} maxLength={200} className={inputClass} />
        </div>

        <div>
          <label htmlFor='product-slug' className={labelClass}>Product link</label>
          <input
            id='product-slug'
            name='slug'
            value={form.slug}
            onChange={handleChange}
            required
            pattern='[a-z0-9]+(-[a-z0-9]+)*'
            title='Lowercase letters, numbers and hyphens only'
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor='product-description' className={labelClass}>Description</label>
          <textarea
            id='product-description'
            name='description'
            value={form.description}
            onChange={handleChange}
            required
            rows={5}
            maxLength={10000}
            className={`${inputClass} h-auto py-2.5`}
          />
        </div>
      </div>

      <div className={`${cardClass} grid gap-4`}>
        <h3 className='text-base font-semibold'>Category</h3>
        <CategoryPicker
          categories={categories}
          value={form.categories}
          onChange={ids => setForm(current => ({ ...current, categories: ids }))}
        />
      </div>

      <div className={`${cardClass} grid gap-5`}>
        <h3 className='text-base font-semibold'>Price and stock</h3>
        <CurrencySelect id='product-currency' value={currency} onChange={changeCurrency} />
        <div className='grid gap-5 sm:grid-cols-2'>
          <div>
            <label htmlFor='product-price' className={labelClass}>Price ({CURRENCY_SYMBOLS[currency]})</label>
            <input id='product-price' name='price' type='number' min='0' step='0.01' value={form.price} onChange={handleChange} required className={inputClass} />
            {savedAs('price')}
          </div>
          <div>
            <label htmlFor='product-compare' className={labelClass}>Compare-at price ({CURRENCY_SYMBOLS[currency]}, optional)</label>
            <input id='product-compare' name='comparePrice' type='number' min='0' step='0.01' value={form.comparePrice} onChange={handleChange} className={inputClass} />
            {savedAs('comparePrice')}
          </div>
          <div>
            <label htmlFor='product-stock' className={labelClass}>
              {hasVariants ? 'Total variant stock' : 'Stock quantity'}
            </label>
            <input
              id='product-stock'
              name='stock'
              type='number'
              min='0'
              step='1'
              value={form.stock}
              onChange={handleChange}
              required={!hasVariants}
              readOnly={hasVariants}
              className={`${inputClass} read-only:bg-ivory`}
            />
            {hasVariants && (
              <p className='mt-1.5 text-xs text-ink-soft'>
                This total is managed by the stock levels of its variants.
              </p>
            )}
          </div>
          <div>
            <label htmlFor='product-sku' className={labelClass}>SKU (optional)</label>
            <input id='product-sku' name='sku' value={form.sku} onChange={handleChange} maxLength={64} className={inputClass} />
          </div>
        </div>
      </div>

      <div className={`${cardClass} grid gap-4`}>
        <div>
          <h3 className='text-base font-semibold'>Images</h3>
          <p className='mt-1 text-sm text-ink-soft'>A product needs at least one image before it can be published.</p>
        </div>

        {(images.length > 0 || newFiles.length > 0) && (
          <ul className='grid grid-cols-3 gap-3 sm:grid-cols-5'>
            {images.map(image => (
              <PreviewTile key={image._id} src={image.url} alt={image.altText} />
            ))}
            {newFiles.map((file, index) => (
              <PreviewTile
                key={previews[index]}
                src={previews[index]}
                isNew
                disabled={saving}
                onRemove={() => removeFile(index)}
                removeLabel={`Remove ${file.name}`}
              />
            ))}
          </ul>
        )}

        {images.length + newFiles.length < MAX_IMAGES && (
          <FileDrop
            accept={IMAGE_ACCEPT}
            multiple
            disabled={saving}
            onFiles={addFiles}
            label='Add product images'
            className='border-dashed bg-ivory/40'
          >
            <UploadHint title='Click or drag images here' hint='JPG, PNG, WEBP, AVIF, HEIC and more, up to 5 MB each' />
          </FileDrop>
        )}

        {fileError && <p role='alert' className='text-sm text-bad'>{fileError}</p>}
        <p className='text-sm text-ink-soft'>
          {images.length + newFiles.length}/{MAX_IMAGES} images
          {newFiles.length > 0 && `. New images are uploaded when you save.`}
        </p>
      </div>

      {error && (
        <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      <div className='flex flex-wrap gap-3'>
        <button
          type='submit'
          disabled={saving}
          className='min-h-12 bg-ink px-8 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-wait disabled:opacity-60'
        >
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create product'}
        </button>
        <Link
          to='/seller/products'
          className='grid min-h-12 place-items-center border border-line bg-white px-8 text-sm font-medium transition-colors hover:border-ink'
        >
          Cancel
        </Link>
      </div>
    </form>
  )
}

export default ProductForm
