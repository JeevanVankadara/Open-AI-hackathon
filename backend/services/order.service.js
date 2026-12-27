const { findOrderById } = require('../models/order.model');
const { findRestaurantByUserId } = require('../models/restaurant.model');

// Customers own the orders they placed, restaurants the ones they received, and riders the ones they accepted.
// Admins can see every order.
const findOrderOwner = async ({ id, role }) => {
  if (role === 'ADMIN') {
    return {};
  }

  if (role === 'CUSTOMER') {
    return { customerId: id };
  }

  if (role === 'RIDER') {
    return { riderId: id };
  }

  const restaurant = await findRestaurantByUserId(id);
  return restaurant && { restaurantId: restaurant.id };
};

const findUserOrder = async (id, user) => {
  const owner = await findOrderOwner(user);
  return owner && findOrderById(id, owner);
};

module.exports = { findOrderOwner, findUserOrder };
