import { useState } from 'react'
import { Link } from 'react-router-dom'
import InfoPage, { Accent, Eyebrow } from '../../layouts/InfoPage.jsx'
import Container from '../../components/common/Container.jsx'
import Reveal from '../../components/common/Reveal.jsx'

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

const toggleClass = active =>
  `min-h-11 shrink-0 border px-5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors ${
    active ? 'border-ink bg-ink text-ivory' : 'border-line bg-white text-ink-soft hover:border-clay hover:text-clay'
  }`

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
      <Container className='py-14 sm:py-24'>
        <Reveal as='section'>
          <Eyebrow>Size chart</Eyebrow>
          <h2 className='font-display text-[clamp(30px,4.2vw,52px)] font-semibold leading-[1.02] tracking-[-0.045em]'>
            Find your <Accent>size.</Accent>
          </h2>

          <div className='mt-8 flex flex-wrap items-center justify-between gap-4'>
            <div className='flex flex-wrap gap-2' role='group' aria-label='Choose a size chart'>
              {Object.keys(charts).map(name => (
                <button key={name} type='button' aria-pressed={category === name} onClick={() => setCategory(name)} className={toggleClass(category === name)}>
                  {name}
                </button>
              ))}
            </div>
            <div className='flex' role='group' aria-label='Choose a unit'>
              {['cm', 'in'].map(name => (
                <button key={name} type='button' aria-pressed={unit === name} onClick={() => setUnit(name)} className={toggleClass(unit === name)}>
                  {name}
                </button>
              ))}
            </div>
          </div>

          <div className='table-wrap mt-6 overflow-x-auto border border-line bg-white'>
            <table className='stack-table w-full min-w-[520px] border-collapse text-center text-sm tabular-nums'>
              <caption className='sr-only'>{category} size chart, body measurements in {unit === 'cm' ? 'centimetres' : 'inches'}</caption>
              <thead className='bg-ink text-ivory'>
                <tr>
                  {chart.columns.map(column => (
                    <th key={column} scope='col' className='px-4 py-4 text-[10px] font-semibold uppercase tracking-[0.16em]'>{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {chart.rows.map(([size, ...values]) => (
                  <tr key={size} className='border-t border-line transition-colors even:bg-ivory/60 hover:bg-stone/60'>
                    <th scope='row' className='px-4 py-4 font-display text-lg font-semibold'>{size}</th>
                    {values.map((value, index) => (
                      <td key={chart.columns[index + 1]} data-label={chart.columns[index + 1]} className='whitespace-nowrap px-4 py-4 text-ink-soft'>
                        {Array.isArray(value) ? formatRange(value, unit) : value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className='mt-4 text-[13px] leading-6 text-ink-soft'>
            This is a general guide to body measurements. Each label cuts differently, so check the fit notes on the product page.
          </p>
        </Reveal>

        <section className='mt-16 sm:mt-24'>
          <Reveal>
            <Eyebrow>How to measure</Eyebrow>
            <h2 className='font-display text-[clamp(26px,3.4vw,40px)] font-semibold tracking-[-0.04em]'>
              Use a soft tape, <Accent>kept level.</Accent>
            </h2>
          </Reveal>
          <ol className='mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {measurements.map((item, index) => (
              <Reveal as='li' key={item.title} delay={index * 100} className='border border-line bg-white p-6'>
                <span className='font-editorial text-4xl italic leading-none text-clay'>{String(index + 1).padStart(2, '0')}</span>
                <h3 className='mt-5 font-display text-xl font-semibold tracking-[-0.02em]'>{item.title}</h3>
                <p className='mt-2 text-sm leading-6 text-ink-soft'>{item.text}</p>
              </Reveal>
            ))}
          </ol>
        </section>

        <Reveal className='mt-12 flex flex-wrap gap-4'>
          <Link to='/faq' className='inline-flex min-h-12 items-center border border-ink px-7 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors hover:bg-ink hover:text-ivory'>Read the FAQs →</Link>
          <Link to='/contact' className='inline-flex min-h-12 items-center bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory transition-colors hover:bg-clay'>Contact ORLA →</Link>
        </Reveal>
      </Container>
    </InfoPage>
  )
}

export default SizeGuide
