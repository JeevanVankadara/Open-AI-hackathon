const { getDB } = require('../config/db');

const createRestaurant = (data) => getDB().orm.public.Restaurant.create(data);

const findRestaurantByUserId = (userId) => getDB().orm.public.Restaurant.whereUnique({ userId }).first();

module.exports = { createRestaurant, findRestaurantByUserId };
