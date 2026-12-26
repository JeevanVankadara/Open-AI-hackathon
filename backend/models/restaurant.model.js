const { getDB } = require('../config/db');

const PUBLIC_FIELDS = ['id', 'name', 'latitude', 'longitude'];

const createRestaurant = (data) => getDB().orm.public.Restaurant.select(...PUBLIC_FIELDS).create(data);

const findRestaurants = () => getDB().orm.public.Restaurant
  .select(...PUBLIC_FIELDS)
  .orderBy((restaurant) => restaurant.name.asc())
  .all();

const findRestaurantById = (id) => getDB().orm.public.Restaurant
  .whereUnique({ id })
  .select(...PUBLIC_FIELDS)
  .first();

const findRestaurantByUserId = (userId) => getDB().orm.public.Restaurant
  .whereUnique({ userId })
  .select(...PUBLIC_FIELDS)
  .first();

module.exports = { createRestaurant, findRestaurants, findRestaurantById, findRestaurantByUserId };
