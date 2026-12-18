import { FiArrowLeft, FiArrowRight, FiCheck, FiSend } from 'react-icons/fi'

/**
 * Shared multi-step apply shell for seller + delivery applications.
 * Tokens: ink / clay / ivory / line — keep both flows visually consistent.
 */

export const applyFieldClass =
  'box-border h-12 w-full border border-line bg-ivory px-[13px] text-[13px] outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

export const applyTextareaClass =
  'box-border min-h-[128px] w-full resize-y border border-line bg-ivory px-[13px] py-3 text-[13px] outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

export const applyLabelClass =
  'mb-2 block text-[11px] font-medium uppercase tracking-[0.08em] text-ink'

export const applyHintClass = 'mt-1.5 text-xs leading-5 text-ink-soft'

export const FieldLabel = ({ htmlFor, children, required = false }) => (
  <label htmlFor={htmlFor} className={applyLabelClass}>
    {children}
    {required && (
      <span className='text-bad' aria-hidden='true'>
        {' '}
        *
      </span>
    )}
  </label>
)

/** Compact choice row (seller type / vehicle type). */
export const ChoiceGroup = ({
  name,
  value,
  options,
  onChange,
  label,
  required = false
}) => (
  <fieldset className='min-w-0'>
    {label && (
      <legend className={applyLabelClass}>
        {label}
        {required && (
          <span className='text-bad' aria-hidden='true'>
            {' '}
            *
          </span>
        )}
      </legend>
    )}
    <div className='grid gap-2 sm:grid-cols-2 lg:grid-cols-3'>
      {options.map(option => {
        const selected = value === option.value
        return (
          <label
            key={option.value}
            className={`flex min-h-12 cursor-pointer items-center gap-3 border px-3.5 transition-colors ${
              selected
                ? 'border-clay bg-clay/5 shadow-[inset_0_0_0_1px_var(--clay)]'
                : 'border-line bg-ivory hover:border-ink/30'
            }`}
          >
            <input
              type='radio'
              name={name}
              value={option.value}
              checked={selected}
              required={required}
              onChange={onChange}
              className='sr-only'
            />
            <span
              aria-hidden='true'
              className={`grid size-4 shrink-0 place-items-center border ${
                selected ? 'border-clay bg-clay text-ivory' : 'border-ink/30 bg-white'
              }`}
            >
              {selected && <FiCheck className='size-2.5' strokeWidth={3} />}
            </span>
            <span className='min-w-0'>
              <span className='block text-sm font-semibold text-ink'>{option.label}</span>
              {option.hint && (
                <span className='mt-0.5 block text-xs text-ink-soft'>{option.hint}</span>
              )}
            </span>
          </label>
        )
      })}
    </div>
  </fieldset>
)

/** Review summary tile with edit jump. */
export const ReviewCard = ({ title, onEdit, children, className = '' }) => (
  <div className={`border border-line bg-ivory/50 p-5 ${className}`}>
    <div className='mb-3 flex items-center justify-between gap-3 border-b border-line pb-3'>
      <h3 className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
        {title}
      </h3>
      {onEdit && (
        <button
          type='button'
          onClick={onEdit}
          className='text-xs font-semibold text-ink underline underline-offset-4 transition-colors hover:text-clay'
        >
          Edit
        </button>
      )}
    </div>
    <div className='min-w-0 text-sm'>{children}</div>
  </div>
)

export const HorizontalStepper = ({ steps, currentStep }) => {
  const progress = steps.length > 1 ? (currentStep / (steps.length - 1)) * 100 : 0

  return (
    <div>
      <div className='mb-5 flex items-center justify-between gap-3'>
        <p className='text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
          Application
        </p>
        <p className='text-xs tabular-nums text-ink-soft'>
          Step {currentStep + 1} of {steps.length}
        </p>
      </div>

      <div
        aria-hidden='true'
        className='mb-6 h-1 w-full overflow-hidden bg-stone'
      >
        <div
          className='h-full bg-clay transition-[width] duration-300 ease-out'
          style={{ width: `${progress}%` }}
        />
      </div>

      <ol className='grid gap-3 sm:grid-cols-4' aria-label='Application steps'>
        {steps.map((step, index) => {
          const isDone = index < currentStep
          const isCurrent = index === currentStep

          return (
            <li
              key={step.label}
              className={`flex items-center gap-3 border px-3 py-3 transition-colors ${
                isCurrent
                  ? 'border-clay bg-clay/5'
                  : isDone
                    ? 'border-ink/20 bg-white'
                    : 'border-line bg-white'
              }`}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span
                className={`grid size-8 shrink-0 place-items-center text-[11px] font-semibold ${
                  isDone || isCurrent
                    ? 'bg-ink text-ivory'
                    : 'border border-line bg-ivory text-ink-soft'
                }`}
              >
                {isDone ? <FiCheck aria-hidden='true' className='size-3.5' /> : index + 1}
              </span>
              <span className='min-w-0'>
                <span
                  className={`block truncate text-sm font-semibold ${
                    isCurrent || isDone ? 'text-ink' : 'text-ink-soft'
                  }`}
                >
                  {step.label}
                </span>
                {step.short && (
                  <span className='mt-0.5 hidden truncate text-[11px] text-ink-soft sm:block'>
                    {step.short}
                  </span>
                )}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export const StepHeading = ({ stepNumber, title, text }) => (
  <header className='border-b border-line pb-5'>
    <p className='text-[11px] font-semibold uppercase tracking-[0.16em] text-clay'>
      Step {stepNumber}
    </p>
    <h2 className='mt-2 font-display text-[clamp(26px,3vw,34px)] font-semibold tracking-[-0.035em] text-ink'>
      {title}
    </h2>
    {text && <p className='mt-2 max-w-[52ch] text-sm leading-relaxed text-ink-soft'>{text}</p>}
  </header>
)

export const ApplyWizard = ({
  steps,
  currentStep,
  onBack,
  onSubmit,
  submitLabel = 'Submit application',
  continueLabel = 'Continue',
  saving = false,
  error = '',
  children
}) => {
  const isLastStep = currentStep >= steps.length - 1

  return (
    <div className='overflow-hidden border border-line bg-white shadow-[0_28px_70px_-48px_rgba(var(--ink-rgb),0.45)]'>
      <div className='border-b border-line bg-ivory/40 px-5 py-6 sm:px-8'>
        <HorizontalStepper steps={steps} currentStep={currentStep} />
      </div>

      <form
        onSubmit={onSubmit}
        className='flex flex-col gap-7 px-5 py-7 sm:gap-8 sm:px-8 sm:py-9'
      >
        {children}

        {error && (
          <p
            role='alert'
            className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'
          >
            {error}
          </p>
        )}

        <div className='flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6'>
          {currentStep > 0 ? (
            <button
              type='button'
              onClick={onBack}
              className='inline-flex min-h-12 items-center gap-2 border border-line bg-white px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-ivory'
            >
              <FiArrowLeft aria-hidden='true' className='size-4' />
              Back
            </button>
          ) : (
            <p className='text-xs text-ink-soft'>All fields marked * are required.</p>
          )}

          <button
            type='submit'
            disabled={saving}
            className='inline-flex min-h-12 items-center gap-2 bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-wait disabled:opacity-60'
          >
            {isLastStep ? (
              <>
                {saving ? 'Submitting…' : submitLabel}
                {!saving && <FiSend aria-hidden='true' className='size-3.5' />}
              </>
            ) : (
              <>
                {continueLabel}
                <FiArrowRight aria-hidden='true' className='size-4' />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

/** Shared status / blocked / loading cards for apply pages. */
export const ApplyStatusCard = ({
  icon: Icon,
  toneClass,
  title,
  text,
  children,
  actions
}) => (
  <section className='overflow-hidden border border-line bg-white shadow-[0_28px_70px_-48px_rgba(var(--ink-rgb),0.45)]'>
    <div className='border-b border-line bg-ivory/40 px-5 py-6 sm:px-8 sm:py-7'>
      <div className='flex items-start gap-4'>
        <span
          className={`grid size-12 shrink-0 place-items-center ${toneClass}`}
        >
          <Icon aria-hidden='true' className='size-6' />
        </span>
        <div className='min-w-0'>
          <h2 className='font-display text-[clamp(24px,2.8vw,32px)] font-semibold tracking-[-0.03em]'>
            {title}
          </h2>
          {text && (
            <p className='mt-2 max-w-[56ch] text-sm leading-relaxed text-ink-soft'>
              {text}
            </p>
          )}
        </div>
      </div>
    </div>
    {(children || actions) && (
      <div className='px-5 py-6 sm:px-8 sm:py-7'>
        {children}
        {actions && <div className='mt-6 flex flex-wrap gap-3'>{actions}</div>}
      </div>
    )}
  </section>
)

export const ApplyMetaGrid = ({ items }) => (
  <dl className='grid gap-4 sm:grid-cols-2'>
    {items.map(item => (
      <div key={item.label} className='border border-line bg-ivory/40 px-4 py-3.5'>
        <dt className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
          {item.label}
        </dt>
        <dd className='mt-1.5 break-words text-sm font-medium text-ink'>
          {item.value || '—'}
        </dd>
      </div>
    ))}
  </dl>
)
