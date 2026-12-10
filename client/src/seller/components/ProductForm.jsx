import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FiArrowLeft, FiLayers } from 'react-icons/fi'
import { getAllCategoriesThunk } from '../../features/category/redux/category.thunk.js'
import {
  addProductImageThunk,
  createProductThunk,
  getSellerProductByIdThunk,
  updateProductThunk
} from '../../features/products/redux/products.thunk.js'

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

// Prices are typed in rupees and stored in paise
const toPaise = rupees => Math.round(Number(rupees) * 100)

// One form for both actions: /products/new adds a product, /products/:productId/edit edits it
const ProductForm = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { productId } = useParams()
  const isEdit = Boolean(productId)
  const categories = useSelector(state => state.category.categories)

  const [form, setForm] = useState(emptyForm)
  const [slugEdited, setSlugEdited] = useState(isEdit)
  const [images, setImages] = useState([]) // images the product already has
  const [newFiles, setNewFiles] = useState([]) // images chosen to upload
  const [loaded, setLoaded] = useState(!isEdit)
  const [loadError, setLoadError] = useState('')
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
      setForm({
        title: product.title,
        slug: product.slug,
        description: product.description,
        categories: product.categories.map(category => category._id),
        sku: product.sku || '',
        price: product.pricePaise == null ? '' : String(product.pricePaise / 100),
        comparePrice: product.compareAtPricePaise == null ? '' : String(product.compareAtPricePaise / 100),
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

  const toggleCategory = categoryId => {
    setForm(current => ({
      ...current,
      categories: current.categories.includes(categoryId)
        ? current.categories.filter(id => id !== categoryId)
        : [...current.categories, categoryId]
    }))
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')

    if (form.categories.length === 0) {
      setError('Select at least one category.')
      return
    }

    const productData = {
      title: form.title.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      categories: form.categories,
      pricePaise: toPaise(form.price),
      compareAtPricePaise: form.comparePrice === '' ? null : toPaise(form.comparePrice),
      stockQuantity: Number(form.stock)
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
        <h3 className='text-base font-semibold'>Categories</h3>
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
          {categories.map(category => (
            <label key={category._id} className='flex cursor-pointer items-center gap-3 border border-line px-3 py-2.5 text-sm transition-colors hover:border-ink has-[:checked]:border-ink has-[:checked]:bg-ivory'>
              <input
                type='checkbox'
                checked={form.categories.includes(category._id)}
                onChange={() => toggleCategory(category._id)}
                className='size-4 accent-ink'
              />
              {category.name}
            </label>
          ))}
        </div>
      </div>

      <div className={`${cardClass} grid gap-5`}>
        <h3 className='text-base font-semibold'>Price and stock</h3>
        <div className='grid gap-5 sm:grid-cols-2'>
          <div>
            <label htmlFor='product-price' className={labelClass}>Price (₹)</label>
            <input id='product-price' name='price' type='number' min='0' step='0.01' value={form.price} onChange={handleChange} required className={inputClass} />
          </div>
          <div>
            <label htmlFor='product-compare' className={labelClass}>Compare-at price (₹, optional)</label>
            <input id='product-compare' name='comparePrice' type='number' min='0' step='0.01' value={form.comparePrice} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label htmlFor='product-stock' className={labelClass}>Stock quantity</label>
            <input id='product-stock' name='stock' type='number' min='0' step='1' value={form.stock} onChange={handleChange} required className={inputClass} />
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

        {images.length > 0 && (
          <div className='flex flex-wrap gap-3'>
            {images.map(image => (
              <img loading='lazy' key={image._id} src={image.url} alt={image.altText} className='size-20 border border-line bg-stone object-cover' />
            ))}
          </div>
        )}

        <input
          type='file'
          accept='image/*'
          multiple
          onChange={event => setNewFiles([...event.target.files])}
          className='block w-full text-sm file:mr-4 file:cursor-pointer file:border file:border-line file:bg-ivory file:px-4 file:py-2.5 file:text-sm file:font-medium hover:file:border-ink'
        />
        {newFiles.length > 0 && (
          <p className='text-sm text-ink-soft'>{newFiles.length} new image{newFiles.length === 1 ? '' : 's'} will be uploaded when you save.</p>
        )}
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
