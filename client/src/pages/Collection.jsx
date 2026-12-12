import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AnnouncementBar from '../components/home/AnnouncementBar.jsx'
import Footer from '../components/home/Footer.jsx'
import Navbar from '../components/home/Navbar.jsx'
import ProductGrid from '../components/product/ProductGrid.jsx'
import { getAllCategories } from '../features/category/redux/category.api.js'
import { getProductSellers } from '../features/products/redux/products.api.js'
import Container from '../components/ui/Container.jsx'

const Collection = () => {
  const [searchParams] = useSearchParams()
  const categoryQuery = searchParams.get('category')?.trim() || ''
  const [categories, setCategories] = useState([])
  const [sellers, setSellers] = useState([])
  const [categoryError, setCategoryError] = useState('')

  useEffect(() => {
    let isCurrentRequest = true

    getAllCategories()
      .then(response => {
        if (isCurrentRequest) {
          setCategories(response.data.data)
        }
      })
      .catch(requestError => {
        if (isCurrentRequest) {
          setCategoryError(
            requestError.response?.data?.message ||
              requestError.message ||
              'Unable to load categories.'
          )
        }
      })

    // The seller list is optional: if it fails the other filters still work
    getProductSellers()
      .then(response => {
        if (isCurrentRequest) setSellers(response.data.data)
      })
      .catch(() => {})

    return () => {
      isCurrentRequest = false
    }
  }, [])

  const activeCategory = categories.find(
    category =>
      category.name.toLowerCase() === categoryQuery.toLowerCase() ||
      category.slug.toLowerCase() === categoryQuery.toLowerCase()
  )
  const bannerTitle = activeCategory?.name || categoryQuery || 'All collections'
  const bannerImage =
    activeCategory?.mainImage ||
    activeCategory?.bannerImage ||
    activeCategory?.images?.[0]?.url ||
    '/images/editorial/boutique-interior.webp'

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main id='main'>
        <section
          aria-labelledby='collection-banner-title'
          className='relative isolate overflow-hidden bg-ink text-ivory'
        >
          <img
            src={bannerImage}
            alt=''
            onError={event => {
              event.currentTarget.src =
                '/images/editorial/boutique-interior.webp'
            }}
            className='absolute inset-0 -z-10 size-full scale-105 object-cover'
          />
          <div className='absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/55 to-ink/10' />
          <div className='absolute inset-0 -z-10 bg-gradient-to-r from-ink/85 via-ink/30 to-transparent' />
          <Container className='relative flex min-h-[320px] flex-col justify-end py-10 sm:min-h-[420px] sm:py-14 lg:min-h-[460px]'>
            <nav
              aria-label='Breadcrumb'
              className='mb-5 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-ivory/60'
            >
              <span>Home</span>
              <span aria-hidden='true'>/</span>
              <span className='text-ivory/90'>Collection</span>
            </nav>
            <p className='mb-3 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory/75'>
              <span className='h-px w-8 bg-clay' />
              ORLA collection
            </p>
            <h1
              id='collection-banner-title'
              className='max-w-[18ch] font-display text-[clamp(40px,6.4vw,84px)] font-semibold leading-[0.96] tracking-[-0.05em]'
            >
              {bannerTitle}
            </h1>
            <p className='mt-5 max-w-[52ch] text-[15px] leading-relaxed text-ivory/80 sm:text-base'>
              {activeCategory?.description ||
                'Explore considered pieces from independent labels — curated, in-stock and ready to ship.'}
            </p>
          </Container>
        </section>
        <ProductGrid
          title={bannerTitle}
          eyebrow='Collection'
          categories={categories}
          sellers={sellers}
          categoryError={categoryError}
          showFilters
        />
      </main>
      <Footer />
    </>
  )
}

export default Collection
