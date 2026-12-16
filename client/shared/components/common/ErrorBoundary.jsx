import { Component } from 'react'

// Without this, one error leaves the whole screen blank
class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <main role='alert' className='flex min-h-screen flex-col items-center justify-center gap-4 bg-ivory p-6 text-center text-ink'>
        <h1 className='font-display text-3xl'>This page did not load</h1>
        <p className='text-sm text-ink-soft'>Check your connection, then load it again.</p>
        <button type='button' onClick={() => window.location.reload()} className='bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[.14em] text-white'>
          Reload page
        </button>
      </main>
    )
  }
}

export default ErrorBoundary
