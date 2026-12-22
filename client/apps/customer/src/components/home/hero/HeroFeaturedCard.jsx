import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { formatPrice } from '@shared/utils/formatPrice.js'
import useCurrency from '@shared/utils/useCurrency.js'
import { resizedImage } from '@shared/utils/image.js'

// Small live card with the newest product. Renders nothing until real data arrives.
const HeroFeaturedCard = ({ product, className = '' }) => {
  const reduce = useReducedMotion()
  useCurrency()
  if (!product) return null

  const title = product.title || product.name || 'New arrival'
  const brand = product.sellerName || product.seller?.storeName || product.seller?.name
  const image = product.images?.[0]?.url || product.image
  const price = Number.isFinite(Number(product.price)) ? Number(product.price) : product.pricePaise != null ? Number(product.pricePaise) / 100 : null

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 1.2, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      <Link to={`/products/${product.slug || product._id || product.id}`} className='focus-ring group flex items-center gap-3 rounded-ui-lg border border-snow/20 bg-night/55 text-snow p-2.5 pr-4 shadow-3 backdrop-blur-md transition-ui hover:-translate-y-0.5 hover:shadow-4'>
        <span className='relative block size-16 shrink-0 overflow-hidden bg-night sm:size-[72px]'>
          {image && <img src={resizedImage(image, 200)} alt='' width={72} height={72} loading='lazy' className='size-full object-cover transition-transform duration-500 group-hover:scale-110' />}
        </span>
        <span className='min-w-0'>
          <span className='flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-300'>
            <span className='relative flex size-1.5'><span className='absolute inline-flex size-full animate-ping rounded-full bg-brand-300 opacity-60 motion-reduce:hidden' /><span className='relative inline-flex size-1.5 rounded-full bg-brand-300' /></span>
            Just in
          </span>
          <span className='mt-0.5 block max-w-[170px] truncate text-sm font-semibold text-snow'>{title}</span>
          <span className='flex items-center gap-2 text-xs text-snow/70'>
            {brand && <span className='max-w-[90px] truncate'>{brand}</span>}
            {price != null && <b className='font-semibold text-snow [font-variant-numeric:tabular-nums]'>{formatPrice(price)}</b>}
          </span>
        </span>
        <ArrowUpRight aria-hidden='true' className='ml-1 size-4 shrink-0 text-snow/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5' />
      </Link>
    </motion.div>
  )
}

export default HeroFeaturedCard
