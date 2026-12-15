import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import ProductGallery from '../../components/product/ProductGallery.jsx'
import ProductPurchasePanel from '../../components/product/ProductPurchasePanel.jsx'
import ProductReviews from '../../components/product/ProductReviews.jsx'
import RecommendedProducts from '../../components/product/RecommendedProducts.jsx'
import Container from '../../components/common/Container.jsx'
import { Skeleton } from '../../components/common/Skeleton.jsx'
import { getPublicProductBySlug } from '@shared/api/products.api.js'

const sortImages = images =>
  (images || [])
    .filter(image => image?.url)
    .sort((first, second) => (first.position ?? 0) - (second.position ?? 0))

const getVariantImages = variant => sortImages(variant?.images)

const ProductPage = () => {
  const { slug } = useParams()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const fetchProduct = async () => {
      setLoading(true)
      setError('')
      setProduct(null)
      setVariantImages(null)

      try {
        const response = await getPublicProductBySlug(slug)
        if (active) setProduct(response.data.data)
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              'Unable to load this product.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchProduct()

    return () => {
      active = false
    }
  }, [slug])

  useEffect(() => {
    document.title = product ? `${product.title} — ORLA` : 'Product — ORLA'
  }, [product])

  // Images of the variant on show. Starts with the first variant that has
  // images; picking a variant without images keeps the current ones.
  const [variantImages, setVariantImages] = useState(null)
  const defaultVariantImages =
    product?.variants?.map(getVariantImages).find(list => list.length) || []
  const shownVariantImages = variantImages || defaultVariantImages

  // Only the chosen variant's images; the product's own images only when
  // no variant has any
  const images = shownVariantImages.length
    ? shownVariantImages
    : sortImages(product?.images)
  const galleryKey = shownVariantImages.map(image => image.url).join('|')
  const category = product?.categories?.[0]

  const showVariantImages = variant => {
    const list = getVariantImages(variant)
    if (list.length) setVariantImages(list)
  }

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main className='min-h-[60vh] bg-ivory py-8 text-ink md:py-10'>
        <Container>
          {loading ? (
            <div role='status' aria-label='Loading product'>
              <Skeleton className='mb-6 h-3 w-56' />
              <div className='grid items-start gap-8 lg:grid-cols-[minmax(0,1.12fr)_minmax(340px,.88fr)] lg:gap-[clamp(36px,5vw,88px)]'>
                <div className='grid gap-3 md:grid-cols-[72px_minmax(0,1fr)]'>
                  <div className='order-2 flex gap-2 md:order-1 md:flex-col'>
                    {Array.from({ length: 4 }, (_, index) => (
                      <Skeleton key={index} className='aspect-[4/5] w-[64px] md:w-full' />
                    ))}
                  </div>
                  <Skeleton className='order-1 aspect-[4/5] w-full md:order-2' />
                </div>
                <div>
                  <Skeleton className='h-3 w-28' />
                  <Skeleton className='mt-4 h-10 w-4/5' />
                  <Skeleton className='mt-5 h-6 w-32' />
                  <Skeleton className='mt-8 h-3 w-full' />
                  <Skeleton className='mt-2 h-3 w-11/12' />
                  <Skeleton className='mt-2 h-3 w-2/3' />
                  <Skeleton className='mt-10 h-3 w-16' />
                  <div className='mt-3 flex gap-2'>
                    {Array.from({ length: 5 }, (_, index) => (
                      <Skeleton key={index} className='h-11 w-14' />
                    ))}
                  </div>
                  <Skeleton className='mt-10 h-12 w-full' />
                  <Skeleton className='mt-3 h-12 w-full' />
                </div>
              </div>
            </div>
          ) : error ? (
            <div className='py-24 text-center'>
              <p role='alert' className='text-sm text-bad'>
                {error}
              </p>
              <Link
                to='/#new'
                className='mt-5 inline-flex text-xs font-semibold uppercase tracking-[0.12em] text-ink underline underline-offset-4 transition-colors hover:text-clay'
              >
                Back to the collection
              </Link>
            </div>
          ) : product ? (
            <>
              <nav
                aria-label='Breadcrumb'
                className='mb-6 flex flex-wrap items-center gap-2 text-xs text-ink-soft'
              >
                <Link to='/' className='transition-colors hover:text-clay'>
                  Home
                </Link>
                <span aria-hidden='true'>/</span>
                <Link
                  to='/#new'
                  className='transition-colors hover:text-clay'
                >
                  {category?.name || 'Shop'}
                </Link>
                <span aria-hidden='true'>/</span>
                <span className='text-ink'>{product.title}</span>
              </nav>

              <section className='content-in grid items-start gap-8 lg:grid-cols-[minmax(0,1.12fr)_minmax(340px,.88fr)] lg:gap-[clamp(36px,5vw,88px)]'>
                <ProductGallery
                  key={`gallery-${product._id}-${galleryKey}`}
                  images={images}
                  title={product.title}
                />
                <ProductPurchasePanel
                  key={`purchase-${product._id}`}
                  product={product}
                  onVariantChange={showVariantImages}
                />
              </section>

              <ProductReviews productId={product._id} />

              <RecommendedProducts
                key={`recommended-${product._id}`}
                product={product}
              />
            </>
          ) : null}
        </Container>
      </main>
      <Footer />
    </>
  )
}

export default ProductPage
