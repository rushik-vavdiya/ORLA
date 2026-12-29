const DEFAULT_ITEMS = ['Independent labels', 'Womenswear', 'Menswear', 'Curated collections', 'One checkout']

const Star = () => (
  <span
    aria-hidden="true"
    className="ml-[clamp(28px,3vw,48px)] size-[clamp(14px,1.6vw,22px)] flex-none bg-clay [clip-path:polygon(50%_0,62%_38%,100%_50%,62%_62%,50%_100%,38%_62%,0_50%,38%_38%)]"
  />
)

const Group = ({ items }) => (
  <ul className="flex shrink-0 items-center">
    {items.map((word, i) => (
      <li
        key={word + i}
        className={`inline-flex items-center whitespace-nowrap pl-[clamp(28px,3vw,48px)] text-[clamp(32px,4.6vw,64px)] font-semibold leading-none tracking-[-0.04em] ${
          i % 2 === 1 ? 'text-transparent [-webkit-text-stroke:1.2px_var(--ink)]' : 'text-ink'
        }`}
      >
        {word}
        <Star />
      </li>
    ))}
  </ul>
)

const Marquee = ({ items = DEFAULT_ITEMS, speed = 40, label = 'Our promises' }) => (
  <section aria-label={label} className="group overflow-hidden border-y border-ink bg-ivory font-sans">
    {/* screen readers get the list once; the moving copy is hidden from them */}
    <p className="sr-only">{items.join(', ')}</p>

    <div
      aria-hidden="true"
      className="overflow-hidden py-[clamp(18px,2.4vw,32px)] [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
    >
      <div
        style={{ animationDuration: `${speed}s` }}
        className="flex w-max animate-marquee will-change-transform [transform:translateZ(0)] group-hover:[animation-play-state:paused] motion-reduce:animate-none"
      >
        {/* two identical copies: the track moves by 50% and loops seamlessly */}
        <Group items={items} />
        <Group items={items} />
      </div>
    </div>
  </section>
)

export default Marquee
