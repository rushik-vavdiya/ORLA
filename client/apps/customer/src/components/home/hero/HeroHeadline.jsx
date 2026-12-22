import { motion, useReducedMotion } from 'framer-motion'

const ease = [0.22, 1, 0.36, 1]

// Headline that rises in word by word. lines: [{ text, accent? }]. `accent` lines use the serif italic.
const HeroHeadline = ({ id, lines, className = '' }) => {
  const reduce = useReducedMotion()
  // Running word index across lines, for the stagger
  const offsets = lines.map((_, i) => lines.slice(0, i).reduce((sum, l) => sum + l.text.split(' ').length, 0))
  return (
    <h1 id={id} className={className}>
      {lines.map(({ text, accent }, line) => (
        <span key={text} className='block'>
          {text.split(' ').map((word, w) => {
            const i = offsets[line] + w
            return (
              <span key={`${word}-${i}`} className='mr-[0.22em] inline-block overflow-hidden pb-[0.12em] align-bottom last:mr-0'>
                <motion.span
                  className={`inline-block ${accent ? 'font-editorial font-normal italic text-brand-300' : ''}`}
                  initial={reduce ? false : { y: '110%', rotate: 4 }}
                  animate={{ y: 0, rotate: 0 }}
                  transition={{ duration: 0.9, ease, delay: 0.15 + i * 0.09 }}
                >
                  {word}
                </motion.span>
              </span>
            )
          })}
        </span>
      ))}
    </h1>
  )
}

export default HeroHeadline
