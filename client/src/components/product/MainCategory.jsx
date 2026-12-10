import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { getAllCategoriesThunk } from '../../features/category/redux/category.thunk.js'
import Container from '../ui/Container.jsx'
import Button from '../ui/Button.jsx'

const MainCategory = () => {
  const dispatch = useDispatch()
  const store = useStore()
  const { categories, loading, error } = useSelector(state => state.category)

  useEffect(() => {
    const categoryState = store.getState().category
    if (!categoryState.loading && categoryState.categories.length === 0) {
      dispatch(getAllCategoriesThunk())
    }
  }, [dispatch, store])

  if (loading) return null

  if (error) {
    return (
      <Container as='section' aria-label="Women's and men's collections" className='home-section'>
        <p role='alert'>
          {typeof error === 'string'
            ? error
            : error.message || 'Unable to load categories.'}
        </p>
      </Container>
    )
  }

  const mainCategories = categories.filter(
    category =>
      !category.parent && /women|woman|men/i.test(category.name || '')
  )

  if (!mainCategories.length) return null

  return (
    <Container
      as='section'
      id='collections'
      aria-label="Women's and men's collections"
      className='home-section grid grid-cols-2 gap-[clamp(14px,1.6vw,24px)] max-[960px]:grid-cols-1'
    >
      {mainCategories.slice(0, 2).map(category => {
        const name = category.name
        const isWomen = /women|woman/i.test(name)
        const image =
          category.mainImage ||
          category.bannerImage ||
          category.images?.[0]?.url
        const subcategories = categories
          .filter(child => {
            const parentId =
              typeof child.parent === 'object'
                ? child.parent?._id || child.parent?.id
                : child.parent

            return String(parentId) === String(category._id || category.id)
          })
          .slice(0, 4)
        let categoryTags
        if (subcategories.length > 0) {
          categoryTags = subcategories.map(child => child.name)
        } else if (isWomen) {
          categoryTags = ['Coats', 'Knitwear', 'Dresses', 'Bags']
        } else {
          categoryTags = ['Tailoring', 'Outerwear', 'Shirts', 'Footwear']
        }

        return (
          <article
            key={category._id || category.id}
            className='group relative isolate flex aspect-[5/4] max-h-[600px] flex-col justify-end overflow-hidden bg-stone text-white max-[960px]:aspect-[4/3] max-[960px]:max-h-[540px] max-[600px]:aspect-auto max-[600px]:min-h-[460px] max-[600px]:max-h-none'
          >
            {image && (
              <img
                src={image}
                alt={category.images?.[0]?.altText || name}
                loading='lazy'
                className='absolute inset-0 -z-10 h-full w-full object-cover object-top transition-transform duration-[1600ms] ease-[cubic-bezier(.22,.61,.36,1)] group-hover:scale-[1.04]'
              />
            )}
            <div className='absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(23,22,20,0)_40%,rgba(23,22,20,.72)_100%)]' />

            <div className='w-full p-[clamp(24px,2.6vw,40px)]'>
              <p className='mb-[22px] flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80'>
                <span aria-hidden='true' className='h-px w-11 bg-current' />
                {name} · Winter 26
              </p>
              <h2 className='mb-6 max-w-[11ch] font-display text-[clamp(36px,4.4vw,72px)] font-semibold leading-[.98] tracking-[-.045em]'>
                {isWomen ? 'The long-coat season.' : 'Soft tailoring, sharp lines.'}
              </h2>
              <ul className='mb-[22px] flex flex-wrap gap-[6px]'>
                {categoryTags.map(tag => (
                  <li key={tag}>
                    <Link
                      to={`/collection?category=${encodeURIComponent(tag)}`}
                      className='inline-block border border-white/55 px-[13px] py-[6px] font-body text-[12.5px] font-medium transition-colors hover:border-white hover:bg-white hover:text-ink'
                    >
                      {tag}
                    </Link>
                  </li>
                ))}
              </ul>
              <Button
                link={`/collection?category=${encodeURIComponent(name)}`}
                label={isWomen ? 'Shop women' : 'Shop men'}
                type='light'
                height='h-14 max-[600px]:h-12'
                width='w-fit'
              />
            </div>
          </article>
        )
      })}
    </Container>
  )
}

export default MainCategory
