import {
  childrenOf,
  finalCategoryIds,
  pathTo,
  selectedPath
} from '../utils/categoryPath.js'

// Choose a department, then a category, then a type: each pick opens the next
const CategoryPicker = ({ categories, value, onChange }) => {
  const path = selectedPath(categories, value)
  const levels = [childrenOf(categories, '')]

  path.forEach(category => {
    const children = childrenOf(categories, category._id)
    if (children.length > 0) levels.push(children)
  })

  const choose = category =>
    onChange(pathTo(categories, category).map(item => item._id))

  const complete = finalCategoryIds(categories, value) !== null
  const labels = ['Department', 'Category', 'Type']

  return (
    <div className='grid gap-4'>
      {levels.map((options, level) => (
        <fieldset key={level === 0 ? 'top' : path[level - 1]._id}>
          <legend className='mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'>
            {level + 1}. {labels[level] || 'Type'}
          </legend>
          <div className='flex flex-wrap gap-2'>
            {options.map(category => {
              const active = path[level]?._id === category._id
              const hasMore = childrenOf(categories, category._id).length > 0
              return (
                <button
                  key={category._id}
                  type='button'
                  aria-pressed={active}
                  onClick={() => choose(category)}
                  className={`min-h-10 border px-4 text-sm transition-colors ${
                    active
                      ? 'border-ink bg-ink text-ivory'
                      : 'border-line bg-white hover:border-ink'
                  }`}
                >
                  {category.name}
                  {hasMore && <span aria-hidden='true' className='ml-2 opacity-60'>›</span>}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}

      <p role='status' className={`text-sm ${complete ? 'text-ok' : 'text-ink-soft'}`}>
        {path.length === 0
          ? 'Start by choosing a department.'
          : `${path.map(category => category.name).join(' › ')}${complete ? '' : ' — choose the next level'}`}
      </p>
    </div>
  )
}

export default CategoryPicker
