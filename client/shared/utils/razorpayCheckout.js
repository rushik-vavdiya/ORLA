// Loads the Razorpay browser script once, then opens Checkout for one payment.

let scriptLoading = null

const loadRazorpayScript = () => {
  if (window.Razorpay) return Promise.resolve()
  if (scriptLoading) return scriptLoading

  scriptLoading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptLoading = null
      reject(new Error('Could not load Razorpay Checkout'))
    }
    document.body.appendChild(script)
  })

  return scriptLoading
}

// Opens Razorpay Checkout. Resolves with { razorpayOrderId, razorpayPaymentId, razorpaySignature }
// or rejects if the customer closes / payment fails.
export const openRazorpayCheckout = async ({
  keyId,
  razorpayOrderId,
  amountPaise,
  currency = 'INR',
  orderNumber,
  customerName,
  customerEmail
}) => {
  await loadRazorpayScript()

  return new Promise((resolve, reject) => {
    const themeColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--clay')
      .trim()
    const checkout = new window.Razorpay({
      key: keyId,
      amount: amountPaise,
      currency,
      name: 'ORLA',
      description: `Order ${orderNumber}`,
      order_id: razorpayOrderId,
      prefill: {
        name: customerName || '',
        email: customerEmail || ''
      },
      theme: { color: themeColor },
      handler: response => {
        resolve({
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature
        })
      },
      modal: {
        ondismiss: () => reject(new Error('Payment cancelled'))
      }
    })

    checkout.on('payment.failed', response => {
      reject(
        new Error(
          response?.error?.description ||
            response?.error?.reason ||
            'Payment failed'
        )
      )
    })

    checkout.open()
  })
}
