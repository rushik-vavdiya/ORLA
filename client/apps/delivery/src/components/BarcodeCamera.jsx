import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'

const READER_ID = 'delivery-barcode-reader'

// Camera scanner for the striped barcode. The camera picture is read at its full
// sharpness: a barcode's thin bars are lost when the picture is made smaller.
const BarcodeCamera = ({ onCode, onError }) => {
  const videoRef = useRef(null)
  const callbacks = useRef({ onCode, onError })
  const [ready, setReady] = useState(false)

  useEffect(() => {
    callbacks.current = { onCode, onError }
  })

  useEffect(() => {
    let active = true
    let stream = null
    let timer = null
    const reader = new Html5Qrcode(READER_ID, { formatsToSupport: [Html5QrcodeSupportedFormats.CODE_128], verbose: false })
    const canvas = document.createElement('canvas')

    // Looks at the middle of the picture, where the guide line is
    const readFrame = async () => {
      const video = videoRef.current

      if (video?.videoWidth) {
        const height = Math.round(video.videoHeight / 2)
        canvas.width = video.videoWidth
        canvas.height = height
        canvas.getContext('2d').drawImage(video, 0, (video.videoHeight - height) / 2, canvas.width, height, 0, 0, canvas.width, height)

        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))

        try {
          const text = await reader.scanFile(new File([blob], 'frame.png', { type: 'image/png' }), false)
          if (active) callbacks.current.onCode(text)
        } catch {
          // no barcode in this picture; try the next one
        }
      }

      if (active) timer = setTimeout(readFrame, 250)
    }

    const start = async () => {
      try {
        const camera = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }
        })

        if (!active) {
          camera.getTracks().forEach(track => track.stop())
          return
        }

        stream = camera
        videoRef.current.srcObject = camera
        await videoRef.current.play()
        setReady(true)
        readFrame()
      } catch {
        if (active) callbacks.current.onError('Camera could not start. Allow camera access, or upload a photo instead.')
      }
    }

    start()

    return () => {
      active = false
      clearTimeout(timer)
      stream?.getTracks().forEach(track => track.stop())
    }
  }, [])

  return (
    <div className='overflow-hidden border border-line bg-white p-4'>
      <div className='relative bg-ink/5'>
        <video ref={videoRef} muted playsInline className='block min-h-[240px] w-full' />
        <span aria-hidden='true' className='pointer-events-none absolute inset-x-[5%] top-1/2 h-0.5 bg-bad' />
      </div>
      <div id={READER_ID} className='hidden' />
      <p className='mt-3 text-center text-xs text-ink-soft'>
        {ready ? 'Put the red line across the whole barcode, and hold still.' : 'Waiting for camera…'}
      </p>
    </div>
  )
}

export default BarcodeCamera
