import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { resizedImage } from '@shared/utils/image.js'
import { categoryLink } from '@shared/utils/categoryLink.js'

// Dropdown panel under the navbar for one top-level category: its sub-categories
// as a list, and the category photo as a feature tile.
const MegaMenu = ({ category, onNavigate }) => {
  const image = category.mainImage || category.bannerImage
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.2 }}
      className='absolute inset-x-0 top-full z-50 border-t border-border bg-surface shadow-elev-2'
    >
      <div className='container-ui grid grid-cols-[1fr_320px] gap-10 py-8'>
        <div>
          <p className='mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-fg-subtle'>{category.name}</p>
          <ul className='grid grid-cols-2 gap-x-8 gap-y-1 lg:grid-cols-3'>
            <li><Link to={categoryLink(category)} onClick={onNavigate} className='focus-ring block rounded-ui-sm py-2 text-sm font-semibold text-fg transition-ui hover:text-primary'>Shop all {category.name}</Link></li>
            {category.children.map(child => (
              <li key={child._id}><Link to={categoryLink(child)} onClick={onNavigate} className='focus-ring block rounded-ui-sm py-2 text-sm text-fg-muted transition-ui hover:text-primary'>{child.name}</Link></li>
            ))}
          </ul>
        </div>
        <Link to={categoryLink(category)} onClick={onNavigate} className='group relative block aspect-[4/3] overflow-hidden bg-surface-sunken'>
          {image && <img src={resizedImage(image, 640)} alt='' loading='lazy' className='size-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-105' />}
          <span className='absolute inset-0 bg-gradient-to-t from-night/60 to-transparent' />
          <span className='absolute bottom-4 left-4 font-heading text-lg font-semibold text-snow'>{category.name}</span>
        </Link>
      </div>
    </motion.div>
  )
}

export default MegaMenu
