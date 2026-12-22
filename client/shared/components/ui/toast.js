import { createElement } from 'react'
import hotToast from 'react-hot-toast'
import { ToastCard } from './Toast.jsx'

// Works with the existing <Toaster /> already mounted in every app:
//   toast.success('Saved'), toast.error('Failed', 'Try again')
const show = kind => (title, description) =>
  hotToast.custom(t => createElement(ToastCard, { kind, title, description, onClose: () => hotToast.dismiss(t.id), className: t.visible ? 'animate-pop-in' : 'opacity-0' }), { duration: kind === 'error' ? 5000 : 3500 })

export const toast = { success: show('success'), error: show('error'), info: show('info') }

export default ToastCard
