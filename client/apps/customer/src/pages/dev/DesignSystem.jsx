import { useState } from 'react'
import { Heart, Package, Plus, Search } from 'lucide-react'
import {
  Accordion, Avatar, Badge, Breadcrumb, Button, Card, CardHeader, Checkbox, Chip, DataTable, Drawer, Dropdown,
  EmptyState, ErrorState, IconButton, Input, Modal, PageHeader, Pagination, Radio, Rating, SectionHeading,
  Select, Skeleton, StatCard, Stepper, Switch, Tabs, Textarea, Tooltip, toast
} from '@shared/components/ui'

const rows = [
  { id: 1, name: 'Linen shirt', status: 'Active', stock: 24, price: 59 },
  { id: 2, name: 'Wool coat', status: 'Draft', stock: 3, price: 189 },
  { id: 3, name: 'Canvas tote', status: 'Active', stock: 112, price: 35 }
]
const columns = [
  { key: 'name', header: 'Product', sortable: true },
  { key: 'status', header: 'Status', render: r => <Badge tone={r.status === 'Active' ? 'success' : 'warning'} dot>{r.status}</Badge> },
  { key: 'stock', header: 'Stock', sortable: true, align: 'right' },
  { key: 'price', header: 'Price', sortable: true, align: 'right', render: r => `$${r.price}` }
]

// Full class names so Tailwind can see them
const SWATCHES = [
  [50, 'bg-brand-50'], [100, 'bg-brand-100'], [200, 'bg-brand-200'], [300, 'bg-brand-300'], [400, 'bg-brand-400'],
  [500, 'bg-brand-500'], [600, 'bg-brand-600'], [700, 'bg-brand-700'], [800, 'bg-brand-800'], [900, 'bg-brand-900']
]

const Block =({ title, children }) => (
  <Card className='space-y-4'><CardHeader title={title} />{children}</Card>
)

// Dev-only gallery of the shared UI kit (route /design-system, hidden in production builds)
const DesignSystem = () => {
  const [dark, setDark] = useState(false)
  const [modal, setModal] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [on, setOn] = useState(true)
  const [page, setPage] = useState(3)
  const [selected, setSelected] = useState([])
  const [loading, setLoading] = useState(false)

  const toggleTheme = v => { setDark(v); document.documentElement.dataset.theme = v ? 'dark' : '' }

  return (
    <div className='min-h-screen bg-canvas text-fg'>
      <div className='container-ui space-y-6 py-10'>
        <PageHeader title='ORLA design system' description='Tokens and shared components. Dev only.' breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Design system' }]} actions={<Switch label='Dark mode' checked={dark} onChange={toggleTheme} />} />

        <Block title='Colors'>
          <div className='grid grid-cols-5 gap-2 sm:grid-cols-10'>
            {SWATCHES.map(([n, cls]) => <div key={n} className={`h-12 rounded-ui-sm ${cls}`} title={`brand-${n}`} />)}
          </div>
          <div className='flex flex-wrap gap-2'>
            <Badge>Neutral</Badge><Badge tone='brand'>Brand</Badge><Badge tone='success' dot>Success</Badge><Badge tone='warning' dot>Warning</Badge><Badge tone='danger' dot>Danger</Badge><Badge tone='info' dot>Info</Badge><Badge tone='solid'>New</Badge>
          </div>
        </Block>

        <Block title='Typography'>
          <p className='font-heading text-fluid-4xl font-semibold tracking-tight'>Quiet luxury</p>
          <p className='font-heading text-fluid-2xl font-semibold'>Headline in Sora</p>
          <p className='text-fluid-base text-fg-muted'>Body copy in Inter. Fluid sizes scale between phone and desktop widths.</p>
        </Block>

        <Block title='Buttons'>
          <div className='flex flex-wrap items-center gap-3'>
            {['primary', 'secondary', 'outline', 'ghost', 'soft', 'danger', 'link'].map(v => <Button key={v} variant={v}>{v}</Button>)}
            <Button size='sm' leftIcon={<Plus className='size-4' />}>Small</Button>
            <Button size='lg'>Large</Button>
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
            <IconButton label='Wishlist' variant='outline'><Heart className='size-4' /></IconButton>
            <Tooltip content='Add to wishlist'><IconButton label='Wishlist with tooltip' variant='soft'><Heart className='size-4' /></IconButton></Tooltip>
          </div>
        </Block>

        <Block title='Form controls'>
          <div className='grid gap-4 sm:grid-cols-2'>
            <Input label='Email' placeholder='you@example.com' hint='We never share it.' leftIcon={<Search className='size-4' />} />
            <Input label='Password' type='password' error='Use at least 8 characters.' defaultValue='abc' />
            <Select label='Country' options={[{ value: 'in', label: 'India' }, { value: 'us', label: 'United States' }]} />
            <Textarea label='Message' rows={3} />
          </div>
          <div className='flex flex-wrap gap-6'>
            <Checkbox label='Remember me' defaultChecked /><Checkbox label='Indeterminate' indeterminate /><Radio name='r' label='Standard' defaultChecked /><Radio name='r' label='Express' /><Switch label='Notifications' checked={on} onChange={setOn} />
          </div>
        </Block>

        <Block title='Chips, avatars, ratings, stepper'>
          <div className='flex flex-wrap items-center gap-3'>
            <Chip selected>Women</Chip><Chip>Men</Chip><Chip onRemove={() => {}}>Size M</Chip>
            <Avatar name='Ava Stone' /><Avatar name='Leo' size='lg' /><Rating value={4.4} count={128} />
          </div>
          <Stepper steps={['Address', 'Shipping', 'Payment', 'Review']} current={1} />
        </Block>

        <div className='grid gap-4 sm:grid-cols-3'>
          <StatCard label='Revenue' value='$12,480' trend={12.4} hint='vs last month' icon={Package} />
          <StatCard label='Orders' value='342' trend={-3.1} hint='vs last month' icon={Package} />
          <StatCard label='Customers' value='—' loading icon={Package} />
        </div>

        <Block title='Tabs, accordion, dropdown'>
          <Tabs tabs={[{ id: 'a', label: 'Description', content: 'Tab one content.' }, { id: 'b', label: 'Reviews', count: 8, content: 'Tab two content.' }]} />
          <Accordion items={[{ id: '1', title: 'Shipping', content: 'Free over $50.' }, { id: '2', title: 'Returns', content: '30 day returns.' }]} defaultOpen={['1']} />
          <Dropdown trigger={() => <Button variant='outline'>Actions</Button>} items={[{ label: 'Edit', onSelect: () => toast.info('Edit') }, { divider: true }, { label: 'Delete', danger: true, onSelect: () => toast.error('Deleted', 'Item removed') }]} />
        </Block>

        <Block title='Overlays and toasts'>
          <div className='flex flex-wrap gap-3'>
            <Button onClick={() => setModal(true)}>Open modal</Button>
            <Button variant='outline' onClick={() => setDrawer(true)}>Open drawer</Button>
            <Button variant='soft' onClick={() => toast.success('Saved', 'Your changes are live.')}>Show toast</Button>
          </div>
        </Block>

        <Block title='Data table'>
          <Button size='sm' variant='outline' onClick={() => { setLoading(true); setTimeout(() => setLoading(false), 1200) }}>Simulate loading</Button>
          <DataTable columns={columns} rows={rows} loading={loading} selectable selected={selected} onSelectedChange={setSelected} />
          <Pagination page={page} totalPages={12} onChange={setPage} />
        </Block>

        <div className='grid gap-4 sm:grid-cols-2'>
          <Card padded={false}><EmptyState title='No orders yet' description='When you place an order it shows up here.' action={<Button size='sm'>Start shopping</Button>} /></Card>
          <Card padded={false}><ErrorState onRetry={() => toast.info('Retrying…')} /></Card>
        </div>
        <Card className='space-y-3'><Skeleton className='h-40 w-full' /><Skeleton className='h-4 w-1/2' /><Skeleton className='h-4 w-1/3' /></Card>
        <SectionHeading eyebrow='New collection' title='Section heading' description='Used at the top of every home page section.' />
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Shop', to: '/collection' }, { label: 'Shirts' }]} />
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title='Delete product?' description='This cannot be undone.' footer={<><Button variant='ghost' onClick={() => setModal(false)}>Cancel</Button><Button variant='danger' onClick={() => setModal(false)}>Delete</Button></>}>
        <Input label='Type the product name to confirm' />
      </Modal>
      <Drawer open={drawer} onClose={() => setDrawer(false)} title='Your cart'>
        <EmptyState title='Your cart is empty' description='Add something you love.' />
      </Drawer>
    </div>
  )
}

export default DesignSystem
