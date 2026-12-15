import { getSellers } from '@shared/api/seller.api.js'
import { fetchEveryPage } from '../../utils/fetchEveryPage.js'
import ScrollingList from './ScrollingList.jsx'

const STATUS_TONES = {
  approved: 'text-ok',
  pending: 'text-warn',
  rejected: 'text-bad',
  suspended: 'text-ink-soft'
}

const fetchRows = async () => {
  const sellers = await fetchEveryPage(getSellers, 'sellers')

  return sellers.map(seller => ({
    id: seller._id,
    name: seller.storeName,
    email: seller.user?.email,
    image: seller.logo?.url,
    kind: seller.sellerType || 'Seller',
    status: seller.approvalStatus,
    tone: STATUS_TONES[seller.approvalStatus] || 'text-ink-soft',
    joinedAt: seller.createdAt
  }))
}

const SellersTicker = () => (
  <ScrollingList
    title='All sellers'
    noun='sellers'
    manageTo='/admin/sellers'
    columns={['Store', 'Type', 'Joined']}
    fetchRows={fetchRows}
  />
)

export default SellersTicker
