// Each new status lists the status it must follow and the roles that can set it.
const STATUS_CHANGES = {
  ACCEPTED: { from: 'PLACED', roles: ['RESTAURANT'] },
  READY: { from: 'ACCEPTED', roles: ['RESTAURANT'] },
  PICKED_UP: { from: 'READY', roles: ['RIDER'] },
  DELIVERED: { from: 'PICKED_UP', roles: ['RIDER'] },
  CANCELLED: { from: 'PLACED', roles: ['CUSTOMER', 'RESTAURANT', 'ADMIN'] },
};

// Customers can see their rider while an order has one of these statuses.
const TRACKED_STATUSES = ['READY', 'PICKED_UP'];

module.exports = { STATUS_CHANGES, TRACKED_STATUSES };
