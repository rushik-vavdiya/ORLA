import { availableCurrencies, currencyName, rateText } from '@shared/utils/formatPrice.js'

// Picks the currency the price fields are typed in. Prices are always saved in rupees.
const CurrencySelect = ({ id, value, onChange }) => {
  const currencies = availableCurrencies()

  return (
    <div className='flex flex-wrap items-center gap-3'>
      <label htmlFor={id} className='text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'>
        Enter prices in
      </label>
      <select
        id={id}
        value={value}
        onChange={event => onChange(event.target.value)}
        className='h-10 border border-line bg-white px-3 text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'
      >
        {currencies.map(currency => (
          <option key={currency} value={currency}>
            {currency} - {currencyName(currency)}
          </option>
        ))}
      </select>
      {value !== 'INR' && (
        <p className='text-xs text-ink-soft'>
          {rateText(value)} today. The price is saved in rupees.
        </p>
      )}
      {currencies.length === 1 && (
        <p className='text-xs text-ink-soft'>Exchange rates are unavailable, so only rupees can be used.</p>
      )}
    </div>
  )
}

export default CurrencySelect
