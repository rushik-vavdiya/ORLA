import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import Container from '../../components/common/Container.jsx'
import { ProductGridSkeleton, Skeleton } from '../../components/common/Skeleton.jsx'
import ProductGrid from '../../components/product/ProductGrid.jsx'
import { getProductSellers } from '@shared/api/products.api.js'
import { resizedImage } from '@shared/utils/image.js'

const SellerStorefront = () => {
  const { storeSlug = '' } = useParams()
  const [profileState, setProfileState] = useState(() => ({
    storeSlug,
    seller: null,
    loading: true,
    error: ''
  }))

  useEffect(() => {
    let isCurrentRequest = true

    getProductSellers()
      .then(response => {
        if (!isCurrentRequest) return

        const seller = response.data.data.find(
          item => item.storeSlug === storeSlug
        )
        setProfileState({
          storeSlug,
          seller: seller || null,
          loading: false,
          error: seller ? '' : 'This storefront is unavailable.'
        })
      })
      .catch(requestError => {
        if (isCurrentRequest) {
          setProfileState({
            storeSlug,
            seller: null,
            loading: false,
            error:
              requestError.response?.data?.message ||
              requestError.message ||
              'Unable to load this storefront.'
          })
        }
      })

    return () => {
      isCurrentRequest = false
    }
  }, [storeSlug])

  const stateMatchesSlug = profileState.storeSlug === storeSlug
  const seller = stateMatchesSlug ? profileState.seller : null
  const loading = !stateMatchesSlug || profileState.loading
  const error = stateMatchesSlug ? profileState.error : ''

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main id='main'>
        {loading ? (
          <div role='status' aria-label='Loading storefront'>
            <div className='bg-ink'>
              <Container className='py-14 sm:py-20'>
                <Skeleton dark className='mb-8 h-2.5 w-36' />
                <Skeleton dark className='mb-4 h-2.5 w-28' />
                <Skeleton dark className='h-[clamp(42px,7vw,80px)] w-[min(520px,80%)]' />
                <Skeleton dark className='mt-6 h-4 w-[min(600px,90%)]' />
                <Skeleton dark className='mt-2 h-4 w-[min(420px,70%)]' />
              </Container>
            </div>
            <Container className='py-12'>
              <ProductGridSkeleton
                count={8}
                className='grid grid-cols-2 gap-[clamp(12px,2vw,26px)] min-[641px]:grid-cols-3 min-[901px]:grid-cols-4'
              />
            </Container>
          </div>
        ) : error ? (
          <Container className='py-24 text-center'>
            <p role='alert' className='text-sm text-bad'>{error}</p>
            <Link
              to='/'
              className='mt-6 inline-flex min-h-11 items-center border border-ink px-5 text-[10px] font-semibold uppercase tracking-[0.12em] hover:bg-ink hover:text-ivory'
            >
              Return home
            </Link>
          </Container>
        ) : (
          <>
            <header className='relative isolate overflow-hidden bg-ink text-ivory'>
              {seller.logo?.url && (
                <img loading='lazy'
                  src={resizedImage(seller.logo.url, 240)}
                  alt=''
                  className='absolute inset-0 -z-10 size-full object-cover opacity-20'
                />
              )}
              <div className='absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/90 to-ink/50' />
              <Container className='py-14 sm:py-20'>
                <nav
                  aria-label='Breadcrumb'
                  className='mb-8 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.13em] text-ivory/60'
                >
                  <Link to='/' className='hover:text-ivory'>Home</Link>
                  <span aria-hidden='true'>/</span>
                  <span className='text-ivory'>Storefront</span>
                </nav>
                <p className='mb-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>
                  Independent label
                </p>
                <h1 className='max-w-[16ch] font-display text-[clamp(42px,7vw,80px)] font-semibold leading-[0.96] tracking-[-0.05em]'>
                  {seller.storeName}
                </h1>
                {seller.description && (
                  <p className='mt-5 max-w-[60ch] text-base leading-relaxed text-ivory/75'>
                    {seller.description}
                  </p>
                )}
                <div className='mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-ivory/60'>
                  {seller.sellerType && <span>{seller.sellerType}</span>}
                  {seller.storeAddress?.city && <span>{seller.storeAddress.city}</span>}
                </div>
              </Container>
            </header>

            <ProductGrid
              key={storeSlug}
              title={`Pieces from ${seller.storeName}`}
              eyebrow='The storefront'
              seller={storeSlug}
            />
          </>
        )}
      </main>
      <Footer />
    </>
  )
}

export default SellerStorefront
