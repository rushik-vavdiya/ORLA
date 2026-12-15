import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { getCartThunk } from '@shared/redux/thunks/cart.thunk.js'

const CartInitializer = () => {
  const dispatch = useDispatch()
  const { initialized, user } = useSelector(state => state.auth)

  useEffect(() => {
    if (initialized && user) {
      dispatch(getCartThunk())
    }
  }, [dispatch, initialized, user])

  return null
}

export default CartInitializer
