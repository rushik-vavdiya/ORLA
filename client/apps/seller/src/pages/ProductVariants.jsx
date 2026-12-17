import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import { FiArrowLeft } from 'react-icons/fi'
import { getSellerProductByIdThunk } from '@shared/redux/thunks/products.thunk.js'
import { getVariantsThunk } from '@shared/redux/thunks/variants.thunk.js'
import VariantGenerator from '../components/VariantGenerator.jsx'
import VariantTable from '../components/VariantTable.jsx'

// /seller/products/:productId/variants
const ProductVariants = () => {
  const dispatch = useDispatch()
  const { productId } = useParams()
  const variants = useSelector(state => state.variants.variants)

  const [product, setProduct] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true

    Promise.all([
      dispatch(getSellerProductByIdThunk(productId)),
      dispatch(getVariantsThunk(productId))
    ]).then(([productResult, variantsResult]) => {
      if (!active) return

      if (productResult.error || variantsResult.error) {
        setLoadError(productResult.payload || variantsResult.payload || 'Could not load this product')
        return
      }

      setProduct(productResult.payload)
      setLoaded(true)
    })

    return () => {
      active = false
    }
  }, [dispatch, productId])

  if (loadError) {
    return (
      <div className='border border-line bg-white p-5 sm:p-6'>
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
    <div className='mx-auto grid max-w-5xl gap-6'>
      <div>
        <Link
          to='/seller/products'
          className='mb-2 inline-flex items-center gap-2 text-sm text-ink-soft transition-colors hover:text-ink'
        >
          <FiArrowLeft aria-hidden='true' className='size-4' />
          Products
        </Link>
        <h2 className='font-display text-2xl font-semibold tracking-[-0.03em]'>Variants</h2>
        <p className='mt-1 text-sm text-ink-soft'>{product.title}</p>
      </div>

      <VariantGenerator product={product} variants={variants} />
      <VariantTable variants={variants} productId={product._id} />
    </div>
  )
}

export default ProductVariants
