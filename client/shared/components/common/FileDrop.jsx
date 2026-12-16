import { useState } from 'react'
import { FiUploadCloud } from 'react-icons/fi'

// An area that picks files on click and also accepts dragged files.
// label: what a screen reader reads. children: what is shown inside.
export const FileDrop = ({ accept, multiple = false, disabled = false, onFiles, label, className = '', children }) => {
  const [dragging, setDragging] = useState(false)

  const sendFiles = fileList => {
    const files = Array.from(fileList)
    if (disabled || files.length === 0) return

    onFiles(multiple ? files : [files[0]])
  }

  const handleDrag = event => {
    event.preventDefault() // without this the browser opens the dropped file
    setDragging(!disabled)
  }

  const handleDrop = event => {
    event.preventDefault()
    setDragging(false)
    sendFiles(event.dataTransfer.files)
  }

  return (
    <label
      onDragOver={handleDrag}
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false)
      }}
      onDrop={handleDrop}
      className={`relative block border transition-colors focus-within:ring-2 focus-within:ring-clay ${
        dragging ? 'border-clay bg-clay/10' : 'border-line hover:border-clay'
      } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} ${className}`}
    >
      <input
        type='file'
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        aria-label={label}
        className='sr-only'
        onChange={event => {
          sendFiles(event.target.files)
          event.target.value = '' // so the same file can be picked again
        }}
      />
      {children}
    </label>
  )
}

// The usual content of an empty drop area
export const UploadHint = ({ title, hint }) => (
  <span className='flex h-full flex-col items-center justify-center gap-1 px-3 py-5 text-center'>
    <span aria-hidden='true' className='mb-1 grid size-10 place-items-center rounded-full bg-stone text-ink'>
      <FiUploadCloud className='size-5' />
    </span>
    <span className='text-sm font-semibold'>{title}</span>
    {hint && <span className='text-xs text-ink-soft'>{hint}</span>}
  </span>
)
