import CurrencySwitcher from '@shared/components/common/CurrencySwitcher.jsx'
import useCurrency from '@shared/utils/useCurrency.js'
import { Route, Routes } from 'react-router-dom'
import LeaveApp from '@shared/components/common/LeaveApp.jsx'
import ScrollToTop from '@shared/components/common/ScrollToTop.jsx'
import AdminRoutes from './routes/AdminRoutes.jsx'

const App = () => {
  // A new currency draws the whole panel again, without losing what is typed
  useCurrency()

  return (
    <>
      <ScrollToTop />
      <CurrencySwitcher />
      <Routes>
        <Route path='/admin/*' element={<AdminRoutes />} />
        {/* /login, /, /profile ... belong to the customer app */}
        <Route path='*' element={<LeaveApp />} />
      </Routes>
    </>
  )
}

export default App
