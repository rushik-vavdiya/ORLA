import Button from "../common/Button.jsx"
import Container from "../common/Container.jsx"
import boutiqueInteriorImage from '@shared/assets/images/boutique-interior.webp'
import tailoringFlatlayImage from '@shared/assets/images/tailoring-flatlay.webp'

const steps = [
  {
    title: "Apply",
    description: "Tell us about your label, your store and where you are based.",
  },
  {
    title: "Review",
    description: "Our team reviews every application before a store opens.",
  },
  {
    title: "Sell",
    description: "Add your products and manage orders from your seller dashboard.",
  },
]

const SellerShowcaseIntro = () => (
  <header className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-16">
    <div>
      <p className="mb-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
        <span className="h-px w-8 bg-[var(--clay)]" />
        For independent labels
      </p>
      <h2
        id="seller-showcase-title"
        className="font-display text-[clamp(40px,5.4vw,84px)] font-semibold leading-[1] tracking-[-0.045em]"
      >
        Your studio,
        <br />
        <em className="font-editorial font-normal text-[var(--clay)]">
          our storefront.
        </em>
      </h2>
    </div>

    <div className="lg:pb-2">
      <p className="mb-7 max-w-[52ch] text-[16px] leading-relaxed text-[var(--ink-soft)] sm:text-[17px]">
        ORLA is a marketplace for independent fashion labels. You keep your
        store name and set your own prices — we provide the storefront, the
        shopping bag and a shared checkout.
      </p>
      <Button link="/become-a-seller" label="Apply to sell" type="black" />
    </div>
  </header>
)

const SellerShowcaseImages = () => (
  <div className="mt-10 grid gap-3 sm:grid-cols-[7fr_5fr] sm:gap-4 lg:mt-14">
    <img
      src={boutiqueInteriorImage}
      alt="Independent fashion boutique with garments on display"
      loading="lazy"
      className="h-[260px] w-full object-cover object-[center_55%] sm:h-[clamp(280px,29vw,440px)]"
    />
    <img
      src={tailoringFlatlayImage}
      alt="Tailored jacket and shirt arranged together"
      loading="lazy"
      className="h-[220px] w-full object-cover object-center sm:h-[clamp(280px,29vw,440px)]"
    />
  </div>
)

const SellerShowcaseSteps = () => (
  <ol className="mt-3 grid border border-[var(--line)] bg-white/50 sm:mt-4 md:grid-cols-3">
    {steps.map((step, index) => (
      <li
        key={step.title}
        className="group flex gap-5 border-t border-[var(--line)] p-6 first:border-t-0 md:flex-col md:gap-4 md:border-l md:border-t-0 md:p-8 md:first:border-l-0"
      >
        <span className="font-editorial text-[40px] italic leading-none text-[var(--clay)] md:text-[52px]">
          {String(index + 1).padStart(2, "0")}
        </span>
        <div>
          <h3 className="text-[19px] font-semibold tracking-[-0.02em]">
            {step.title}
          </h3>
          <p className="mt-2 max-w-[36ch] text-[14px] leading-relaxed text-[var(--ink-soft)] md:text-[15px]">
            {step.description}
          </p>
        </div>
      </li>
    ))}
  </ol>
)

const SellerShowcase = () => (
  <section
    id="sell"
    aria-labelledby="seller-showcase-title"
    className="home-section bg-[var(--ivory)] text-[var(--ink)]"
  >
    <Container>
      <SellerShowcaseIntro />
      <SellerShowcaseImages />
      <SellerShowcaseSteps />
    </Container>
  </section>
)

export default SellerShowcase
