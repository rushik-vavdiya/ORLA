import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import Container from '../../components/common/Container.jsx'
import { ProductGridSkeleton, Skeleton } from '../../components/common/Skeleton.jsx'
import ProductGrid from '../../components/product/ProductGrid.jsx'
import SellerReviews from '../../components/reviews/SellerReviews.jsx'
import { getAllProducts, getProductSellers } from '@shared/api/products.api.js'
import { followSeller, getFollowedStores, unfollowSeller } from '@shared/api/seller.api.js'
import { resizedImage } from '@shared/utils/image.js'
import { getInitials } from '@shared/utils/format.js'
import PageSeo from '@shared/components/seo/PageSeo.jsx'

const SellerStorefront = () => {
  const { storeSlug = '' } = useParams()
  const user = useSelector(state => state.auth.user)
  const [followState, setFollowState] = useState({
    sellerId: '',
    following: false,
    loading: false,
    error: ''
  })
  // A few of the store's newest pieces, shown as a picture collage in the header
  const [featured, setFeatured] = useState({ storeSlug: '', items: [] })
  const [brokenImages, setBrokenImages] = useState([])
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

  useEffect(() => {
    let isCurrentRequest = true

    getAllProducts(1, 4, { seller: storeSlug })
      .then(response => {
        if (!isCurrentRequest) return
        // Products without a photo yet come with an inline placeholder; leave those out
        const items = (response.data.data.products || []).filter(product => /^https?:/.test(product.images?.[0]?.url || ''))
        setFeatured({ storeSlug, items })
      })
      .catch(() => {
        if (isCurrentRequest) setFeatured({ storeSlug, items: [] })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [storeSlug])

  // Pictures that fail to load are left out of the collage
  const collage = (featured.storeSlug === storeSlug ? featured.items : []).filter(
    product => !brokenImages.includes(product.images[0].url)
  )
  const stateMatchesSlug = profileState.storeSlug === storeSlug
  const seller = stateMatchesSlug ? profileState.seller : null
  const loading = !stateMatchesSlug || profileState.loading
  const error = stateMatchesSlug ? profileState.error : ''
  const followsCurrentSeller = seller && followState.sellerId === seller._id

  useEffect(() => {
    let isCurrentRequest = true

    if (!user || !seller?._id) {
      setFollowState({ sellerId: seller?._id || '', following: false, loading: false, error: '' })
      return () => {
        isCurrentRequest = false
      }
    }

    setFollowState({ sellerId: seller._id, following: false, loading: true, error: '' })
    getFollowedStores()
      .then(response => {
        if (!isCurrentRequest) return
        const stores = response.data.data.stores
        setFollowState({
          sellerId: seller._id,
          following: stores.some(store => store._id === seller._id),
          loading: false,
          error: ''
        })
      })
      .catch(requestError => {
        if (!isCurrentRequest) return
        setFollowState({
          sellerId: seller._id,
          following: false,
          loading: false,
          error: requestError.response?.data?.message || 'Unable to load follow status.'
        })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [seller?._id, user])

  const toggleFollow = async () => {
    if (!seller || !followsCurrentSeller || followState.loading) return

    setFollowState(state => ({ ...state, loading: true, error: '' }))
    try {
      const request = followState.following
        ? unfollowSeller(seller._id)
        : followSeller(seller._id)
      const response = await request
      const updatedSeller = response.data.data.seller

      setProfileState(state => ({
        ...state,
        seller: { ...state.seller, followerCount: updatedSeller.followerCount }
      }))
      setFollowState({
        sellerId: seller._id,
        following: !followState.following,
        loading: false,
        error: ''
      })
    } catch (requestError) {
      setFollowState(state => ({
        ...state,
        loading: false,
        error: requestError.response?.data?.message || 'Unable to update follow status.'
      }))
    }
  }

  return (
    <>
      <PageSeo
        pageId='seller'
        dynamic={
          seller
            ? {
                title: seller.storeName,
                slug: seller.storeSlug,
                description: seller.description,
                image: seller.logo?.url || seller.profileImage?.url,
                structuredData: {
                  '@context': 'https://schema.org',
                  '@type': 'Store',
                  name: seller.storeName,
                  description: seller.description,
                  url: window.location.href.split(/[?#]/)[0],
                  ...(seller.logo?.url || seller.profileImage?.url
                    ? { image: seller.logo?.url || seller.profileImage?.url }
                    : {})
                }
              }
            : { noIndex: Boolean(error) }
        }
      />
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
            <header className='border-b border-line bg-ivory'>
              <Container className='grid gap-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:py-16'>
                <div>
                  <nav
                    aria-label='Breadcrumb'
                    className='mb-8 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.13em] text-ink-soft'
                  >
                    <Link to='/' className='hover:text-ink'>Home</Link>
                    <span aria-hidden='true'>/</span>
                    <span className='text-ink'>Storefront</span>
                  </nav>

                  <div className='flex items-center gap-4'>
                    <span className='grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-white font-display text-lg font-semibold tracking-wide sm:size-20'>
                      {seller.logo?.url ? (
                        <img
                          src={resizedImage(seller.logo.url, 160)}
                          alt={`${seller.storeName} logo`}
                          className='size-full object-cover'
                        />
                      ) : (
                        getInitials(seller.storeName)
                      )}
                    </span>
                    <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>
                      {seller.sellerType || 'Independent label'}
                    </p>
                  </div>

                  <h1 className='mt-6 font-display text-[clamp(40px,6vw,76px)] font-semibold leading-[0.96] tracking-[-0.05em]'>
                    {seller.storeName}
                  </h1>
                  {seller.description && (
                    <p className='mt-5 max-w-[56ch] text-base leading-relaxed text-ink-soft'>
                      {seller.description}
                    </p>
                  )}

                  <div className='mt-8 flex flex-wrap items-center gap-3'>
                    {user ? (
                      <button
                        type='button'
                        onClick={toggleFollow}
                        disabled={!followsCurrentSeller || followState.loading}
                        className={`inline-flex min-h-12 items-center px-7 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                          followState.following
                            ? 'border border-ink hover:bg-ink hover:text-ivory'
                            : 'bg-ink text-ivory hover:bg-clay'
                        }`}
                      >
                        {followState.loading
                          ? 'Loading…'
                          : followState.following
                            ? 'Following · Unfollow'
                            : 'Follow store'}
                      </button>
                    ) : (
                      <Link
                        to='/login'
                        className='inline-flex min-h-12 items-center bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
                      >
                        Sign in to follow
                      </Link>
                    )}
                    <a
                      href='#store-products'
                      className='inline-flex min-h-12 items-center border border-ink px-7 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
                    >
                      Shop the collection
                    </a>
                  </div>
                  {followState.error && (
                    <p role='alert' className='mt-3 text-sm text-bad'>{followState.error}</p>
                  )}

                  <p className='mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft'>
                    <span>
                      <b className='font-semibold text-ink'>{seller.followerCount ?? 0}</b>{' '}
                      {(seller.followerCount ?? 0) === 1 ? 'follower' : 'followers'}
                    </span>
                    <span aria-hidden='true'>·</span>
                    <a href='#store-reviews' className='underline-offset-4 hover:text-ink hover:underline'>
                      {seller.reviewCount
                        ? `${Number(seller.averageRating ?? 0).toFixed(1)} ★ · ${seller.reviewCount} ${seller.reviewCount === 1 ? 'review' : 'reviews'}`
                        : 'No reviews yet · Write the first'}
                    </a>
                  </p>
                </div>

                {collage.length > 0 ? (
                  <ul
                    className={`grid h-[clamp(340px,42vw,560px)] gap-3 ${
                      collage.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                    } ${collage.length > 2 ? 'grid-rows-2' : 'grid-rows-1'}`}
                    aria-label={`New from ${seller.storeName}`}
                  >
                    {collage.slice(0, 3).map((product, index) => (
                      <li key={product._id || product.slug} className={`min-h-0 ${index === 0 && collage.length > 2 ? 'row-span-2' : ''}`}>
                        <Link
                          to={`/products/${product.slug || product._id}`}
                          className='group relative block size-full overflow-hidden bg-stone/50'
                        >
                          <img
                            src={resizedImage(product.images[0].url, 700)}
                            alt={product.images[0].altText || product.title || ''}
                            loading={index === 0 ? 'eager' : 'lazy'}
                            onError={() => setBrokenImages(list => [...list, product.images[0].url])}
                            className='size-full object-cover object-top transition-transform duration-700 group-hover:scale-105'
                          />
                          <span className='absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent p-3 pt-10 text-xs font-medium text-ivory'>
                            <span className='line-clamp-1'>{product.title}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div aria-hidden='true' className='hidden h-[clamp(340px,42vw,560px)] place-items-center bg-ink font-display text-[clamp(60px,10vw,140px)] font-semibold tracking-[-0.05em] text-ivory/15 lg:grid'>
                    {getInitials(seller.storeName)}
                  </div>
                )}
              </Container>

              <div className='border-t border-line bg-white'>
                <Container>
                  <dl className='grid grid-cols-2 divide-x divide-line sm:grid-cols-4 max-sm:[&>div:nth-child(3)]:border-l-0 max-sm:[&>div:nth-child(n+3)]:border-t max-sm:[&>div:nth-child(n+3)]:border-line max-sm:[&>div:nth-child(n+3)]:pl-0'>
                    {[
                      ['Followers', seller.followerCount ?? 0],
                      [
                        'Rating',
                        seller.reviewCount ? (
                          <a href='#store-reviews' className='underline-offset-4 hover:underline'>
                            {Number(seller.averageRating ?? 0).toFixed(1)} ★ <span className='text-sm font-normal text-ink-soft'>({seller.reviewCount})</span>
                          </a>
                        ) : (
                          <a href='#store-reviews' className='text-ink-soft underline-offset-4 hover:underline'>No reviews yet</a>
                        )
                      ],
                      ['Based in', seller.storeAddress?.city || '—'],
                      ['Store type', seller.sellerType || 'Independent label']
                    ].map(([label, value]) => (
                      <div key={label} className='px-4 py-5 first:pl-0 sm:px-6'>
                        <dt className='text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>{label}</dt>
                        <dd className='mt-1.5 truncate font-display text-xl font-semibold tracking-[-0.02em] capitalize'>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </Container>
              </div>
            </header>

            <div id='store-products' className='scroll-mt-24'>
            <ProductGrid
              key={storeSlug}
              title={`Pieces from ${seller.storeName}`}
              eyebrow='The storefront'
              seller={storeSlug}
            />
            </div>
            <Container className='pb-16'>
              <SellerReviews
                key={seller._id}
                sellerId={seller._id}
                storeName={seller.storeName}
              />
            </Container>
          </>
        )}
      </main>
      <Footer />
    </>
  )
}

export default SellerStorefront
