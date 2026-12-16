import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Html5Qrcode, Html5QrcodeScannerState, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { FiAlignJustify, FiCamera, FiImage, FiType } from 'react-icons/fi'
import { findDeliveryOrderByNumber } from '@shared/api/orders.api.js'
import { DELIVERY_BASE_PATH } from '../config/navigation.js'
import { parseOrderNumber, parseScanPayload } from '../utils/parseScanPayload.js'

const SCANNER_ID = 'delivery-qr-reader'

// Each camera scanner reads only its own kind of code
const SCANNERS = {
  qr: {
    format: Html5QrcodeSupportedFormats.QR_CODE,
    box: { width: 240, height: 240 },
    hint: 'Looking for the square QR code…'
  },
  barcode: {
    format: Html5QrcodeSupportedFormats.CODE_128,
    // a wide, low frame, the shape of a barcode
    box: (width, height) => ({ width: Math.round(width * 0.95), height: Math.round(Math.min(height, 260) * 0.45) }),
    hint: 'Looking for the striped barcode… hold it close and straight'
  }
}

const safeStopScanner = async scanner => {
  if (!scanner) return

  try {
    const state = scanner.getState?.()
    if (
      state === Html5QrcodeScannerState.SCANNING ||
      state === Html5QrcodeScannerState.PAUSED
    ) {
      await scanner.stop()
    }
  } catch {
    // Not running / already stopped
  }

  try {
    scanner.clear()
  } catch {
    // Element may already be gone
  }
}

const DeliveryScanPage = () => {
  const navigate = useNavigate()
  const scannerRef = useRef(null)
  const handledRef = useRef(false)
  const [mode, setMode] = useState('qr') // qr | barcode | upload | manual
  const [error, setError] = useState('')
  const [scanning, setScanning] = useState(false)
  const [manual, setManual] = useState('')

  const goToOrder = async payload => {
    if (handledRef.current) return

    let orderId = parseScanPayload(payload)
    const orderNumber = parseOrderNumber(payload)

    if (!orderId && !orderNumber) {
      setError('No order code found. Use a shipping label from ORLA.')
      return
    }

    handledRef.current = true

    if (!orderId) {
      try {
        const response = await findDeliveryOrderByNumber(orderNumber)
        orderId = response.data.data.orderId
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Could not find this order')
        // wait a moment, or the camera would ask again many times a second
        setTimeout(() => {
          handledRef.current = false
        }, 2000)
        return
      }
    }

    const scanner = scannerRef.current
    scannerRef.current = null
    await safeStopScanner(scanner)
    navigate(`${DELIVERY_BASE_PATH}/scan/${orderId}`)
  }

  useEffect(() => {
    const config = SCANNERS[mode]
    if (!config) return undefined

    let active = true
    handledRef.current = false
    let scanner = null

    const start = async () => {
      setError('')
      setScanning(false)

      // Wait a tick so the #reader element is in the DOM (Strict Mode safe)
      await new Promise(resolve => setTimeout(resolve, 0))
      if (!active) return

      const host = document.getElementById(SCANNER_ID)
      if (!host) return

      scanner = new Html5Qrcode(SCANNER_ID, { formatsToSupport: [config.format], verbose: false })
      scannerRef.current = scanner

      try {
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 8, qrbox: config.box },
          decoded => {
            if (!active || handledRef.current) return
            goToOrder(decoded)
          },
          () => {}
        )

        if (!active) {
          await safeStopScanner(scanner)
          return
        }

        setScanning(true)
      } catch {
        if (active) {
          setError(
            'Camera could not start. Allow camera access, or upload a QR image instead.'
          )
          setScanning(false)
        }
        await safeStopScanner(scanner)
        if (scannerRef.current === scanner) scannerRef.current = null
      }
    }

    start()

    return () => {
      active = false
      const current = scanner || scannerRef.current
      scannerRef.current = null
      // Fire-and-forget; never throw into React's unmount path
      Promise.resolve(safeStopScanner(current)).catch(() => {})
      setScanning(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  const handleFile = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setError('')

    const fileScanner = new Html5Qrcode(SCANNER_ID + '-file')

    try {
      const decoded = await fileScanner.scanFile(file, true)
      await goToOrder(decoded)
    } catch {
      setError('Could not read a code in that image. Try a clearer, closer photo of the label.')
    } finally {
      await safeStopScanner(fileScanner)
    }
  }

  const handleManual = event => {
    event.preventDefault()
    goToOrder(manual)
  }

  return (
    <section className='mx-auto max-w-2xl'>
      <header className='mb-6'>
        <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>Scan</p>
        <h1 className='mt-2 font-display text-3xl font-semibold tracking-[-0.03em]'>
          Scan shipping label
        </h1>
        <p className='mt-2 text-sm text-ink-soft'>
          Scan the QR code or the barcode on the label, or upload a photo. Only delivery partners can use this.
        </p>
      </header>

      <div className='mb-4 flex flex-wrap gap-2'>
        {[
          { key: 'qr', label: 'QR scanner', icon: FiCamera },
          { key: 'barcode', label: 'Barcode scanner', icon: FiAlignJustify },
          { key: 'upload', label: 'Upload image', icon: FiImage },
          { key: 'manual', label: 'Enter code', icon: FiType }
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type='button'
            onClick={() => {
              setMode(key)
              setError('')
            }}
            className={`inline-flex min-h-10 items-center gap-2 border px-4 text-xs font-semibold tracking-wide transition-colors ${
              mode === key
                ? 'border-ink bg-ink text-ivory'
                : 'border-line bg-white text-ink-soft hover:border-ink hover:text-ink'
            }`}
          >
            <Icon aria-hidden='true' className='size-3.5' />
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p role='alert' className='mb-4 border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      {SCANNERS[mode] && (
        <div className='overflow-hidden border border-line bg-white p-4'>
          {/* a new box for each scanner, so the last camera cannot linger in it */}
          <div key={mode} id={SCANNER_ID} className='min-h-[240px] overflow-hidden bg-ink/5' />
          <p className='mt-3 text-center text-xs text-ink-soft'>
            {scanning ? SCANNERS[mode].hint : 'Waiting for camera…'}
          </p>
        </div>
      )}

      {mode === 'barcode' && (
        <form onSubmit={handleManual} className='mt-4 flex flex-wrap gap-2 border border-line bg-white p-4'>
          <label htmlFor='scanner-machine' className='basis-full text-xs text-ink-soft'>
            Using a barcode scanner machine? Click the box, then scan the sticker.
          </label>
          <input
            id='scanner-machine'
            value={manual}
            onChange={event => setManual(event.target.value)}
            placeholder='MH-…'
            autoComplete='off'
            className='min-h-11 min-w-0 flex-1 border border-line bg-ivory px-3 text-sm outline-none focus:border-clay'
          />
          <button type='submit' className='min-h-11 bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory hover:bg-clay'>
            Open order
          </button>
        </form>
      )}

      {mode === 'upload' && (
        <div className='border border-line bg-white p-8 text-center'>
          <FiImage aria-hidden='true' className='mx-auto size-8 text-clay' />
          <p className='mt-3 text-sm text-ink-soft'>Upload a photo of the label’s QR code or barcode.</p>
          <label className='mt-5 inline-flex min-h-11 cursor-pointer items-center bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay'>
            Choose image
            <input
              type='file'
              accept='image/*'
              capture='environment'
              onChange={handleFile}
              className='sr-only'
            />
          </label>
          <div id={`${SCANNER_ID}-file`} className='hidden' />
        </div>
      )}

      {mode === 'manual' && (
        <form onSubmit={handleManual} className='border border-line bg-white p-6'>
          <label
            htmlFor='manual-order'
            className='mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft'
          >
            Order number, order ID or QR link
          </label>
          <input
            id='manual-order'
            value={manual}
            onChange={event => setManual(event.target.value)}
            placeholder='MH-…, order id or link'
            className='min-h-12 w-full border border-line bg-ivory px-3 text-sm outline-none focus:border-clay focus:ring-1 focus:ring-clay'
          />
          <button
            type='submit'
            className='mt-4 min-h-11 bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay'
          >
            Open order
          </button>
        </form>
      )}
    </section>
  )
}

export default DeliveryScanPage
