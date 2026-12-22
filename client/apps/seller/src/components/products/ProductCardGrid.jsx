import { Link } from 'react-router-dom'
import { FiBox, FiEdit2, FiLayers } from 'react-icons/fi'
import { resizedImage } from '@shared/utils/image.js'
import { formatPaise } from '@shared/utils/formatPrice.js'
import StatusPill from '@shared/components/panel/StatusPill.jsx'

const STATUS = {
  draft: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn', label: 'Draft' },
  active: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Active' },
  archived: { pill: 'bg-stone text-ink-soft', dot: 'bg-ink-soft', label: 'Archived' }
}

const linkClass = 'inline-flex flex-1 items-center justify-center gap-1.5 rounded-ui-md border border-line py-2 text-xs font-semibold transition-colors hover:border-ink'

// Product tiles for the seller's "grid" view. Same data and links as the table rows.
const ProductCardGrid = ({ products, loading }) => (
  <ul className={`grid grid-cols-1 gap-4 p-4 transition-opacity sm:grid-cols-2 sm:p-6 lg:grid-cols-3 xl:grid-cols-4 ${loading ? 'opacity-50' : ''}`}>
    {products.map(product => {
      const status = STATUS[product.status] || STATUS.archived
      const image = product.images?.[0]
      const out = product.stockQuantity === 0
      return (
        <li key={product._id} className='flex flex-col overflow-hidden rounded-ui-lg border border-line bg-white'>
          <div className='relative aspect-[4/5] bg-stone'>
            {image ? <img src={resizedImage(image.url, 480)} alt='' loading='lazy' className='size-full object-cover' /> : <span aria-hidden='true' className='grid size-full place-items-center text-ink-soft'><FiBox className='size-6' /></span>}
            <StatusPill pill={status.pill} dot={status.dot} className='absolute left-3 top-3 bg-white'>{status.label}</StatusPill>
          </div>
          <div className='flex flex-1 flex-col gap-3 p-4'>
            <div className='min-w-0'>
              <p className='truncate font-medium'>{product.title}</p>
              <p className='mt-0.5 flex items-baseline gap-2 text-sm'>
                <span className='font-semibold'>{product.pricePaise == null ? '—' : formatPaise(product.pricePaise)}</span>
                {product.compareAtPricePaise > product.pricePaise && <span className='text-xs text-ink-soft line-through'>{formatPaise(product.compareAtPricePaise)}</span>}
              </p>
              <p className={`mt-1 text-xs ${out ? 'font-medium text-bad' : 'text-ink-soft'}`}>
                {out ? 'Out of stock' : `${product.stockQuantity ?? 0} in stock`}
                {product.variants?.length > 0 && ` · ${product.variants.length} variant${product.variants.length === 1 ? '' : 's'}`}
              </p>
            </div>
            {product.status !== 'archived' && (
              <div className='mt-auto flex gap-2'>
                <Link to={`/seller/products/${product._id}/variants`} className={linkClass}><FiLayers aria-hidden='true' className='size-3.5' />Variants</Link>
                <Link to={`/seller/products/${product._id}/edit`} className={linkClass}><FiEdit2 aria-hidden='true' className='size-3.5' />Edit</Link>
              </div>
            )}
          </div>
        </li>
      )
    })}
  </ul>
)

export default ProductCardGrid
