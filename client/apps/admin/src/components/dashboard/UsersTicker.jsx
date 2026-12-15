import { getAdminUsers } from '@shared/api/admin.api.js'
import { fetchEveryPage } from '../../utils/fetchEveryPage.js'
import ScrollingList from './ScrollingList.jsx'

const fetchRows = async () => {
  const users = await fetchEveryPage(getAdminUsers, 'users')

  return users.map(user => ({
    id: user._id,
    name: user.name,
    email: user.email,
    kind: user.role,
    status: user.status === 'active' ? 'Active' : 'Blocked',
    tone: user.status === 'active' ? 'text-ok' : 'text-bad',
    joinedAt: user.createdAt
  }))
}

const UsersTicker = () => (
  <ScrollingList
    title='All users'
    noun='users'
    manageTo='/admin/users'
    columns={['User', 'Role', 'Joined']}
    fetchRows={fetchRows}
  />
)

export default UsersTicker
