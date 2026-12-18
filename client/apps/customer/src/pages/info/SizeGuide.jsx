import { useState } from 'react'
import { FiInfo } from 'react-icons/fi'
import InfoPage, { Accent, Eyebrow } from '../../layouts/InfoPage.jsx'
import Container from '../../components/common/Container.jsx'
import Reveal from '../../components/common/Reveal.jsx'
import { HelpFooter, HelpNav } from '../../components/info/HelpPages.jsx'

// General body measurements in centimetres, as [from, to]. Inches are worked out from these.
const charts = {
  Women: {
    columns: ['Size', 'UK', 'US', 'EU', 'Bust', 'Waist', 'Hips'],
    rows: [
      ['XS', '6', '2', '34', [80, 83], [62, 65], [88, 91]],
      ['S', '8–10', '4–6', '36–38', [84, 91], [66, 73], [92, 99]],
      ['M', '12', '8', '40', [92, 96], [74, 78], [100, 104]],
      ['L', '14', '10', '42', [97, 102], [79, 84], [105, 110]],
      ['XL', '16', '12', '44', [103, 108], [85, 90], [111, 116]]
    ]
  },
  'Men tops': {
    columns: ['Size', 'EU', 'Chest', 'Waist'],
    rows: [
      ['S', '44–46', [88, 96], [73, 81]],
      ['M', '48–50', [96, 104], [81, 89]],
      ['L', '52–54', [104, 112], [89, 97]],
      ['XL', '56–58', [112, 124], [97, 109]],
      ['XXL', '60–62', [124, 136], [109, 121]]
    ]
  },
  'Men trousers': {
    columns: ['Waist size', 'EU', 'Waist', 'Hips'],
    rows: [
      ['28', '44', [70, 73], [87, 90]],
      ['30', '46', [75, 78], [92, 95]],
      ['32', '48', [80, 83], [97, 100]],
      ['34', '50', [85, 88], [102, 105]],
      ['36', '52', [90, 94], [107, 110]],
      ['38', '54', [96, 100], [112, 115]]
    ]
  }
}

const measurements = [
  { title: 'Chest or bust', text: 'Measure around the fullest part, keeping the tape level under your arms.' },
  { title: 'Waist', text: 'Measure around your natural waistline, the narrowest part of your torso.' },
  { title: 'Hips', text: 'Stand with your feet together and measure around the fullest part.' },
  { title: 'Inside leg', text: 'Measure from the top of your inner thigh down to your ankle bone.' }
]

const formatRange = ([from, to], unit) => {
  const convert = value => (unit === 'cm' ? value : Math.round((value / 2.54) * 2) / 2)
  return `${convert(from)}–${convert(to)}`
}

// A row of pill buttons where one is picked
const Segmented = ({ label, options, value, onChange }) => (
  <div role='group' aria-label={label} className='inline-flex rounded-full border border-line bg-ivory/60 p-1'>
    {options.map(option => (
      <button
        key={option}
        type='button'
        aria-pressed={value === option}
        onClick={() => onChange(option)}
        className={`min-h-9 whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition-colors sm:px-4 ${
          value === option ? 'bg-ink text-ivory shadow-sm' : 'text-ink-soft hover:text-ink'
        }`}
      >
        {option}
      </button>
    ))}
  </div>
)

const SizeGuide = () => {
  const [category, setCategory] = useState('Women')
  const [unit, setUnit] = useState('cm')
  const chart = charts[category]

  return (
    <InfoPage
      eyebrow='Find your fit'
      crumb='Size guide'
      title='Size guide'
      intro='Sizing can differ between independent labels. Use each product page as the best guide for that piece.'
    >
      <HelpNav />

      <section className='bg-ivory'>
        <Container className='py-12 sm:py-16'>
          <Reveal as='div'>
            <div className='flex flex-wrap items-end justify-between gap-4'>
              <div>
                <Eyebrow>Size chart</Eyebrow>
                <h2 className='font-display text-[clamp(30px,4vw,48px)] font-semibold leading-[1.04] tracking-[-0.045em]'>
                  Find your <Accent>size.</Accent>
                </h2>
              </div>
              <p className='max-w-[40ch] text-sm leading-7 text-ink-soft'>
                Body measurements, not garment measurements. Pick a chart and a unit.
              </p>
            </div>

            <div className='mt-8 overflow-hidden rounded-2xl border border-line bg-white'>
              <div className='flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-6'>
                <Segmented label='Choose a size chart' options={Object.keys(charts)} value={category} onChange={setCategory} />
                <Segmented label='Choose a unit' options={['cm', 'in']} value={unit} onChange={setUnit} />
              </div>

              <div className='table-wrap overflow-x-auto'>
                <table className='stack-table w-full min-w-[520px] border-collapse text-center text-sm tabular-nums'>
                  <caption className='sr-only'>{category} size chart, body measurements in {unit === 'cm' ? 'centimetres' : 'inches'}</caption>
                  <thead className='bg-ivory/70'>
                    <tr>
                      {chart.columns.map((column, index) => (
                        <th
                          key={column}
                          scope='col'
                          className={`px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft ${index === 0 ? 'text-left sm:pl-6' : ''}`}
                        >
                          {column}
                          {index > 0 && Array.isArray(chart.rows[0][index]) && (
                            <span className='ml-1 font-normal normal-case tracking-normal text-ink-soft/70'>({unit})</span>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {chart.rows.map(([size, ...values]) => (
                      <tr key={size} className='border-t border-line transition-colors hover:bg-clay/[0.04]'>
                        <th scope='row' className='px-4 py-4 text-left sm:pl-6'>
                          <span className='inline-grid min-w-10 place-items-center rounded-full bg-ink px-2.5 py-1 font-display text-sm font-semibold text-ivory'>
                            {size}
                          </span>
                        </th>
                        {values.map((value, index) => (
                          <td key={chart.columns[index + 1]} data-label={chart.columns[index + 1]} className='whitespace-nowrap px-4 py-4 text-ink'>
                            {Array.isArray(value) ? formatRange(value, unit) : value}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className='flex items-start gap-2.5 border-t border-line bg-ivory/40 px-4 py-3.5 text-[13px] leading-6 text-ink-soft sm:px-6'>
                <FiInfo aria-hidden='true' className='mt-1 size-4 shrink-0 text-clay' />
                This is a general guide to body measurements. Each label cuts differently, so check the fit notes on the product page.
              </p>
            </div>
          </Reveal>
        </Container>
      </section>

      <section aria-labelledby='measure-heading' className='border-t border-line bg-ivory'>
        <Container className='py-12 sm:py-16'>
          <Reveal>
            <Eyebrow>How to measure</Eyebrow>
            <h2 id='measure-heading' className='font-display text-[clamp(26px,3.4vw,40px)] font-semibold tracking-[-0.04em]'>
              Use a soft tape, <Accent>kept level.</Accent>
            </h2>
          </Reveal>
          <ol className='mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {measurements.map((item, index) => (
              <Reveal as='li' key={item.title} delay={index * 100} className='rounded-2xl border border-line bg-white p-6'>
                <span className='grid size-11 place-items-center rounded-full bg-clay/10 font-editorial text-xl italic text-clay'>
                  {index + 1}
                </span>
                <h3 className='mt-5 font-display text-xl font-semibold tracking-[-0.02em]'>{item.title}</h3>
                <p className='mt-2 text-sm leading-6 text-ink-soft'>{item.text}</p>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>

      <HelpFooter current='/size-guide' />
    </InfoPage>
  )
}

export default SizeGuide
