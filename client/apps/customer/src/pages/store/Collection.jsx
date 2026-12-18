import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import ProductGrid from '../../components/product/ProductGrid.jsx'
import { getAllCategories } from '@shared/api/category.api.js'
import { getProductSellers } from '@shared/api/products.api.js'
import { findCategory } from '@shared/utils/categoryLink.js'
import Container from '../../components/common/Container.jsx'
import { siteImages } from '@shared/assets/cloudImages.js'
import PageSeo from '@shared/components/seo/PageSeo.jsx'

const collectionCategoryBanner = siteImages['collection-category-banner']

const Collection = () => {
  const [searchParams] = useSearchParams()
  // From the address (/collection/men/...) or from an older ?category= link
  const categoryPathInUrl = useParams()['*']
  const categoryQuery = categoryPathInUrl || searchParams.get('category')?.trim() || ''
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

  const activeCategory = categoryQuery ? findCategory(categories, categoryQuery) : null
  const bannerTitle = activeCategory?.name || categoryQuery || 'All collections'
  const collectionSeoData = {
    title: bannerTitle,
    categoryPath: activeCategory?.path || activeCategory?.slug || '',
    description:
      activeCategory?.description ||
      'Explore considered pieces from independent labels, curated for women and men.',
    image: activeCategory?.bannerImage || collectionCategoryBanner,
    noIndex: Boolean(categoryError && categoryQuery)
  }

  return (
    <>
      <PageSeo pageId='collection' dynamic={collectionSeoData} />
      <AnnouncementBar />
      <Navbar />
      <main id='main'>
        <section
          aria-labelledby='collection-banner-title'
          className='relative isolate overflow-hidden bg-ink text-ivory'
        >
          <img
            src={collectionCategoryBanner}
            alt=''
            className='collection-category-banner-image absolute inset-0 -z-10 size-full object-cover'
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
                'Explore considered pieces from independent labels, curated for women and men.'}
            </p>
          </Container>
        </section>
        <ProductGrid
          eyebrow='Browse the edit'
          categories={categories}
          sellers={sellers}
          categoryError={categoryError}
          showFilters
          showHeading={false}
          labelledBy='collection-banner-title'
        />
      </main>
      <Footer />
    </>
  )
}

export default Collection
