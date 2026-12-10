import Container from "../ui/Container.jsx"

const benefits = [
  {
    title: "Reviewed labels",
    description:
      "Every store is checked by our team for quality, materials and service before it opens.",
    icon: (
      <>
        <path d="M24 6 8 12v11c0 10 7 17 16 19 9-2 16-9 16-19V12L24 6Z" />
        <path d="m17 24 5 5 9-10" />
      </>
    ),
  },
  {
    title: "Buyer protection",
    description:
      "One secure checkout for every store. If an order goes wrong, we make it right.",
    icon: (
      <>
        <rect x="8" y="14" width="32" height="22" />
        <path d="M8 20h32M14 30h8" />
      </>
    ),
  },
  {
    title: "60-day returns",
    description: "Return anything from any store, free, with one label.",
    icon: (
      <path d="M10 24a14 14 0 0 1 24-9.8L38 18M38 8v10H28M38 24a14 14 0 0 1-24 9.8L10 30M10 40V30h10" />
    ),
  },
  {
    title: "Combined shipping",
    description:
      "Order from several stores, pay one delivery fee — free over $150.",
    icon: (
      <>
        <path d="M4 14h26v18H4zM30 20h8l6 6v6H30z" />
        <circle cx="13" cy="35" r="3.5" />
        <circle cx="36" cy="35" r="3.5" />
      </>
    ),
  },
]

const WhyShopSection = () => (
  <section
    aria-labelledby="why-shop-title"
    className="home-section border-y border-[var(--line)] bg-[var(--ivory)] text-[var(--ink)]"
  >
    <Container>
      <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <header className="max-w-[520px]">
          <p className="mb-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
            <span className="h-px w-8 bg-[var(--clay)]" />
            The ORLA difference
          </p>
          <h2
            id="why-shop-title"
            className="font-display text-[clamp(38px,4.6vw,64px)] font-semibold leading-[1.02] tracking-[-0.045em]"
          >
            Shop independent,
            <br />
            <em className="font-editorial font-normal text-[var(--clay)]">
              without the risk.
            </em>
          </h2>
          <p className="mt-5 max-w-[340px] text-[15px] leading-relaxed text-[var(--ink-soft)] sm:text-[16px]">
            Discover considered labels with dependable service from checkout to
            delivery.
          </p>
        </header>

        <ul className="grid sm:grid-cols-2 sm:gap-x-6">
          {benefits.map((benefit, index) => (
            <li
              key={benefit.title}
              className={`grid min-h-[148px] grid-cols-[36px_minmax(0,1fr)] items-start gap-4 border-t border-[var(--line)] py-6 sm:min-h-[168px] ${
                index % 2 === 1
                  ? "sm:border-l sm:border-l-[var(--line)] sm:pl-6"
                  : ""
              }`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 48 48"
                className="mt-0.5 size-8 text-[var(--clay)]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {benefit.icon}
              </svg>
              <div>
                <h3 className="text-[18px] font-semibold leading-tight tracking-[-0.025em] sm:text-[19px]">
                  {benefit.title}
                </h3>
                <p className="mt-2 max-w-[360px] text-[14px] leading-relaxed text-[var(--ink-soft)] sm:text-[15px]">
                  {benefit.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Container>
  </section>
)

export default WhyShopSection
