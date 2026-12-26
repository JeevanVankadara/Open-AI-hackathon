const { createMenuItem, findMenuItems } = require('../models/menu.model');
const { findRestaurantById, findRestaurantByUserId } = require('../models/restaurant.model');

const addMenuItem = async (req, res) => {
  const { name, pricePaise } = req.body;
  const restaurant = await findRestaurantByUserId(req.user.id);

  if (restaurant?.id !== req.params.id.toLowerCase()) {
    return res.status(403).json({
      error: { code: 'FORBIDDEN', message: 'You can only change your own restaurant menu.' },
    });
  }

  const menuItem = await createMenuItem({ restaurantId: restaurant.id, name: name.trim(), pricePaise });
  res.status(201).json({ menuItem });
};

const listMenuItems = async (req, res) => {
  const restaurant = await findRestaurantById(req.params.id);

  if (!restaurant) {
    return res.status(404).json({
      error: { code: 'RESTAURANT_NOT_FOUND', message: 'Restaurant not found.' },
    });
  }

  const menuItems = await findMenuItems(restaurant.id);
  res.json({ menuItems });
};

module.exports = { addMenuItem, listMenuItems };
