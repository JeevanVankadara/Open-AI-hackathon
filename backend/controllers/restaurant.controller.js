const { createRestaurant, findRestaurants, findRestaurantById } = require('../models/restaurant.model');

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
  const restaurants = await findRestaurants();
  res.json({ restaurants });
};

const getRestaurant = async (req, res) => {
  const restaurant = await findRestaurantById(req.params.id);

  if (!restaurant) {
    return res.status(404).json({
      error: { code: 'RESTAURANT_NOT_FOUND', message: 'Restaurant not found.' },
    });
  }

  res.json({ restaurant });
};

module.exports = { addRestaurant, listRestaurants, getRestaurant };
