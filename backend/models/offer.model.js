const { getDB } = require('../config/db');
const { addDispatchJob } = require('./dispatch.model');
const { includeOrderDetails } = require('./order.model');
const { releaseRider } = require('./rider.model');

const findPendingOffers = (riderId) => getDB().orm.public.Offer
  .where({ riderId, status: 'PENDING' })
  .where((offer) => offer.expiresAt.gt(new Date()))
  .include('order', includeOrderDetails)
  .orderBy((offer) => offer.expiresAt.asc())
  .all();

const findOffer = (id, riderId) => getDB().orm.public.Offer.where({ id, riderId }).first();

// Gives the order to the rider only while the offer is open. The database clock decides if it is late.
const acceptOffer = (id, riderId) => getDB().transaction(async (tx) => {
  const orderId = await closeOffer(tx, id, riderId, 'ACCEPTED');
  if (!orderId) {
    return false;
  }

  const updatedCount = await tx.orm.public.Order
    .where({ id: orderId, status: 'READY' })
    .where((order) => order.riderId.isNull())
    .updateAndCount({ riderId });
  if (updatedCount !== 1) {
    throw new Error('An offered order already has a rider.');
  }
  return true;
});

const rejectOffer = (id, riderId) => getDB().transaction(async (tx) => {
  const orderId = await closeOffer(tx, id, riderId, 'REJECTED');
  if (!orderId) {
    return false;
  }

  await releaseRider(tx, riderId);
  await addDispatchJob(tx, orderId);
  return true;
});

async function closeOffer(tx, id, riderId, status) {
  const [offer] = await tx.query(tx.raw.sql`
    UPDATE offers SET status = ${status}
    WHERE id = ${id}::uuid AND rider_id = ${riderId}::uuid AND status = 'PENDING' AND expires_at > now()
    RETURNING order_id
  `.returnsRow({ order_id: 'pg/uuid@1' }).build());
  return offer?.order_id;
}

module.exports = { findPendingOffers, findOffer, acceptOffer, rejectOffer };
