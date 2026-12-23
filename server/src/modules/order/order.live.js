import mongoose from 'mongoose'
import Seller from '../seller/seller.model.js'
import DeliveryAssignment from '../delivery/assignment.model.js'
import DeliveryPartner from '../delivery/delivery.model.js'
import { areaRoom, sendLive } from '../../config/socket.js'
import { logger } from '../../config/logger.js'
import Order from './order.model.js'
import { crmSyncOrder } from '../crm/crm.service.js'

// Call this AFTER an order was saved. It tells everyone who looks at the order:
// the customer, the sellers, the admins, the assigned rider, and partners in that area.
// A live message that fails must never break the real request, so errors are only logged.
export const announceOrder = async order => {
  crmSyncOrder(order) // CRM: fire and forget, never throws
  try {
    const message = {
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      status: order.orderStatus
    }

    // Customer (order.user may be an ObjectId or a populated user)
    const customerId = order.user?._id || order.user
    if (customerId) sendLive(`user:${customerId}`, message)

    sendLive('admins', message)

    const sellerIds = [
      ...new Set((order.items || []).map(item => String(item.seller)))
    ]

    const sellers = await Seller.find({ _id: mongoose.trusted({ $in: sellerIds }) })
      .select('user')
      .lean()

    for (const seller of sellers) {
      if (seller.user) sendLive(`user:${seller.user}`, message)
    }

    const job = await DeliveryAssignment.findOne({ order: order._id })
      .select('cityNorm stateNorm countryNorm acceptedBy')
      .lean()

    if (!job) return

    // Every partner covering this seller city/state/country
    if (job.cityNorm && job.stateNorm && job.countryNorm) {
      sendLive(areaRoom(job.cityNorm, job.stateNorm, job.countryNorm), message)
    }

    // The rider who already accepted the job (scan → shipped / delivered)
    if (job.acceptedBy) {
      const partner = await DeliveryPartner.findById(job.acceptedBy).select('user').lean()
      if (partner?.user) sendLive(`user:${partner.user}`, message)
    }
  } catch (error) {
    logger.error({ err: error }, 'Live update failed')
  }
}

// Same as announceOrder, when only the order id is known (for example after a partner accepts a job)
export const announceOrderById = async orderId => {
  const order = await Order.findById(orderId).lean()

  if (order) {
    await announceOrder(order)
  }
}
