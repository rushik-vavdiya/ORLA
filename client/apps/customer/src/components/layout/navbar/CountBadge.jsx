// Small round counter on top of an icon button (cart, wishlist)
const CountBadge = ({ count }) => (
  <span aria-hidden='true' className={`absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-fg-on-brand transition-transform duration-300 ${count ? 'scale-100' : 'scale-0'}`}>
    {count > 99 ? '99+' : count}
  </span>
)

export default CountBadge
