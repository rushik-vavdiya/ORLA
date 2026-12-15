import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// A custom confirmation popup in place of window.confirm.
//
//   const [confirm, confirmDialog] = useConfirm()
//   if (await confirm({ title: 'Delete it?', message: '…', confirmLabel: 'Delete' })) { … }
//   return <>…{confirmDialog}</>
//
// confirm() resolves to true when the user confirms, false on cancel, Escape or a click outside.
export const useConfirm = () => {
  const [request, setRequest] = useState(null)
  const resolveRef = useRef(null)

  const confirm = useCallback(
    options =>
      new Promise(resolve => {
        resolveRef.current?.(false)
        resolveRef.current = resolve
        setRequest(options)
      }),
    []
  )

  const close = useCallback(result => {
    resolveRef.current?.(result)
    resolveRef.current = null
    setRequest(null)
  }, [])

  const dialog = request ? <ConfirmDialog {...request} onClose={close} /> : null

  return [confirm, dialog]
}

const ConfirmDialog = ({
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = true,
  onClose
}) => {
  const cancelRef = useRef(null)
  const confirmRef = useRef(null)

  // Focus the safe choice, close on Escape, keep Tab inside the popup, lock page scroll
  useEffect(() => {
    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    cancelRef.current?.focus()
    document.body.style.overflow = 'hidden'

    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose(false)
      }

      if (event.key === 'Tab') {
        const first = cancelRef.current
        const last = confirmRef.current
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [onClose])

  return createPortal(
    <div
      className='fixed inset-0 z-[100] grid place-items-center bg-ink/55 p-4'
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose(false)
      }}
    >
      <div
        role='alertdialog'
        aria-modal='true'
        aria-labelledby='confirm-title'
        aria-describedby='confirm-message'
        className='w-full max-w-md bg-white p-6 shadow-2xl'
      >
        <h2 id='confirm-title' className='font-display text-xl font-semibold tracking-[-0.02em]'>
          {title}
        </h2>
        {message && (
          <p id='confirm-message' className='mt-2 text-sm leading-relaxed text-ink-soft'>
            {message}
          </p>
        )}
        <div className='mt-6 flex flex-wrap justify-end gap-3'>
          <button
            ref={cancelRef}
            type='button'
            onClick={() => onClose(false)}
            className='inline-flex min-h-11 items-center border border-line px-5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink'
          >
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type='button'
            onClick={() => onClose(true)}
            className={`inline-flex min-h-11 items-center px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition-opacity hover:opacity-90 ${
              danger ? 'bg-bad' : 'bg-ink'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
