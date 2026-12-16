import { FiMapPin } from 'react-icons/fi'
import Panel from '../components/dashboard/Panel.jsx'

const ZONES = [
  { name: 'Central Surat', pin: '395001 – 395003', slots: 'Morning + afternoon' },
  { name: 'Adajan / Pal', pin: '395009', slots: 'Afternoon' },
  { name: 'Vesu / Piplod', pin: '395007', slots: 'Morning' },
  { name: 'Ring Road belt', pin: '395002', slots: 'All day' }
]

const DeliveryCoveragePage = () => (
  <section className='mx-auto max-w-3xl'>
    <header className='mb-6'>
      <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>Account</p>
      <h1 className='mt-2 font-display text-3xl font-semibold tracking-[-0.03em]'>Coverage area</h1>
      <p className='mt-2 text-sm text-ink-soft'>
        Demo zones for this rider. Wire to live hub data when the API is ready.
      </p>
    </header>

    <Panel title='Assigned zones' subtitle='Where you pick up and drop today'>
      <ul className='divide-y divide-line'>
        {ZONES.map(zone => (
          <li key={zone.name} className='flex gap-4 px-5 py-4'>
            <span className='grid size-10 shrink-0 place-items-center rounded-full bg-clay/10 text-clay'>
              <FiMapPin aria-hidden='true' className='size-4' />
            </span>
            <div>
              <p className='text-sm font-semibold'>{zone.name}</p>
              <p className='mt-1 text-[13px] text-ink-soft'>PIN {zone.pin}</p>
              <p className='mt-1 text-xs text-ink-soft'>{zone.slots}</p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  </section>
)

export default DeliveryCoveragePage
