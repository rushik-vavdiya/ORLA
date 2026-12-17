import { isLightColor } from '@shared/utils/colorSwatch.js'
import { swatchFill } from '../utils/swatch.js'

// A round color dot for a color name. Pale colors get a border so they show on white.
const ColorSwatch = ({ name, className = 'size-4' }) => {
  const fill = swatchFill(name)

  if (!fill) {
    return (
      <span
        aria-hidden='true'
        className={`inline-block shrink-0 rounded-full border border-dashed border-ink-soft/60 ${className}`}
      />
    )
  }

  return (
    <span
      aria-hidden='true'
      style={{ background: fill }}
      className={`inline-block shrink-0 rounded-full ${
        isLightColor(fill) ? 'border border-line' : 'border border-black/10'
      } ${className}`}
    />
  )
}

export default ColorSwatch
