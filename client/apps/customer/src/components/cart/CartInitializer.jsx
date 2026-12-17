import { useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  getCartThunk,
  mergeGuestCartThunk
} from '@shared/redux/thunks/cart.thunk.js'
import { replaceCart } from '@shared/redux/slices/cart.slice.js'
import {
  clearGuestCart,
  getGuestCartMergeItems,
  readGuestCart
} from '@shared/utils/guestCart.js'

const CartInitializer = () => {
  const dispatch = useDispatch()
  const { initialized, user } = useSelector(state => state.auth)
  const mergingRef = useRef(false)

  useEffect(() => {
    if (!initialized) return undefined

    if (!user) {
      dispatch(replaceCart(readGuestCart()))
      return undefined
    }

    let cancelled = false

    const loadSignedInCart = async () => {
      if (mergingRef.current) return
      mergingRef.current = true

      try {
        const hasGuestItems = getGuestCartMergeItems().length > 0
        if (hasGuestItems) {
          await dispatch(mergeGuestCartThunk())
        } else {
          clearGuestCart()
          if (!cancelled) dispatch(getCartThunk())
        }
      } finally {
        mergingRef.current = false
      }
    }

    loadSignedInCart()

    return () => {
      cancelled = true
    }
  }, [dispatch, initialized, user])

  return null
}

export default CartInitializer
