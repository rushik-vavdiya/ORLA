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
import { resizedImage } from '@shared/utils/image.js'
import PageSeo from '@shared/components/seo/PageSeo.jsx'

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
  // Images of the picked variant; null until one is picked
  const [variantImages, setVariantImages] = useState(null)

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
  const seller = product?.seller
  const storeUrl = seller?.storeSlug
    ? `/sellers/${encodeURIComponent(seller.storeSlug)}`
    : null
  const productSeoData = product
    ? {
        title: product.title,
        slug: product.slug,
        description: product.description,
        image: images[0]?.url,
        type: 'product',
        noIndex: Boolean(error),
        structuredData: {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.title,
          description: product.description,
          ...(images.length ? { image: images.map(image => image.url) } : {}),
          ...(product.sku ? { sku: product.sku } : {}),
          ...(Number.isFinite(product.pricePaise)
            ? {
                offers: {
                  '@type': 'Offer',
                  priceCurrency: 'INR',
                  price: (product.pricePaise / 100).toFixed(2),
                  availability:
                    product.stockQuantity > 0
                      ? 'https://schema.org/InStock'
                      : 'https://schema.org/OutOfStock',
                  url: window.location.href.split(/[?#]/)[0]
                }
              }
            : {})
        }
      }
    : { noIndex: Boolean(error) }

  const showVariantImages = variant => {
    const list = getVariantImages(variant)
    if (list.length) setVariantImages(list)
  }

  return (
    <>
      <PageSeo pageId='product' dynamic={productSeoData} />
      <AnnouncementBar />
      <Navbar />
      <main className='min-h-[60vh] bg-ivory py-8 text-ink md:py-6'>
        <Container>
          {loading ? (
            <div role='status' aria-label='Loading product'>
              <Skeleton className='mb-4 h-3 w-56' />
              <div className='grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(340px,1fr)] lg:gap-[clamp(32px,4vw,64px)]'>
                <div className='grid gap-3 md:grid-cols-[72px_auto] md:justify-center lg:grid-cols-[72px_minmax(0,1fr)]'>
                  <div className='order-2 flex gap-2 md:order-1 md:flex-col'>
                    {Array.from({ length: 4 }, (_, index) => (
                      <Skeleton key={index} className='aspect-[4/5] w-[64px] md:w-full' />
                    ))}
                  </div>
                  <Skeleton className='order-1 aspect-[2/3] w-full md:order-2 md:w-[clamp(300px,calc((100svh_-_200px)*0.667),var(--stage-max))] md:[--stage-max:min(573px,75vw)] lg:aspect-[4/3] lg:w-full' />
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
                className='mb-4 flex flex-wrap items-center gap-2 text-xs text-ink-soft'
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

              <section className='content-in grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(340px,1fr)] lg:gap-[clamp(32px,4vw,64px)]'>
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

              {seller && (
                <section
                  aria-labelledby='product-store-heading'
                  className='content-in mt-12 grid grid-cols-1 gap-6 border border-line bg-white p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-center'
                >
                  <div className='flex min-w-0 items-center gap-5'>
                    {seller.logo?.url ? (
                      <img
                        src={resizedImage(seller.logo.url, 180)}
                        alt=''
                        className='size-20 shrink-0 rounded-full object-cover'
                      />
                    ) : (
                      <span
                        aria-hidden='true'
                        className='grid size-20 shrink-0 place-items-center rounded-full bg-ivory font-display text-2xl font-semibold'
                      >
                        {seller.storeName?.[0]?.toUpperCase() || '?'}
                      </span>
                    )}
                    <div className='min-w-0'>
                      <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>
                        Store details
                      </p>
                      <h2
                        id='product-store-heading'
                        className='mt-1 truncate font-display text-2xl font-semibold tracking-[-0.03em]'
                      >
                        {seller.storeName}
                      </h2>
                      <p className='mt-1 text-xs uppercase tracking-[0.08em] text-ink-soft'>
                        {[seller.sellerType, seller.storeAddress?.city]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      {seller.description && (
                        <p className='mt-3 max-w-[65ch] text-sm leading-relaxed text-ink-soft'>
                          {seller.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className='flex flex-wrap items-center justify-between gap-6 border-t border-line pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0'>
                    <div className='flex items-center gap-6'>
                      <div>
                        <p className='font-display text-2xl font-semibold tabular-nums'>
                          {seller.productCount ?? 0}
                        </p>
                        <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>
                          {seller.productCount === 1 ? 'Product' : 'Products'}
                        </p>
                      </div>
                      <div>
                        <p className='font-display text-2xl font-semibold tabular-nums'>
                          {seller.followerCount ?? 0}
                        </p>
                        <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>
                          {seller.followerCount === 1 ? 'Follower' : 'Followers'}
                        </p>
                      </div>
                      <div>
                        <p className='font-display text-2xl font-semibold tabular-nums'>
                          {Number(seller.averageRating ?? 0).toFixed(1)}
                        </p>
                        <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>
                          {seller.reviewCount ?? 0} reviews
                        </p>
                      </div>
                    </div>
                    {storeUrl && (
                      <Link
                        to={storeUrl}
                        className='inline-flex min-h-11 items-center border border-ink px-4 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-ink hover:text-ivory'
                      >
                        Visit store
                      </Link>
                    )}
                  </div>
                </section>
              )}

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
