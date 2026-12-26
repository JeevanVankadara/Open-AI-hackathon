// Each new status lists the status it must follow and the roles that can set it.
const STATUS_CHANGES = {
  ACCEPTED: { from: 'PLACED', roles: ['RESTAURANT'] },
  READY: { from: 'ACCEPTED', roles: ['RESTAURANT'] },
  PICKED_UP: { from: 'READY', roles: ['RIDER'] },
  DELIVERED: { from: 'PICKED_UP', roles: ['RIDER'] },
  CANCELLED: { from: 'PLACED', roles: ['CUSTOMER', 'RESTAURANT'] },
};

module.exports = { STATUS_CHANGES };
