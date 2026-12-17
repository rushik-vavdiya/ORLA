import { FiArrowLeft, FiArrowRight, FiCheck, FiSend } from 'react-icons/fi'

/**
 * Shared multi-step apply layout (structure like a wizard card):
 * top horizontal stepper → step title → fields → Back / Continue|Submit.
 * Uses existing ORLA tokens (ink/clay/ivory) — not a new theme.
 */

export const applyFieldClass =
  'min-h-12 w-full rounded-lg border border-line bg-ivory px-[13px] py-3 text-[13px] outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

export const applyLabelClass =
  'mb-1.5 block text-[11px] font-medium uppercase tracking-[0.07em] text-ink'

export const applyHintClass = 'mt-1 text-xs text-ink-soft'

/** Label with required asterisk */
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

/** Horizontal numbered steps with connecting lines */
export const HorizontalStepper = ({ steps, currentStep }) => (
  <ol
    className='flex w-full items-start justify-between gap-1 sm:gap-2'
    aria-label='Application steps'
  >
    {steps.map((step, index) => {
      const isDone = index < currentStep
      const isCurrent = index === currentStep
      const isLast = index === steps.length - 1

      return (
        <li
          key={step.label}
          className={`flex min-w-0 items-start ${isLast ? 'flex-none' : 'flex-1'}`}
        >
          <span
            className='flex min-w-0 flex-col items-center gap-2 text-center'
            aria-current={isCurrent ? 'step' : undefined}
          >
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors ${
                isDone
                  ? 'border-ink bg-ink text-ivory'
                  : isCurrent
                    ? 'border-ink bg-ink text-ivory'
                    : 'border-line bg-white text-ink-soft'
              }`}
            >
              {isDone ? <FiCheck aria-hidden='true' className='size-4' /> : index + 1}
            </span>
            <span
              className={`max-w-[4.5rem] truncate text-[11px] font-semibold sm:max-w-none sm:text-xs ${
                isCurrent || isDone ? 'text-ink' : 'text-ink-soft'
              }`}
            >
              {step.label}
            </span>
          </span>

          {!isLast && (
            <span
              aria-hidden='true'
              className={`mx-1 mt-[17px] h-px min-w-[12px] flex-1 sm:mx-2 ${
                isDone ? 'bg-ink' : 'bg-line'
              }`}
            />
          )}
        </li>
      )
    })}
  </ol>
)

/** "1 Your store" style header inside the form */
export const StepHeading = ({ stepNumber, title, text }) => (
  <div className='mb-6'>
    <h2 className='flex flex-wrap items-center gap-3 font-display text-[clamp(22px,2.4vw,28px)] font-semibold tracking-[-0.03em]'>
      <span
        aria-hidden='true'
        className='grid size-8 place-items-center rounded-full bg-clay/15 text-sm font-semibold text-ink'
      >
        {stepNumber}
      </span>
      {title}
    </h2>
    {text && <p className='mt-2 text-sm text-ink-soft'>{text}</p>}
  </div>
)

/**
 * Card shell: stepper on top, then form body + footer actions.
 */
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
    <div className='overflow-hidden rounded-xl border border-line bg-white shadow-[0_24px_60px_-40px_rgba(23,22,20,0.35)]'>
      <div className='border-b border-line px-5 py-5 sm:px-8 sm:py-6'>
        <HorizontalStepper steps={steps} currentStep={currentStep} />
      </div>

      <form onSubmit={onSubmit} className='flex flex-col gap-6 px-5 py-7 sm:px-8 sm:py-8'>
        {children}

        {error && (
          <p
            role='alert'
            className='rounded-lg border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'
          >
            {error}
          </p>
        )}

        <div className='mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6'>
          {currentStep > 0 ? (
            <button
              type='button'
              onClick={onBack}
              className='inline-flex min-h-12 items-center gap-2 rounded-lg border border-line bg-stone/40 px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-stone'
            >
              <FiArrowLeft aria-hidden='true' className='size-4' />
              Back
            </button>
          ) : (
            <span className='text-xs text-ink-soft'>
              Step 1 of {steps.length}
            </span>
          )}

          <button
            type='submit'
            disabled={saving}
            className='inline-flex min-h-12 items-center gap-2 rounded-lg bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-wait disabled:opacity-60'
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
