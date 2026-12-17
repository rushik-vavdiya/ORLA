import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Hero from '../../components/home/Hero.jsx'
import Marquee from '../../components/home/Marquee.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import Sellers from '../../components/home/Sellers.jsx'
import WhyShopSection from '../../components/home/WhyShopSection.jsx'
import WebsitesReviews from '../../components/home/WebsitesReviews.jsx'
import BestSeller from '../../components/product/BestSeller.jsx'
import CategoryShowcase from '../../components/product/CategoryShowcase.jsx'
import NewArrivals from '../../components/product/NewArrivals.jsx'
import OffersProducts from '../../components/product/OffersProducts.jsx'
import ProductGrid from '../../components/product/ProductGrid.jsx'
import TrendingProducts from '../../components/product/TrendingProducts.jsx'
import DeferredMount from '../../components/common/DeferredMount.jsx'
import { ProductGridSkeleton } from '../../components/common/Skeleton.jsx'
import Container from '../../components/common/Container.jsx'

const SectionFallback = ({ label, height = 420 }) => (
  <div
    role='status'
    aria-label={label}
    className='home-section'
    style={{ minHeight: height }}
  >
    <Container>
      <ProductGridSkeleton count={4} className='grid grid-cols-2 gap-4 sm:grid-cols-4' />
    </Container>
  </div>
)

// Sections follow a typical fashion-store journey:
// brand intro -> shop by department -> what's new -> categories ->
// best sellers & featured edit -> offers -> full catalogue -> labels ->
// trust & reviews
const Home = () => (
  <>
    <AnnouncementBar />
    <Navbar />
    <main id='main'>
      <Hero />
      <Marquee />
      <CategoryShowcase />
      <NewArrivals />
      <DeferredMount
        minHeight={520}
        fallback={<SectionFallback label='Loading bestsellers' height={520} />}
      >
        <BestSeller />
      </DeferredMount>
      <DeferredMount
        minHeight={560}
        fallback={<SectionFallback label='Loading featured products' height={560} />}
      >
        <TrendingProducts />
      </DeferredMount>
      <DeferredMount
        minHeight={480}
        fallback={<SectionFallback label='Loading offers' height={480} />}
      >
        <OffersProducts />
      </DeferredMount>
      <DeferredMount
        minHeight={640}
        fallback={<SectionFallback label='Loading products' height={640} />}
      >
        <ProductGrid
          title='Shop all pieces'
          eyebrow='The full edit'
          showPagination={false}
          defaultSort='rating'
        />
      </DeferredMount>
      <DeferredMount minHeight={420}>
        <Sellers />
      </DeferredMount>
      <DeferredMount minHeight={360}>
        <WhyShopSection />
      </DeferredMount>
      <DeferredMount minHeight={360}>
        <WebsitesReviews />
      </DeferredMount>
    </main>
    <Footer />
  </>
)

export default Home
