import Button from "../ui/Button.jsx"
import Container from "../ui/Container.jsx"

const steps = [
  {
    title: "Apply",
    description: "Share your label, your materials and how you make.",
  },
  {
    title: "Curate",
    description: "Our buying team helps you shape a focused edit.",
  },
  {
    title: "Sell",
    description: "Go live to shoppers worldwide and get paid weekly.",
  },
]

const SellerShowcaseImages = () => (
  <div className="relative pb-[18%]">
    <img
      src="/images/editorial/boutique-interior.webp"
      alt="Independent fashion boutique with garments on display"
      loading="lazy"
      className="block aspect-[4/5] w-[82%] object-cover object-[center_40%]"
    />
    <img
      src="/images/editorial/tailoring-flatlay.webp"
      alt="Tailored jacket and shirt arranged together"
      loading="lazy"
      className="absolute bottom-0 right-0 aspect-square w-[46%] border-[14px] border-[var(--ivory)] object-cover object-[center_45%]"
    />
  </div>
)

const SellerShowcaseDetails = () => (
  <div>
    <p className="mb-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
      <span className="h-px w-8 bg-[var(--ink-soft)]" />
      For independent labels
    </p>
    <h2
      id="seller-showcase-title"
      className="mb-6 font-display text-[clamp(36px,4.2vw,64px)] font-semibold leading-[1.05] tracking-[-0.04em]"
    >
      Your studio,{" "}
      <em className="font-editorial font-normal text-[var(--clay)]">
        our storefront.
      </em>
    </h2>
    <p className="mb-8 max-w-[520px] text-[16px] leading-relaxed text-[var(--ink-soft)] sm:text-[17px]">
      ORLA is a marketplace for small fashion labels with something to say. You
      keep your name, your prices and your customers — we handle the storefront,
      payments and delivery.
    </p>

    <ol className="mb-9 border-t border-[var(--line)]">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className="grid grid-cols-[36px_1fr] items-baseline gap-x-3 border-b border-[var(--line)] py-4 md:grid-cols-[48px_120px_1fr]"
        >
          <span className="text-[13px] font-semibold text-[var(--clay)]">
            {String(index + 1).padStart(2, "0")}
          </span>
          <strong className="text-[17px] font-semibold tracking-[-0.02em]">
            {step.title}
          </strong>
          <span className="col-start-2 text-[14px] leading-relaxed text-[var(--ink-soft)] md:col-start-3 md:text-[15px]">
            {step.description}
          </span>
        </li>
      ))}
    </ol>

    <Button link="/become-a-seller" label="Apply to sell" type="black" />
  </div>
)

const SellerShowcase = () => (
  <section
    id="sell"
    aria-labelledby="seller-showcase-title"
    className="home-section bg-[var(--ivory)] text-[var(--ink)]"
  >
    <Container>
      <div className="grid items-center gap-10 lg:grid-cols-[6fr_5fr] lg:gap-[clamp(32px,7vw,120px)]">
        <SellerShowcaseImages />
        <SellerShowcaseDetails />
      </div>
    </Container>
  </section>
)

export default SellerShowcase
