import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Hero from '../../components/home/Hero.jsx'
import Marquee from '../../components/home/Marquee.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import SellerShowcase from '../../components/home/SellerShowcase.jsx'
import Sellers from '../../components/home/Sellers.jsx'
import WhyShopSection from '../../components/home/WhyShopSection.jsx'
import WebsitesReviews from '../../components/home/WebsitesReviews.jsx'
import BestSeller from '../../components/product/BestSeller.jsx'
import CategoryShowcase from '../../components/product/CategoryShowcase.jsx'
import NewArrivals from '../../components/product/NewArrivals.jsx'
import OffersProducts from '../../components/product/OffersProducts.jsx'
import ProductGrid from '../../components/product/ProductGrid.jsx'
import TrendingProducts from '../../components/product/TrendingProducts.jsx'

// Sections follow a typical fashion-store journey:
// brand intro -> shop by department -> what's new -> categories ->
// best sellers & featured edit -> offers -> full catalogue -> labels ->
// trust & reviews -> sell with us
const Home = () => (
  <>
    <AnnouncementBar />
    <Navbar />
    <main id='main'>
      <Hero />
      <Marquee />
      <CategoryShowcase />
      <NewArrivals />
      <BestSeller />
      <TrendingProducts />
      <OffersProducts />
      <ProductGrid
        title='Shop all pieces'
        eyebrow='The full edit'
        showPagination={false}
        defaultSort='rating'
      />
      <Sellers />
      <WhyShopSection />
      <WebsitesReviews />
      <SellerShowcase />
    </main>
    <Footer />
  </>
)

export default Home
