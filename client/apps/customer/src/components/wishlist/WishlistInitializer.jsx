import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { getWishlistThunk } from '@shared/redux/thunks/wishlist.thunk.js'

const WishlistInitializer = () => {
  const dispatch = useDispatch()
  const { initialized, user } = useSelector(state => state.auth)

  useEffect(() => {
    if (initialized && user) {
      dispatch(getWishlistThunk())
    }
  }, [dispatch, initialized, user])

  return null
}

export default WishlistInitializer
