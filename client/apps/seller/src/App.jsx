import { Route, Routes } from 'react-router-dom'
import LeaveApp from '@shared/components/common/LeaveApp.jsx'
import ScrollToTop from '@shared/components/common/ScrollToTop.jsx'
import SellerRoutes from './routes/SellerRoutes.jsx'

const App = () => (
  <>
    <ScrollToTop />
    <Routes>
      <Route path='/seller/*' element={<SellerRoutes />} />
      {/* /login, /, /profile ... belong to the customer app */}
      <Route path='*' element={<LeaveApp />} />
    </Routes>
  </>
)

export default App
