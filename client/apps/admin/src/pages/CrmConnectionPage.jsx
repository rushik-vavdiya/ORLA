import { useCallback, useEffect, useState } from 'react'
import { FiCheck, FiLink2, FiXCircle } from 'react-icons/fi'
import { connectCrm, disconnectCrm, getCrmConnection, testCrmConnection } from '@shared/api/crm.api.js'

const errorMessage = error =>
  error?.response?.data?.message || error?.message || 'Something went wrong. Please try again.'

const fieldClass =
  'box-border min-h-12 w-full rounded-lg border border-line bg-white px-3.5 text-sm outline-none transition placeholder:text-ink-soft/60 hover:border-ink/30 focus:border-clay focus:ring-2 focus:ring-clay/15'

const buttonClass =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-7 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors disabled:cursor-not-allowed disabled:opacity-50'

const CrmConnectionPage = () => {
  const [info, setInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState(null) // { ok, text }

  const load = useCallback(async () => {
    try {
      const res = await getCrmConnection()
      const data = res.data?.data
      setInfo(data)
      setBaseUrl(current => current || data?.baseUrl || '')
    } catch (error) {
      setMessage({ ok: false, text: errorMessage(error) })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const run = async (name, action, okText) => {
    setBusy(name)
    setMessage(null)
    try {
      const res = await action()
      setMessage({ ok: true, text: okText(res.data?.data) })
      return res.data?.data
    } catch (error) {
      setMessage({ ok: false, text: errorMessage(error) })
    } finally {
      setBusy('')
    }
  }

  const onConnect = async event => {
    event.preventDefault()
    const data = await run('connect', () => connectCrm({ apiKey, baseUrl }), d =>
      `Connected${d?.workspaceName ? ` to ${d.workspaceName}` : ''}. New orders, signups and messages now flow into the CRM.`)
    if (data) { setInfo(data); setApiKey('') }
  }

  const onTest = () => run('test', testCrmConnection, d => `Connection works${d?.workspaceName ? ` (${d.workspaceName})` : ''}.`)

  const onDisconnect = async () => {
    if (!window.confirm('Disconnect from the CRM? Orla will stop sending data. Data already in the CRM stays there.')) return
    const data = await run('disconnect', disconnectCrm, () => 'Disconnected.')
    if (data) setInfo(data)
  }

  const connected = info?.connected

  return (
    <div className='mx-auto grid max-w-2xl gap-6'>
      <header>
        <h1 className='font-display text-3xl font-semibold tracking-[-0.04em]'>CRM connection</h1>
        <p className='mt-2 text-sm leading-relaxed text-ink-soft'>
          Paste the API key from your CRM and Orla starts sending customers, orders, carts and contact
          messages to it. No code and no restart needed.
        </p>
      </header>

      {message && (
        <p
          role='status'
          className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${
            message.ok ? 'border-green-300 bg-green-50 text-green-900' : 'border-red-300 bg-red-50 text-red-900'
          }`}
        >
          {message.ok ? <FiCheck className='mt-0.5 size-4 shrink-0' aria-hidden='true' /> : <FiXCircle className='mt-0.5 size-4 shrink-0' aria-hidden='true' />}
          {message.text}
        </p>
      )}

      <section className='rounded-2xl border border-line bg-white p-6'>
        {loading ? (
          <p className='text-sm text-ink-soft'>Loading…</p>
        ) : connected ? (
          <div className='grid gap-4'>
            <div className='flex items-center gap-3'>
              <span className='grid size-9 place-items-center rounded-full bg-green-100 text-green-800'><FiLink2 aria-hidden='true' /></span>
              <div>
                <p className='font-medium'>Connected{info.workspaceName ? ` to ${info.workspaceName}` : ''}</p>
                <p className='text-xs text-ink-soft'>{info.baseUrl} · key {info.keyHint}{info.source === 'env' ? ' (from server settings)' : ''}</p>
              </div>
            </div>
            <div className='flex flex-wrap gap-3'>
              {info.source === 'admin' && (
                <button type='button' onClick={onTest} disabled={Boolean(busy)} className={`${buttonClass} bg-ink text-ivory hover:bg-clay`}>
                  {busy === 'test' ? 'Testing…' : 'Test connection'}
                </button>
              )}
              {info.source === 'admin' && (
                <button type='button' onClick={onDisconnect} disabled={Boolean(busy)} className={`${buttonClass} border border-line bg-white hover:border-clay`}>
                  Disconnect
                </button>
              )}
            </div>
            <p className='text-xs text-ink-soft'>To switch to another key, disconnect first and paste the new one.</p>
          </div>
        ) : (
          <form onSubmit={onConnect} className='grid gap-5'>
            <label className='grid gap-2 text-[13px] font-medium'>
              CRM address
              <input className={fieldClass} value={baseUrl} onChange={e => setBaseUrl(e.target.value)} placeholder='https://crm.yourstore.com' required />
              <span className='text-xs font-normal text-ink-soft'>The web address where your CRM runs.</span>
            </label>
            <label className='grid gap-2 text-[13px] font-medium'>
              API key
              <input className={fieldClass} value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder='orla_live_…' autoComplete='off' spellCheck='false' required />
              <span className='text-xs font-normal text-ink-soft'>In the CRM: Settings, API keys, New key. Copy the secret key shown once.</span>
            </label>
            <div>
              <button type='submit' disabled={busy === 'connect'} className={`${buttonClass} bg-ink text-ivory hover:bg-clay`}>
                <FiLink2 aria-hidden='true' className='size-4' />
                {busy === 'connect' ? 'Checking…' : 'Connect'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}

export default CrmConnectionPage
