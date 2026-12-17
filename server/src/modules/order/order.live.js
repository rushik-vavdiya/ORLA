import mongoose from 'mongoose'
import Seller from '../seller/seller.model.js'
import DeliveryAssignment from '../delivery/assignment.model.js'
import { areaRoom, sendLive } from '../../config/socket.js'
import Order from './order.model.js'

// Call this AFTER an order was saved. It tells everyone who looks at the order:
// the customer, the sellers, the admins and the delivery partners of that area.
// A live message that fails must never break the real request, so errors are only logged.
export const announceOrder = async order => {
  try {
    const message = {
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      status: order.orderStatus
    }

    sendLive(`user:${order.user}`, message)
    sendLive('admins', message)

    const sellerIds = []

    for (const item of order.items || []) {
      if (!sellerIds.includes(String(item.seller))) {
        sellerIds.push(String(item.seller))
      }
    }

    const sellers = await Seller.find({ _id: mongoose.trusted({ $in: sellerIds }) })
      .select('user')
      .lean()

    for (const seller of sellers) {
      sendLive(`user:${seller.user}`, message)
    }

    const job = await DeliveryAssignment.findOne({ order: order._id })
      .select('cityNorm stateNorm countryNorm')
      .lean()

    if (job) {
      sendLive(areaRoom(job.cityNorm, job.stateNorm, job.countryNorm), message)
    }
  } catch (error) {
    console.error('Live update failed:', error.message)
  }
}

// Same as announceOrder, when only the order id is known (for example after a partner accepts a job)
export const announceOrderById = async orderId => {
  const order = await Order.findById(orderId).lean()

  if (order) {
    await announceOrder(order)
  }
}
