import { useEffect, useRef, useState } from 'react'
import {
  FiCheck,
  FiGlobe,
  FiImage,
  FiLink,
  FiList,
  FiDroplet,
  FiSettings,
  FiUpload
} from 'react-icons/fi'
import {
  getPublicSiteSettings,
  updateSiteFooter,
  updateSiteSeo,
  updateSiteTheme,
  uploadSiteLogo
} from '@shared/api/siteSettings.api.js'
import PanelError from '@shared/components/panel/PanelError.jsx'
import {
  cacheSiteSettings,
  normalizeSiteSettings,
  SITE_THEME_PRESETS
} from '@shared/utils/siteBranding.js'
import {
  getPageSeoFallback,
  SEO_PAGE_OPTIONS
} from '@shared/utils/siteSeo.js'
import defaultLogo from '@shared/assets/images/logo.svg'

const COLOR_FIELDS = [
  { key: 'ivory', label: 'Page background' },
  { key: 'white', label: 'Card surface' },
  { key: 'ink', label: 'Text and dark surfaces' },
  { key: 'stone', label: 'Muted surface' },
  { key: 'clay', label: 'Main accent' },
  { key: 'clayLight', label: 'Light accent' }
]

const SOCIAL_FIELDS = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'x', label: 'X' },
  { key: 'tiktok', label: 'TikTok' }
]

const SECTIONS = [
  { id: 'logo', label: 'Storefront logo', icon: FiImage },
  { id: 'theme', label: 'Color theme', icon: FiDroplet },
  { id: 'seo', label: 'Search & SEO', icon: FiGlobe },
  { id: 'footer', label: 'Footer & contact', icon: FiLink }
]

const errorMessage = error =>
  error?.response?.data?.message || error?.message || 'Request failed'

const fieldClass =
  'box-border min-h-12 w-full rounded-lg border border-line bg-white px-3.5 text-sm outline-none transition placeholder:text-ink-soft/60 hover:border-ink/30 focus:border-clay focus:ring-2 focus:ring-clay/15'

const textareaClass =
  'box-border w-full rounded-lg border border-line bg-white px-3.5 py-3 text-sm outline-none transition placeholder:text-ink-soft/60 hover:border-ink/30 focus:border-clay focus:ring-2 focus:ring-clay/15'

const Label = ({ htmlFor, children, hint }) => (
  <label htmlFor={htmlFor} className='grid gap-2 text-[13px] font-medium'>
    {children}
    {hint && <span className='text-xs font-normal text-ink-soft'>{hint}</span>}
  </label>
)

const Eyebrow = ({ children }) => (
  <p className='mb-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay'>
    <span className='h-px w-9 bg-clay' />
    {children}
  </p>
)

const SectionCard = ({ id, number, icon: Icon, title, description, children }) => (
  <section
    id={id}
    aria-labelledby={`${id}-heading`}
    className='scroll-mt-28 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(var(--ink-rgb),0.04),0_12px_32px_-20px_rgba(var(--ink-rgb),0.14)]'
  >
    <header className='flex flex-wrap items-start gap-4 border-b border-line bg-ivory/40 px-5 py-5 sm:px-8 sm:py-6'>
      <span
        aria-hidden='true'
        className='grid size-11 shrink-0 place-items-center rounded-full border border-clay/30 font-editorial text-xl italic text-clay'
      >
        {number}
      </span>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-3'>
          <span className='grid size-9 place-items-center rounded-full bg-clay/10 text-clay'>
            <Icon aria-hidden='true' className='size-4' />
          </span>
          <h2
            id={`${id}-heading`}
            className='font-display text-xl font-semibold tracking-[-0.03em] sm:text-2xl'
          >
            {title}
          </h2>
        </div>
        {description && (
          <p className='mt-2 max-w-[62ch] text-sm leading-relaxed text-ink-soft'>{description}</p>
        )}
      </div>
    </header>
    <div className='px-5 py-6 sm:px-8 sm:py-8'>{children}</div>
  </section>
)

const SaveButton = ({ saving, label, savingLabel, disabled }) => (
  <button
    type='submit'
    disabled={disabled}
    className='inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'
  >
    <FiCheck aria-hidden='true' className='size-4' />
    {saving ? savingLabel : label}
  </button>
)

const SiteSettingsPage = () => {
  const [settings, setSettings] = useState(() => normalizeSiteSettings())
  const [selectedFile, setSelectedFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingTheme, setSavingTheme] = useState(false)
  const [savingSeo, setSavingSeo] = useState(false)
  const [savingFooter, setSavingFooter] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selectedSeoPage, setSelectedSeoPage] = useState('home')
  const [activeSection, setActiveSection] = useState('logo')
  const previewUrlRef = useRef('')

  useEffect(() => {
    let active = true

    getPublicSiteSettings()
      .then(response => {
        if (active) setSettings(normalizeSiteSettings(response.data.data))
      })
      .catch(requestError => {
        if (active) setError(errorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    },
    []
  )

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      let current = SECTIONS[0].id

      SECTIONS.forEach(section => {
        const target = document.getElementById(section.id)
        if (target && target.getBoundingClientRect().top <= 160) current = section.id
      })

      setActiveSection(current)
    }

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    update()

    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  const chooseLogoFile = event => {
    const file = event.target.files?.[0] || null
    event.target.value = ''
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    previewUrlRef.current = file ? URL.createObjectURL(file) : ''
    setLogoPreview(previewUrlRef.current)
    setSelectedFile(file)
    setError('')
  }

  const clearLogoFile = () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    previewUrlRef.current = ''
    setLogoPreview('')
    setSelectedFile(null)
  }

  const selectPreset = preset => {
    const selected = SITE_THEME_PRESETS.find(theme => theme.id === preset)
    setSettings(current => ({
      ...current,
      theme: {
        preset,
        colors: selected ? { ...selected.colors } : { ...current.theme.colors }
      }
    }))
    setError('')
    setNotice('')
  }

  const changeColor = (key, value) => {
    setSettings(current => ({
      ...current,
      theme: {
        preset: 'custom',
        colors: { ...current.theme.colors, [key]: value }
      }
    }))
    setError('')
    setNotice('')
  }

  const updateSeoField = (field, value) => {
    setSettings(current => ({
      ...current,
      seo: { ...current.seo, [field]: value }
    }))
    setError('')
    setNotice('')
  }

  const updatePageSeoField = (field, value) => {
    setSettings(current => ({
      ...current,
      seo: {
        ...current.seo,
        pages: {
          ...current.seo.pages,
          [selectedSeoPage]: {
            ...current.seo.pages[selectedSeoPage],
            [field]: value
          }
        }
      }
    }))
    setError('')
    setNotice('')
  }

  const updateFooterField = (field, value) => {
    setSettings(current => ({
      ...current,
      footer: { ...current.footer, [field]: value }
    }))
    setError('')
    setNotice('')
  }

  const updateFooterSocial = (field, value) => {
    setSettings(current => ({
      ...current,
      footer: {
        ...current.footer,
        socials: { ...current.footer.socials, [field]: value }
      }
    }))
    setError('')
    setNotice('')
  }

  const handleSaveTheme = async event => {
    event.preventDefault()
    setSavingTheme(true)
    setError('')
    setNotice('')

    try {
      const response = await updateSiteTheme(settings.theme)
      const updatedSettings = cacheSiteSettings(response.data.data)
      setSettings(updatedSettings)
      setNotice('Storefront theme saved.')
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSavingTheme(false)
    }
  }

  const handleSaveSeo = async event => {
    event.preventDefault()
    setSavingSeo(true)
    setError('')
    setNotice('')

    try {
      const response = await updateSiteSeo(settings.seo)
      const updatedSettings = cacheSiteSettings(response.data.data)
      setSettings(updatedSettings)
      setNotice('SEO settings saved.')
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSavingSeo(false)
    }
  }

  const handleSaveFooter = async event => {
    event.preventDefault()
    setSavingFooter(true)
    setError('')
    setNotice('')

    try {
      const response = await updateSiteFooter(settings.footer)
      const updatedSettings = cacheSiteSettings(response.data.data)
      setSettings(updatedSettings)
      setNotice('Footer contact and social settings saved.')
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSavingFooter(false)
    }
  }

  const handleLogoUpload = async event => {
    event.preventDefault()
    if (!selectedFile) {
      setError('Choose a logo image first.')
      return
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('The logo image must be 5 MB or smaller.')
      return
    }

    setUploadingLogo(true)
    setError('')
    setNotice('')

    try {
      const response = await uploadSiteLogo(selectedFile)
      const updatedSettings = cacheSiteSettings(response.data.data)
      setSettings(updatedSettings)
      clearLogoFile()
      setNotice('Storefront logo uploaded.')
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setUploadingLogo(false)
    }
  }

  const selectedSeoPageSettings = settings.seo.pages[selectedSeoPage]
  const selectedSeoPageOption = SEO_PAGE_OPTIONS.find(
    page => page.id === selectedSeoPage
  )
  const seoFallback = getPageSeoFallback(selectedSeoPage)
  const previewTitleTemplate = selectedSeoPageSettings.title
    ? selectedSeoPageSettings.title
    : settings.seo.titleTemplate
  const seoPreviewTitle = previewTitleTemplate
    .replaceAll('{{title}}', seoFallback.title)
    .replaceAll('{{siteName}}', settings.seo.siteName)
  const seoPreviewDescription =
    selectedSeoPageSettings.description || seoFallback.description || settings.seo.description

  return (
    <div className='w-full'>
      <header className='relative isolate overflow-hidden rounded-2xl border border-line bg-ink text-ivory'>
        <div className='absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(212,147,112,0.28),transparent_55%),linear-gradient(135deg,rgba(23,22,20,1)_0%,rgba(40,36,32,1)_100%)]' />
        <div className='relative px-6 py-10 sm:px-10 sm:py-14 lg:px-12'>
          <p className='mb-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory/75'>
            <span className='h-px w-10 bg-clay' />
            Storefront
          </p>
          <div className='flex flex-wrap items-end justify-between gap-6'>
            <div className='max-w-[36ch]'>
              <h1 className='font-display text-[clamp(36px,5vw,56px)] font-semibold leading-[0.96] tracking-[-0.05em]'>
                Site{' '}
                <em className='font-editorial text-[1.08em] font-normal italic tracking-[-0.03em] text-clay'>
                  settings
                </em>
              </h1>
              <p className='mt-5 text-[15px] leading-relaxed text-ivory/75 sm:text-base'>
                Manage the logo, palette, search metadata, and footer details customers see on the
                storefront — one section at a time.
              </p>
            </div>
            <div className='flex items-center gap-3 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-ivory/80 backdrop-blur-sm'>
              <FiSettings aria-hidden='true' className='size-4 text-clay' />
              Admin · Branding & SEO
            </div>
          </div>
        </div>
      </header>

      {error && (
        <div className='mt-6'>
          <PanelError>{error}</PanelError>
        </div>
      )}
      {notice && (
        <p
          role='status'
          className='mt-6 flex items-center gap-2 rounded-xl border border-ok/20 bg-ok/5 px-4 py-3 text-sm text-ok'
        >
          <FiCheck aria-hidden='true' className='size-4 shrink-0' />
          {notice}
        </p>
      )}
      {loading && (
        <p role='status' className='mt-6 text-sm text-ink-soft'>
          Loading current site settings…
        </p>
      )}

      <div className='mt-8 grid gap-6'>
        <aside className='sticky top-20 z-30'>
          <div className='overflow-hidden rounded-2xl border border-line bg-white shadow-[0_8px_24px_-18px_rgba(var(--ink-rgb),0.3)]'>
            <div className='flex items-center justify-between gap-4 border-b border-line px-4 py-3'>
              <FiList aria-hidden='true' className='size-4 text-clay' />
              <p className='mr-auto text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                On this page
              </p>
              <span className='hidden text-xs text-ink-soft sm:inline'>
                Jump to a settings section
              </span>
            </div>
            <nav
              aria-label='Settings sections'
              className='flex flex-wrap gap-2 p-3'
            >
              {SECTIONS.map((section, index) => {
                const isActive = activeSection === section.id
                const Icon = section.icon

                return (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    aria-current={isActive ? 'location' : undefined}
                    className={`inline-flex min-h-10 items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                      isActive
                        ? 'border-clay/30 bg-clay/[0.08] font-medium text-ink'
                        : 'border-transparent text-ink-soft hover:border-line hover:bg-ivory hover:text-ink'
                    }`}
                  >
                    <span
                      className={`grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold tabular-nums ${
                        isActive ? 'bg-clay text-ivory' : 'bg-ivory text-ink-soft'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className='flex items-center gap-2'>
                      <Icon aria-hidden='true' className='size-3.5 shrink-0 opacity-70' />
                      <span>{section.label}</span>
                    </span>
                  </a>
                )
              })}
            </nav>
          </div>
        </aside>

        <div className='grid gap-6'>
          <SectionCard
            id='logo'
            number='1'
            icon={FiImage}
            title='Storefront logo'
            description='Shown in the customer header and anywhere the brand mark appears. JPG, PNG, WEBP, GIF, AVIF, HEIC, BMP, or TIFF up to 5 MB.'
          >
            <div className='grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-10'>
              <div className='flex min-h-44 items-center justify-center rounded-2xl border border-dashed border-line bg-ivory p-8'>
                <img
                  src={logoPreview || settings.logoUrl || defaultLogo}
                  alt='Storefront logo preview'
                  className='max-h-28 max-w-full object-contain'
                />
              </div>

              <form onSubmit={handleLogoUpload} className='grid gap-5'>
                <Eyebrow>Upload</Eyebrow>
                <Label htmlFor='settings-logo-file'>
                  Choose logo image
                  <input
                    id='settings-logo-file'
                    type='file'
                    accept='.jpg,.jpeg,.png,.webp,.gif,.avif,.heic,.heif,.bmp,.tif,.tiff'
                    onChange={chooseLogoFile}
                    className='mt-2 w-full rounded-lg border border-line bg-white p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-ivory file:px-3 file:py-2 file:text-xs file:font-semibold'
                  />
                </Label>
                {selectedFile && (
                  <p className='text-sm text-ink-soft'>
                    Selected: <span className='font-medium text-ink'>{selectedFile.name}</span>
                  </p>
                )}
                <button
                  type='submit'
                  disabled={loading || uploadingLogo || !selectedFile}
                  className='inline-flex min-h-12 items-center justify-center gap-2 justify-self-start rounded-lg bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'
                >
                  <FiUpload aria-hidden='true' className='size-4' />
                  {uploadingLogo ? 'Uploading…' : 'Upload logo'}
                </button>
              </form>
            </div>
          </SectionCard>

          <SectionCard
            id='theme'
            number='2'
            icon={FiDroplet}
            title='Color theme'
            description='Choose a ready palette or fine-tune individual colors for the customer storefront.'
          >
            <form onSubmit={handleSaveTheme} className='grid gap-8'>
              <fieldset className='min-w-0'>
                <legend className='mb-4 flex items-center gap-3'>
                  <span className='grid size-6 place-items-center rounded-full border border-ink/20 text-[11px] font-semibold tabular-nums text-ink-soft'>
                    A
                  </span>
                  <span className='text-[12px] font-semibold uppercase tracking-[0.16em]'>
                    Theme presets
                  </span>
                </legend>
                <div className='grid gap-3 sm:grid-cols-2'>
                  {SITE_THEME_PRESETS.map(theme => (
                    <button
                      key={theme.id}
                      type='button'
                      onClick={() => selectPreset(theme.id)}
                      aria-pressed={settings.theme.preset === theme.id}
                      className={`flex min-h-16 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                        settings.theme.preset === theme.id
                          ? 'border-clay bg-clay/[0.06] ring-2 ring-clay/15'
                          : 'border-line bg-white hover:border-ink/40'
                      }`}
                    >
                      <span className='text-sm font-medium'>{theme.label}</span>
                      <span className='flex shrink-0 gap-1.5' aria-hidden='true'>
                        {['ivory', 'ink', 'clay', 'clayLight'].map(color => (
                          <span
                            key={color}
                            className='size-5 rounded-full border border-ink/10'
                            style={{ backgroundColor: theme.colors[color] }}
                          />
                        ))}
                      </span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className='min-w-0 border-t border-line pt-8'>
                <legend className='mb-4 flex items-center gap-3'>
                  <span className='grid size-6 place-items-center rounded-full border border-ink/20 text-[11px] font-semibold tabular-nums text-ink-soft'>
                    B
                  </span>
                  <span className='text-[12px] font-semibold uppercase tracking-[0.16em]'>
                    Custom colors
                  </span>
                </legend>
                <div className='grid gap-3 sm:grid-cols-2'>
                  {COLOR_FIELDS.map(field => (
                    <label
                      key={field.key}
                      className='flex items-center justify-between gap-3 rounded-xl border border-line bg-ivory/30 px-4 py-3 text-sm'
                    >
                      <span>{field.label}</span>
                      <span className='flex items-center gap-2'>
                        <span className='font-mono text-xs text-ink-soft'>
                          {settings.theme.colors[field.key]}
                        </span>
                        <input
                          type='color'
                          value={settings.theme.colors[field.key]}
                          onChange={event =>
                            changeColor(field.key, event.target.value.toUpperCase())
                          }
                          aria-label={field.label}
                          className='size-9 cursor-pointer rounded-md border-0 bg-transparent p-0'
                        />
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <SaveButton
                saving={savingTheme}
                label='Save theme'
                savingLabel='Saving…'
                disabled={loading || savingTheme}
              />
            </form>
          </SectionCard>

          <SectionCard
            id='seo'
            number='3'
            icon={FiGlobe}
            title='Search engine optimization'
            description='Set search and social metadata for the storefront. Product, collection, and seller pages still use their live content automatically.'
          >
            <form onSubmit={handleSaveSeo} className='grid gap-8'>
              <fieldset className='min-w-0'>
                <legend className='mb-4 flex items-center gap-3'>
                  <span className='grid size-6 place-items-center rounded-full border border-ink/20 text-[11px] font-semibold tabular-nums text-ink-soft'>
                    A
                  </span>
                  <span className='text-[12px] font-semibold uppercase tracking-[0.16em]'>
                    Global SEO defaults
                  </span>
                </legend>
                <div className='grid gap-5 sm:grid-cols-2'>
                  <div className='sm:col-span-2'>
                    <Label htmlFor='seo-site-url' hint='Used to build canonical links and the sitemap.'>
                      Storefront URL
                      <input
                        id='seo-site-url'
                        type='url'
                        value={settings.seo.siteUrl}
                        onChange={event => updateSeoField('siteUrl', event.target.value)}
                        placeholder='https://www.example.com'
                        maxLength={2048}
                        required
                        className={`${fieldClass} mt-2 font-normal`}
                      />
                    </Label>
                  </div>
                  <Label htmlFor='seo-site-name'>
                    Site name
                    <input
                      id='seo-site-name'
                      value={settings.seo.siteName}
                      onChange={event => updateSeoField('siteName', event.target.value)}
                      maxLength={100}
                      required
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='seo-default-title'>
                    Default page title
                    <input
                      id='seo-default-title'
                      value={settings.seo.defaultTitle}
                      onChange={event => updateSeoField('defaultTitle', event.target.value)}
                      maxLength={120}
                      required
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <div className='sm:col-span-2'>
                    <Label
                      htmlFor='seo-title-template'
                      hint='Use {{title}} and {{siteName}} to insert each page title and site name.'
                    >
                      Title template
                      <input
                        id='seo-title-template'
                        value={settings.seo.titleTemplate}
                        onChange={event => updateSeoField('titleTemplate', event.target.value)}
                        maxLength={160}
                        required
                        className={`${fieldClass} mt-2 font-normal`}
                      />
                    </Label>
                  </div>
                  <div className='sm:col-span-2'>
                    <Label
                      htmlFor='seo-description'
                      hint={`Aim for about 150–160 characters. ${settings.seo.description.length}/160`}
                    >
                      Default meta description
                      <textarea
                        id='seo-description'
                        value={settings.seo.description}
                        onChange={event => updateSeoField('description', event.target.value)}
                        maxLength={500}
                        rows={3}
                        required
                        className={`${textareaClass} mt-2 font-normal`}
                      />
                    </Label>
                  </div>
                  <Label htmlFor='seo-keywords'>
                    Default keywords
                    <input
                      id='seo-keywords'
                      value={settings.seo.keywords}
                      onChange={event => updateSeoField('keywords', event.target.value)}
                      maxLength={500}
                      placeholder='independent fashion, clothing'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='seo-author'>
                    Meta author / publisher
                    <input
                      id='seo-author'
                      value={settings.seo.author}
                      onChange={event => updateSeoField('author', event.target.value)}
                      maxLength={100}
                      placeholder='ORLA'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='seo-social-image'>
                    Social preview image URL
                    <input
                      id='seo-social-image'
                      type='url'
                      value={settings.seo.socialImage}
                      onChange={event => updateSeoField('socialImage', event.target.value)}
                      maxLength={2048}
                      placeholder='https://...'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label
                    htmlFor='seo-robots-policy'
                    hint='A site-wide no-index policy also removes pages from the sitemap. Page-specific settings can further restrict individual pages.'
                  >
                    Default crawler behavior
                    <select
                      id='seo-robots-policy'
                      value={settings.seo.robotsPolicy}
                      onChange={event => updateSeoField('robotsPolicy', event.target.value)}
                      className={`${fieldClass} mt-2 font-normal`}
                    >
                      <option value='index,follow'>Index pages and follow links</option>
                      <option value='noindex,follow'>Do not index pages; follow links</option>
                      <option value='index,nofollow'>Index pages; do not follow links</option>
                      <option value='noindex,nofollow'>Do not index or follow links</option>
                    </select>
                  </Label>
                  <Label htmlFor='seo-og-locale'>
                    Open Graph locale
                    <input
                      id='seo-og-locale'
                      value={settings.seo.ogLocale}
                      onChange={event => updateSeoField('ogLocale', event.target.value)}
                      maxLength={10}
                      pattern='[a-z]{2}_[A-Z]{2}'
                      placeholder='en_US'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='seo-twitter'>
                    X / Twitter handle
                    <input
                      id='seo-twitter'
                      value={settings.seo.twitterHandle}
                      onChange={event => updateSeoField('twitterHandle', event.target.value)}
                      maxLength={80}
                      placeholder='@orla'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='seo-twitter-creator'>
                    Twitter creator handle
                    <input
                      id='seo-twitter-creator'
                      value={settings.seo.twitterCreator}
                      onChange={event => updateSeoField('twitterCreator', event.target.value)}
                      maxLength={80}
                      placeholder='@creator'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='seo-facebook-app-id'>
                    Facebook App ID
                    <input
                      id='seo-facebook-app-id'
                      inputMode='numeric'
                      pattern='[0-9]*'
                      value={settings.seo.facebookAppId}
                      onChange={event => updateSeoField('facebookAppId', event.target.value)}
                      maxLength={32}
                      placeholder='123456789012345'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='seo-google'>
                    Google site verification
                    <input
                      id='seo-google'
                      value={settings.seo.googleSiteVerification}
                      onChange={event =>
                        updateSeoField('googleSiteVerification', event.target.value)
                      }
                      maxLength={200}
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='seo-bing'>
                    Bing site verification
                    <input
                      id='seo-bing'
                      value={settings.seo.bingSiteVerification}
                      onChange={event =>
                        updateSeoField('bingSiteVerification', event.target.value)
                      }
                      maxLength={200}
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='seo-yandex'>
                    Yandex site verification
                    <input
                      id='seo-yandex'
                      value={settings.seo.yandexSiteVerification}
                      onChange={event =>
                        updateSeoField('yandexSiteVerification', event.target.value)
                      }
                      maxLength={200}
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='seo-pinterest'>
                    Pinterest site verification
                    <input
                      id='seo-pinterest'
                      value={settings.seo.pinterestSiteVerification}
                      onChange={event =>
                        updateSeoField('pinterestSiteVerification', event.target.value)
                      }
                      maxLength={200}
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                </div>
              </fieldset>

              <fieldset className='min-w-0 border-t border-line pt-8'>
                <legend className='mb-4 flex items-center gap-3'>
                  <span className='grid size-6 place-items-center rounded-full border border-ink/20 text-[11px] font-semibold tabular-nums text-ink-soft'>
                    B
                  </span>
                  <span className='text-[12px] font-semibold uppercase tracking-[0.16em]'>
                    Page-specific SEO
                  </span>
                </legend>

                <Label htmlFor='seo-page-select'>
                  Page or page type
                  <select
                    id='seo-page-select'
                    value={selectedSeoPage}
                    onChange={event => setSelectedSeoPage(event.target.value)}
                    className={`${fieldClass} mt-2 max-w-xl font-normal`}
                  >
                    {SEO_PAGE_OPTIONS.map(page => (
                      <option key={page.id} value={page.id}>
                        {page.label} ({page.path})
                      </option>
                    ))}
                  </select>
                </Label>

                <div className='mt-5 grid gap-5 sm:grid-cols-2'>
                  <Label
                    htmlFor='seo-page-title'
                    hint='Dynamic pages can use {{title}} and {{siteName}}.'
                  >
                    Page title
                    <input
                      id='seo-page-title'
                      value={selectedSeoPageSettings.title}
                      onChange={event => updatePageSeoField('title', event.target.value)}
                      maxLength={120}
                      placeholder={seoFallback.title}
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label
                    htmlFor='seo-page-canonical'
                    hint='Dynamic pages can use {{path}}, {{slug}}, or {{categoryPath}}.'
                  >
                    Canonical path override
                    <input
                      id='seo-page-canonical'
                      value={selectedSeoPageSettings.canonicalPath}
                      onChange={event => updatePageSeoField('canonicalPath', event.target.value)}
                      maxLength={2048}
                      placeholder={selectedSeoPageOption?.path}
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <div className='sm:col-span-2'>
                    <Label
                      htmlFor='seo-page-description'
                      hint='Use {{description}} to retain live product, collection, or seller descriptions.'
                    >
                      Page meta description
                      <textarea
                        id='seo-page-description'
                        value={selectedSeoPageSettings.description}
                        onChange={event => updatePageSeoField('description', event.target.value)}
                        maxLength={500}
                        rows={3}
                        placeholder={seoFallback.description}
                        className={`${textareaClass} mt-2 font-normal`}
                      />
                    </Label>
                  </div>
                  <Label htmlFor='seo-page-keywords'>
                    Page keywords
                    <input
                      id='seo-page-keywords'
                      value={selectedSeoPageSettings.keywords}
                      onChange={event => updatePageSeoField('keywords', event.target.value)}
                      maxLength={500}
                      placeholder={settings.seo.keywords || 'Use global keywords'}
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='seo-page-social'>
                    Page social image URL
                    <input
                      id='seo-page-social'
                      type='url'
                      value={selectedSeoPageSettings.socialImage}
                      onChange={event => updatePageSeoField('socialImage', event.target.value)}
                      maxLength={2048}
                      placeholder='Use the global image'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                </div>

                <div className='mt-5 flex flex-wrap gap-5'>
                  <label className='flex items-center gap-2.5 text-sm'>
                    <input
                      type='checkbox'
                      checked={selectedSeoPageSettings.noIndex}
                      onChange={event => updatePageSeoField('noIndex', event.target.checked)}
                      className='size-4 accent-ink'
                    />
                    Ask search engines not to index this page
                  </label>
                  <label className='flex items-center gap-2.5 text-sm'>
                    <input
                      type='checkbox'
                      checked={selectedSeoPageSettings.noFollow}
                      onChange={event => updatePageSeoField('noFollow', event.target.checked)}
                      className='size-4 accent-ink'
                    />
                    Ask crawlers not to follow links
                  </label>
                </div>

                <div className='mt-6 grid gap-2 rounded-2xl border border-line bg-ivory p-5'>
                  <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                    Search and social preview
                  </p>
                  <p className='font-medium text-clay'>{seoPreviewTitle}</p>
                  <p className='break-all text-xs text-ink-soft'>
                    {settings.seo.siteUrl || 'Storefront URL'}/
                    {selectedSeoPageOption?.path.replace(/^\//, '')}
                  </p>
                  <p className='text-sm leading-relaxed text-ink-soft'>{seoPreviewDescription}</p>
                  <img
                    src={
                      selectedSeoPageSettings.socialImage ||
                      settings.seo.socialImage ||
                      settings.logoUrl ||
                      defaultLogo
                    }
                    alt=''
                    className='mt-2 max-h-28 max-w-48 object-contain'
                  />
                </div>
              </fieldset>

              <SaveButton
                saving={savingSeo}
                label='Save SEO settings'
                savingLabel='Saving SEO…'
                disabled={loading || savingSeo}
              />
            </form>
          </SectionCard>

          <SectionCard
            id='footer'
            number='4'
            icon={FiLink}
            title='Footer contact & social'
            description='Customer-care details, store location, hours, and social links shown on the footer and included in organization structured data for search engines.'
          >
            <form onSubmit={handleSaveFooter} className='grid gap-8'>
              <fieldset className='min-w-0'>
                <legend className='mb-4 flex items-center gap-3'>
                  <span className='grid size-6 place-items-center rounded-full border border-ink/20 text-[11px] font-semibold tabular-nums text-ink-soft'>
                    A
                  </span>
                  <span className='text-[12px] font-semibold uppercase tracking-[0.16em]'>
                    Customer care
                  </span>
                </legend>
                <div className='grid gap-5 sm:grid-cols-2'>
                  <div className='sm:col-span-2'>
                    <Label htmlFor='footer-support-desc'>
                      Support description
                      <input
                        id='footer-support-desc'
                        value={settings.footer.supportDescription}
                        onChange={event =>
                          updateFooterField('supportDescription', event.target.value)
                        }
                        maxLength={240}
                        className={`${fieldClass} mt-2 font-normal`}
                      />
                    </Label>
                  </div>
                  <Label htmlFor='footer-email'>
                    Support email
                    <input
                      id='footer-email'
                      type='email'
                      value={settings.footer.contactEmail}
                      onChange={event => updateFooterField('contactEmail', event.target.value)}
                      maxLength={254}
                      placeholder='support@example.com'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='footer-phone'>
                    Support phone
                    <input
                      id='footer-phone'
                      type='tel'
                      value={settings.footer.contactPhone}
                      onChange={event => updateFooterField('contactPhone', event.target.value)}
                      maxLength={40}
                      placeholder='+1 555 123 4567'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <div className='sm:col-span-2'>
                    <Label htmlFor='footer-hours'>
                      Business hours
                      <textarea
                        id='footer-hours'
                        value={settings.footer.businessHours}
                        onChange={event => updateFooterField('businessHours', event.target.value)}
                        maxLength={300}
                        rows={2}
                        placeholder={'Mon - Fri 09:00 - 18:00\nSat 10:00 - 16:00'}
                        className={`${textareaClass} mt-2 font-normal`}
                      />
                    </Label>
                  </div>
                </div>
              </fieldset>

              <fieldset className='min-w-0 border-t border-line pt-8'>
                <legend className='mb-4 flex items-center gap-3'>
                  <span className='grid size-6 place-items-center rounded-full border border-ink/20 text-[11px] font-semibold tabular-nums text-ink-soft'>
                    B
                  </span>
                  <span className='text-[12px] font-semibold uppercase tracking-[0.16em]'>
                    Store location
                  </span>
                </legend>
                <div className='grid gap-5 sm:grid-cols-2'>
                  <Label htmlFor='footer-location'>
                    Location name
                    <input
                      id='footer-location'
                      value={settings.footer.locationName}
                      onChange={event => updateFooterField('locationName', event.target.value)}
                      maxLength={120}
                      placeholder='Head office'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <Label htmlFor='footer-map'>
                    Map link
                    <input
                      id='footer-map'
                      type='url'
                      value={settings.footer.mapUrl}
                      onChange={event => updateFooterField('mapUrl', event.target.value)}
                      maxLength={2048}
                      placeholder='https://maps.google.com/...'
                      className={`${fieldClass} mt-2 font-normal`}
                    />
                  </Label>
                  <div className='sm:col-span-2'>
                    <Label htmlFor='footer-address'>
                      Address
                      <textarea
                        id='footer-address'
                        value={settings.footer.address}
                        onChange={event => updateFooterField('address', event.target.value)}
                        maxLength={500}
                        rows={3}
                        placeholder={'Street address\nCity, region, postal code\nCountry'}
                        className={`${textareaClass} mt-2 font-normal`}
                      />
                    </Label>
                  </div>
                </div>
              </fieldset>

              <fieldset className='min-w-0 border-t border-line pt-8'>
                <legend className='mb-4 flex items-center gap-3'>
                  <span className='grid size-6 place-items-center rounded-full border border-ink/20 text-[11px] font-semibold tabular-nums text-ink-soft'>
                    C
                  </span>
                  <span className='text-[12px] font-semibold uppercase tracking-[0.16em]'>
                    Social profiles
                  </span>
                </legend>
                <div className='grid gap-5 sm:grid-cols-2'>
                  {SOCIAL_FIELDS.map(field => (
                    <Label key={field.key} htmlFor={`footer-social-${field.key}`}>
                      {field.label} URL
                      <input
                        id={`footer-social-${field.key}`}
                        type='url'
                        value={settings.footer.socials[field.key]}
                        onChange={event => updateFooterSocial(field.key, event.target.value)}
                        maxLength={2048}
                        placeholder='https://...'
                        className={`${fieldClass} mt-2 font-normal`}
                      />
                    </Label>
                  ))}
                </div>
              </fieldset>

              <SaveButton
                saving={savingFooter}
                label='Save footer settings'
                savingLabel='Saving footer…'
                disabled={loading || savingFooter}
              />
            </form>
          </SectionCard>
        </div>
      </div>
    </div>
  )
}

export default SiteSettingsPage
