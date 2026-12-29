import { resizedImage } from '@shared/utils/image.js'
import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiEdit2, FiPlus, FiTag, FiTrash2 } from 'react-icons/fi'
import {
  getAllCategoriesThunk,
  deleteCategoryThunk
} from '@shared/redux/thunks/category.thunk.js'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import CategoryFormModal from '../components/CategoryFormModal.jsx'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import TableMessage from '@shared/components/panel/TableMessage.jsx'
import TableSkeleton from '@shared/components/panel/TableSkeleton.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import usePagedRows from '@shared/components/panel/usePagedRows.js'
import filterRows from '@shared/utils/filterRows.js'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'

const GetAllCategories = () => {
  const dispatch = useDispatch()
  const { categories, loading, error } = useSelector(state => state.category)

  // null = form closed, 'new' = create form, a category = edit form
  const [formTarget, setFormTarget] = useState(null)

  const [deleteError, setDeleteError] = useState('')
  const [confirm, confirmDialog] = useConfirm()

  useEffect(() => {
    dispatch(getAllCategoriesThunk())
  }, [dispatch])

  const [search, setSearch] = useState('')
  const matches = filterRows(categories, search, category => [category.name, category.path, category.slug])
  const { pageRows, pagination, setPage } = usePagedRows(matches)

  const handleSearch = useCallback(value => {
    setSearch(value)
    setPage(1)
  }, [setPage])

  // A category stores only its parent's id, so find the parent's name in the list
  const getParentName = parentId =>
    categories.find(category => category._id === parentId)?.name

  // Reload so the list stays sorted by name after a save
  const handleSaved = () => dispatch(getAllCategoriesThunk(true))

  const handleDelete = async category => {
    const confirmed = await confirm({
      title: `Delete ${category.name}?`,
      message: 'The category is deactivated and no longer shown in the store or in this list. Its child categories move up to its parent.',
      confirmLabel: 'Delete'
    })
    if (!confirmed) return

    setDeleteError('')
    const result = await dispatch(deleteCategoryThunk(category._id))
    if (result.error) setDeleteError(result.payload)
    else handleSaved() // the children have a new parent and path now
  }

  return (
    <TablePanel
      icon={FiTag}
      title='Categories'
      description='How products are organised in the store'
      count={categories.length}
      countLabel='Total categories'
      actions={
        <button
          type='button'
          onClick={() => setFormTarget('new')}
          className='flex h-[52px] items-center gap-2 bg-ink px-5 text-sm font-medium text-ivory transition-colors hover:bg-clay'
        >
          <FiPlus aria-hidden='true' className='size-4' />
          Add category
        </button>
      }
    >
      {error && (
        <PanelError>{typeof error === 'string' ? error : error.message || 'Could not load categories'}</PanelError>
      )}

      {deleteError && <PanelError>{deleteError}</PanelError>}

      <SearchBox onSearch={handleSearch} placeholder='Search categories by name or path' />

      <div className='table-wrap overflow-x-auto'>
        <table className='stack-table w-full min-w-[560px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Category</th>
              <th className={thClass}>Path</th>
              <th className={thClass}>Parent</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className={`divide-y divide-line transition-opacity duration-300 ${loading && categories.length > 0 ? 'opacity-50' : ''}`}>
            {pageRows.map(category => {
              const isActive = category.status === 'active'
              const parentName = getParentName(category.parent)

              return (
                <tr key={category._id} className='transition-colors hover:bg-ivory/60'>
                  <td data-label='Category' className='px-4 py-4 sm:px-6'>
                    <div className='flex items-center gap-3.5'>
                      {category.mainImage ? (
                        <img
                          src={resizedImage(category.mainImage, 120)}
                          alt=''
                          loading='lazy'
                          className='size-11 shrink-0 bg-stone object-cover'
                        />
                      ) : (
                        <span
                          aria-hidden='true'
                          className='grid size-11 shrink-0 place-items-center bg-stone text-ink-soft'
                        >
                          <FiTag className='size-4' />
                        </span>
                      )}
                      <div className='min-w-0'>
                        <p className='truncate font-medium'>{category.name}</p>
                        {category.description && (
                          <p className='max-w-[280px] truncate text-[13px] text-ink-soft'>
                            {category.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td data-label='Path' className='px-4 py-4 text-ink-soft sm:px-6'>{category.path || category.slug}</td>

                  <td data-label='Parent' data-end className='px-4 py-4 sm:px-6'>
                    {parentName ? (
                      <span className='bg-ivory px-2.5 py-1 text-xs font-medium'>{parentName}</span>
                    ) : (
                      <span className='text-ink-soft'>Top level</span>
                    )}
                  </td>

                  <td data-label='Status' className='px-4 py-4 sm:px-6'>
                    <StatusPill pill={isActive ? 'bg-ok/10 text-ok' : 'bg-stone text-ink-soft'} dot={isActive ? 'bg-ok' : 'bg-ink-soft'}>
                      {isActive ? 'Active' : 'Inactive'}
                    </StatusPill>
                  </td>

                  <td data-label='' className='px-4 py-4 text-right sm:px-6'>
                    <button
                      type='button'
                      onClick={() => setFormTarget(category)}
                      className='inline-flex items-center gap-2 border border-line px-4 py-2 text-xs font-semibold tracking-wide transition-colors hover:border-ink'
                    >
                      <FiEdit2 aria-hidden='true' className='size-3.5' />
                      Edit
                    </button>
                    <button
                      type='button'
                      onClick={() => handleDelete(category)}
                      className='ml-2 inline-flex items-center gap-2 border border-line px-4 py-2 text-xs font-semibold tracking-wide text-bad transition-colors hover:border-bad'
                    >
                      <FiTrash2 aria-hidden='true' className='size-3.5' />
                      Delete
                    </button>
                  </td>
                </tr>
              )
            })}

            {loading && categories.length === 0 && (
              <TableSkeleton columns={['avatar', 'line', 'line', 'pill', 'button']} label='Loading categories…' />
            )}

            {!loading && !error && categories.length === 0 && (
              <TableMessage colSpan={5} title='No categories yet' />
            )}

            {search && categories.length > 0 && matches.length === 0 && (
              <TableMessage colSpan={5} title='Nothing matches your search' />
            )}
          </tbody>
        </table>
      </div>

      {pagination.total > 0 && <Pagination {...pagination} />}

      {formTarget && (
        <CategoryFormModal
          // The list copy is the fresh one after an image changes
          category={
            formTarget === 'new'
              ? null
              : categories.find(item => item._id === formTarget._id) ?? formTarget
          }
          categories={categories}
          onClose={() => setFormTarget(null)}
          onSaved={handleSaved}
          onCreated={setFormTarget}
        />
      )}

      {confirmDialog}
    </TablePanel>
  )
}

export default GetAllCategories
