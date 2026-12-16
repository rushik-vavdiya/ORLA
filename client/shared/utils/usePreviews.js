import { useEffect, useMemo } from 'react'

// Temporary addresses to show chosen files before they are uploaded
const usePreviews = files => {
  const previews = useMemo(() => files.map(file => URL.createObjectURL(file)), [files])

  useEffect(() => () => previews.forEach(url => URL.revokeObjectURL(url)), [previews])

  return previews
}

export default usePreviews
