import CurrencySwitcher from '@shared/components/common/CurrencySwitcher.jsx'
import useCurrency from '@shared/utils/useCurrency.js'
import { Route, Routes } from 'react-router-dom'
import LeaveApp from '@shared/components/common/LeaveApp.jsx'
import ScrollToTop from '@shared/components/common/ScrollToTop.jsx'
import DeliveryRoutes from './routes/DeliveryRoutes.jsx'

const App = () => {
  useCurrency()

  return (
    <>
      <ScrollToTop />
      <CurrencySwitcher />
      <Routes>
        <Route path='/delivery/*' element={<DeliveryRoutes />} />
        {/* /login, /, /profile ... belong to the customer app */}
        <Route path='*' element={<LeaveApp />} />
      </Routes>
    </>
  )
}

export default App
