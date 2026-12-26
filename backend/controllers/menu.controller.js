const { createMenuItem, findMenuItems, updateMenuItem } = require('../models/menu.model');
const { findRestaurantById, findRestaurantByUserId } = require('../models/restaurant.model');

const addMenuItem = async (req, res) => {
  const { name, pricePaise } = req.body;

  if (!(await ownsRestaurant(req.user.id, req.params.id))) {
    return sendMenuForbidden(res);
  }

  const menuItem = await createMenuItem({ restaurantId: req.params.id, name: name.trim(), pricePaise });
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

const editMenuItem = async (req, res) => {
  const { id: restaurantId, itemId } = req.params;
  const { pricePaise, isAvailable } = req.body;

  if (!(await ownsRestaurant(req.user.id, restaurantId))) {
    return sendMenuForbidden(res);
  }

  const menuItem = await updateMenuItem(itemId, restaurantId, {
    ...(pricePaise !== undefined && { pricePaise }),
    ...(isAvailable !== undefined && { isAvailable }),
  });
  if (!menuItem) {
    return res.status(404).json({
      error: { code: 'MENU_ITEM_NOT_FOUND', message: 'Menu item not found.' },
    });
  }

  res.json({ menuItem });
};

async function ownsRestaurant(userId, restaurantId) {
  const restaurant = await findRestaurantByUserId(userId);
  return restaurant?.id === restaurantId.toLowerCase();
}

function sendMenuForbidden(res) {
  res.status(403).json({
    error: { code: 'FORBIDDEN', message: 'You can only change your own restaurant menu.' },
  });
}

module.exports = { addMenuItem, listMenuItems, editMenuItem };
