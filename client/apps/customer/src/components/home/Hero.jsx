import Button from "../common/Button.jsx";
import Container from "../common/Container.jsx";
import { siteImages } from '@shared/assets/cloudImages.js'
import { resizedImage } from '@shared/utils/image.js'

const desktopHeroImage = resizedImage(siteImages['orla-campaign-desktop-wide-faces'], 1920)
const tabletHeroImage = resizedImage(siteImages['orla-campaign-tablet'], 1200)
const mobileHeroImage = resizedImage(siteImages['orla-campaign-mobile-4k'], 900)

const Hero = () => (
  <section
    id="hero"
    aria-labelledby="hero-title"
    className="relative isolate overflow-hidden bg-ink text-white"
    style={{ height: "max(620px, min(calc(100svh - 123px), 42.64vw, 819px))" }}
  >
    <style>{`@media (max-width: 600px) { #hero picture img { object-fit: cover; object-position: center; } }`}</style>
    <picture className="absolute inset-0 block">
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
    </picture>

    <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(23,22,20,.58)_0%,rgba(23,22,20,.32)_38%,transparent_74%),linear-gradient(0deg,rgba(23,22,20,.36)_0%,transparent_48%)] max-[860px]:bg-[linear-gradient(0deg,rgba(23,22,20,.72)_0%,rgba(23,22,20,.24)_55%,transparent_100%)]" />

    <Container className="relative flex h-full w-full !max-w-[1921px] flex-col justify-between gap-12 py-[clamp(32px,5vh,64px)] pb-[clamp(48px,9vh,96px)] max-[600px]:gap-10 max-[600px]:py-8 max-[600px]:pb-10">
      <div className="flex items-center justify-between">
        <p className="inline-flex items-center gap-2.5 border border-white/35 bg-ink/25 px-3 py-2 text-[11px] font-medium tracking-[.08em] text-white/90 backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-clay" />
          Winter 2026 · Women &amp; men
        </p>
        {/* <p className="hidden text-[12px] text-white/75 min-[900px]:block">
          Independent labels, one checkout
        </p> */}
      </div>

      <div className="max-w-[min(100%,680px)]">
        <p className="mb-6 text-[10px] font-semibold uppercase tracking-[.22em] text-[#e2a27e]">
          Independent labels · Women &amp; men
        </p>

        <h1
          id="hero-title"
          className="font-display text-[clamp(48px,5.8vw,96px)] font-medium uppercase leading-[.86] tracking-[-.07em] max-[600px]:text-[clamp(50px,13vw,76px)]"
        >
         ELEVATE YOUR
          <br />
          <em className="font-editorial text-[1.14em] font-normal normal-case italic tracking-[-.04em] text-[#d49370]">
          EVERYDAY.
          </em>
        </h1>

        <p className="mt-8 max-w-[44ch] text-[clamp(14px,1.15vw,17px)] leading-[1.7] text-white/85 max-[600px]:max-w-[35ch]">
          Explore a world of independent fashion labels, handpicked collections,
          and individual styles for women and men.{" "}
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 max-[460px]:w-full max-[460px]:flex-col max-[460px]:items-stretch">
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
        </div>
      </div>
    </Container>
  </section>
);

export default Hero;
