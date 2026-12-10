import { useEffect, useRef, useState } from 'react'

const TypewriterRun = ({ text, visibleCount, isTyping }) => {
  const characters = Array.from(text)
  const caret = (
    <span
      aria-hidden='true'
      className='ml-px inline-block h-[0.95em] w-[2px] translate-y-[0.08em] bg-clay align-baseline animate-type-caret'
    />
  )

  return (
    <span aria-hidden='true' className='whitespace-pre-wrap'>
      {characters.map((character, index) => (
        <span key={`${index}-${character}`}>
          {isTyping && index === visibleCount && caret}
          <span className={index < visibleCount ? 'visible' : 'invisible'}>
            {character}
          </span>
        </span>
      ))}
      {isTyping && visibleCount >= characters.length && caret}
    </span>
  )
}

const SectionHeading = ({
  eyebrow,
  title = '',
  emphasis = '',
  description = '',
  id,
  className = ''
}) => {
  const headingRef = useRef(null)
  const titleText = `${title}${emphasis}`
  const titleLength = Array.from(titleText).length
  const descriptionLength = Array.from(description).length
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const supportsIntersectionObserver =
    typeof window !== 'undefined' && 'IntersectionObserver' in window
  const [hasStarted, setHasStarted] = useState(
    prefersReducedMotion || !supportsIntersectionObserver
  )
  const [titleProgress, setTitleProgress] = useState(
    prefersReducedMotion ? titleLength : 0
  )
  const [descriptionProgress, setDescriptionProgress] = useState(
    prefersReducedMotion ? descriptionLength : 0
  )
  const titleAccessibleText = titleText.replace(/\s+/g, ' ').trim()

  useEffect(() => {
    const heading = headingRef.current
    if (!heading || prefersReducedMotion || !supportsIntersectionObserver) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasStarted(true)
          observer.disconnect()
        }
      },
      { threshold: 0.35 }
    )

    observer.observe(heading)
    return () => observer.disconnect()
  }, [
    descriptionLength,
    prefersReducedMotion,
    supportsIntersectionObserver,
    titleLength
  ])

  useEffect(() => {
    if (!hasStarted || prefersReducedMotion) return

    let timer
    let titleIndex = 0
    let descriptionIndex = 0

    const typeDescription = () => {
      descriptionIndex += 1
      setDescriptionProgress(descriptionIndex)

      if (descriptionIndex < descriptionLength) {
        timer = setTimeout(typeDescription, 13)
      }
    }

    const typeTitle = () => {
      titleIndex += 1
      setTitleProgress(titleIndex)

      if (titleIndex < titleLength) {
        timer = setTimeout(typeTitle, 32)
      } else if (descriptionLength > 0) {
        timer = setTimeout(typeDescription, 180)
      }
    }

    if (titleLength > 0) {
      timer = setTimeout(typeTitle, 32)
    } else if (descriptionLength > 0) {
      timer = setTimeout(typeDescription, 13)
    }

    return () => clearTimeout(timer)
  }, [descriptionLength, hasStarted, prefersReducedMotion, titleLength])

  const titleCharacters = Array.from(title)
  const titlePartProgress = Math.min(titleProgress, titleCharacters.length)
  const emphasisProgress = Math.max(0, titleProgress - titleCharacters.length)
  const isTypingTitle = hasStarted && titleProgress < titleLength
  const isTypingDescription =
    hasStarted &&
    titleProgress >= titleLength &&
    descriptionProgress < descriptionLength

  return (
    <header
      ref={headingRef}
      className={`mb-[clamp(20px,2vw,32px)] grid gap-10 ${description ? 'min-[961px]:grid-cols-[1.3fr_1fr] min-[961px]:items-end' : ''} ${className}`}
    >
      <div>
        {eyebrow && (
          <p className='mb-3 font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
            {eyebrow}
          </p>
        )}
        <h2
          id={id}
          aria-label={titleAccessibleText}
          className='font-display text-[clamp(34px,3.5vw,60px)] font-semibold leading-[1.02] tracking-[-0.035em] text-balance text-ink'
        >
          <TypewriterRun
            text={title}
            visibleCount={titlePartProgress}
            isTyping={isTypingTitle && titleProgress < titleCharacters.length}
          />
          <em className='font-editorial text-[1.1em] font-normal italic leading-[0.9] tracking-[-0.01em] text-clay'>
            <TypewriterRun
              text={emphasis}
              visibleCount={emphasisProgress}
              isTyping={isTypingTitle && titleProgress >= titleCharacters.length}
            />
          </em>
        </h2>
      </div>
      {description && (
        <p
          aria-label={description}
          className='w-full max-w-[420px] font-body text-[clamp(16px,1.15vw,18px)] leading-[1.6] text-pretty text-ink-soft min-[961px]:justify-self-end'
        >
          <TypewriterRun
            text={description}
            visibleCount={descriptionProgress}
            isTyping={isTypingDescription}
          />
        </p>
      )}
    </header>
  )
}

export default SectionHeading
