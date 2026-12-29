import Button from "../common/Button.jsx";
import Container from "../common/Container.jsx";
import { siteImages } from '@shared/assets/cloudImages.js'
import { motion, useReducedMotion } from 'framer-motion'

// Same campaign photo, sized for the screen. q_auto keeps the look while loading faster.
const sharp = (url, width) => url.replace(/\/image\/upload\//, `/image/upload/f_auto,q_auto,c_limit,w_${width}/`)
const EASE = [0.22, 1, 0.36, 1]

const desktopHeroImage = sharp(siteImages['orla-campaign-desktop-wide-faces'], 1920)
const tabletHeroImage = sharp(siteImages['orla-campaign-tablet'], 1400)
const mobileHeroImage = sharp(siteImages['orla-campaign-mobile-4k'], 1024)

// Fades and lifts into place; `delay` staggers the pieces.
const Rise = ({ delay = 0, className, children }) => {
  const reduce = useReducedMotion()
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay, ease: EASE }}>
      {children}
    </motion.div>
  )
}

// One headline line that slides up from behind a mask
const Line = ({ delay, children }) => {
  const reduce = useReducedMotion()
  return (
    <span className="block overflow-hidden pb-[0.1em] -mb-[0.1em]">
      <motion.span className="block" initial={reduce ? false : { y: '110%' }} animate={{ y: 0 }} transition={{ duration: 1, delay, ease: EASE }}>
        {children}
      </motion.span>
    </span>
  )
}

const Hero = () => {
  const reduce = useReducedMotion()
  return (
  <section
    id="hero"
    aria-labelledby="hero-title"
    className="relative isolate overflow-hidden bg-ink text-white"
    style={{ height: "max(620px, min(calc(100svh - 123px), 42.64vw, 819px))" }}
  >
    <style>{`@media (max-width: 600px) { #hero picture img { object-fit: cover; object-position: center; } }`}</style>
    <motion.picture className="absolute inset-0 block will-change-transform" initial={reduce ? false : { scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 2.4, ease: EASE }}>
      <source media="(max-width: 600px)" srcSet={mobileHeroImage} />
      <source
        media="(min-width: 601px) and (max-width: 860px)"
        srcSet={tabletHeroImage}
      />
      <img
        src={desktopHeroImage}
        alt="Four fashion models wearing winter tailoring in a warm stone courtyard"
        fetchPriority="high"
        decoding="async"
        className="mx-auto my-auto h-full w-full max-h-[819px] max-w-[1921px] object-cover object-center max-[860px]:max-h-none max-[860px]:max-w-none"
      />
    </motion.picture>


    <Container className="relative flex h-full w-full flex-col justify-between gap-12 py-[clamp(32px,5vh,64px)] pb-[clamp(48px,9vh,96px)] max-[600px]:gap-10 max-[600px]:py-8 max-[600px]:pb-10">
      <Rise delay={0.1} className="flex items-center justify-between">
        <p className="inline-flex items-center gap-2.5 border border-white/35 bg-ink/25 px-3 py-2 text-[11px] font-medium tracking-[.08em] text-white/90 backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-clay" />
          Winter 2026 · Women &amp; men
        </p>
      </Rise>

      <div className="relative max-w-[min(100%,680px)] [text-shadow:0_2px_22px_rgba(0,0,0,.7),0_1px_4px_rgba(0,0,0,.6)]">
        {/* Soft local shadow behind the copy only, so the photo stays clear everywhere else */}
        <div aria-hidden="true" className="pointer-events-none absolute -inset-x-[12%] -inset-y-[18%] -z-10 bg-[radial-gradient(ellipse_at_30%_50%,rgba(0,0,0,.65)_0%,rgba(0,0,0,.42)_45%,transparent_75%)] blur-2xl" />
        <Rise delay={0.25}>
          <p className="mb-6 text-[10px] font-semibold uppercase tracking-[.22em] text-[var(--clay-light)]">
            Independent labels · Women &amp; men
          </p>
        </Rise>

        <h1
          id="hero-title"
          className="font-display text-[clamp(48px,5.8vw,96px)] font-medium uppercase leading-[.86] tracking-[-.07em] max-[600px]:text-[clamp(50px,13vw,76px)]"
        >
          <Line delay={0.4}>ELEVATE YOUR</Line>
          <Line delay={0.55}>
            <em className="font-editorial text-[1.14em] font-normal normal-case italic tracking-[-.04em] text-[var(--clay-light)]">
              EVERYDAY.
            </em>
          </Line>
        </h1>

        <Rise delay={0.9}>
        <p className="mt-8 max-w-[44ch] text-[clamp(14px,1.15vw,17px)] leading-[1.7] text-white/85 max-[600px]:max-w-[35ch]">
          Explore a world of independent fashion labels, handpicked collections,
          and individual styles for women and men.{" "}
        </p>
        </Rise>

        <Rise delay={1.05} className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 max-[460px]:w-full max-[460px]:flex-col max-[460px]:items-stretch">
          <Button
            link="#new"
            label="Discover the collection"
            type="light"
            height="h-14"
            width="w-fit max-[460px]:w-full"
          />
          <a
            href="#categories"
            className="group inline-flex min-h-12 items-center gap-3 border-b border-white/60 pb-1 text-[11px] font-semibold uppercase tracking-[.16em] text-white transition-colors duration-300 hover:border-clay hover:text-clay"
          >
            Explore the edits
            <span className="transition-transform duration-300 ease-orla group-hover:translate-x-1.5">
              →
            </span>
          </a>
        </Rise>
      </div>
    </Container>
  </section>
  )
}

export default Hero;
