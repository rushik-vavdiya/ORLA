import { Route, Routes } from 'react-router-dom'
import LeaveApp from '@shared/components/common/LeaveApp.jsx'
import ScrollToTop from '@shared/components/common/ScrollToTop.jsx'
import AdminRoutes from './routes/AdminRoutes.jsx'

const App = () => (
  <>
    <ScrollToTop />
    <Routes>
      <Route path='/admin/*' element={<AdminRoutes />} />
      {/* /login, /, /profile ... belong to the customer app */}
      <Route path='*' element={<LeaveApp />} />
    </Routes>
  </>
)

export default App
