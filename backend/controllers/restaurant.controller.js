const { findAvailableDishes } = require('../models/menu.model');
const {
  createRestaurant, findRestaurants, findRestaurantById, findRestaurantByUserId,
} = require('../models/restaurant.model');

const addRestaurant = async (req, res, next) => {
  const { name, latitude, longitude } = req.body;

  try {
    const restaurant = await createRestaurant({ userId: req.user.id, name: name.trim(), latitude, longitude });
    res.status(201).json({ restaurant });
  } catch (error) {
    if (error.sqlState === '23505') {
      res.status(409).json({
        error: { code: 'RESTAURANT_EXISTS', message: 'Your account already has a restaurant.' },
      });
    } else {
      next(error);
    }
  }
};

const listRestaurants = async (req, res) => {
  const [restaurants, dishes] = await Promise.all([findRestaurants(), findAvailableDishes()]);
  const dishesByRestaurant = Map.groupBy(dishes, ({ restaurantId }) => restaurantId);

  res.json({
    restaurants: restaurants.map((restaurant) => ({
      ...restaurant,
      dishes: (dishesByRestaurant.get(restaurant.id) ?? []).map(({ name }) => name),
    })),
  });
};

const getOwnRestaurant = async (req, res) => {
  sendRestaurant(res, await findRestaurantByUserId(req.user.id));
};

const getRestaurant = async (req, res) => {
  sendRestaurant(res, await findRestaurantById(req.params.id));
};

function sendRestaurant(res, restaurant) {
  if (!restaurant) {
    return res.status(404).json({
      error: { code: 'RESTAURANT_NOT_FOUND', message: 'Restaurant not found.' },
    });
  }

  res.json({ restaurant });
}

module.exports = { addRestaurant, listRestaurants, getOwnRestaurant, getRestaurant };
