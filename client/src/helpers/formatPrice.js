export const INR_PER_USD = 85

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
})

export const formatUsdPrice = price => {
  if (price == null || price === '') return ''

  const amountInInr = Number(price)
  return Number.isFinite(amountInInr)
    ? usdFormatter.format(amountInInr / INR_PER_USD)
    : ''
}


const compactUsdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1
})

// Short price for chart axes, for example $1.2K
export const formatCompactUsdPrice = price =>
  compactUsdFormatter.format(Number(price || 0) / INR_PER_USD)
