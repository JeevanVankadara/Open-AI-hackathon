const { getDB } = require('../config/db');

const PUBLIC_FIELDS = ['id', 'restaurantId', 'name', 'pricePaise', 'isAvailable'];

const createMenuItem = (data) => getDB().orm.public.MenuItem.select(...PUBLIC_FIELDS).create(data);

const findMenuItems = (restaurantId) => getDB().orm.public.MenuItem
  .where({ restaurantId })
  .select(...PUBLIC_FIELDS)
  .orderBy((item) => item.name.asc())
  .all();

const findAvailableMenuItems = (restaurantId, ids) => getDB().orm.public.MenuItem
  .where({ restaurantId, isAvailable: true })
  .where((item) => item.id.in(ids))
  .select('id', 'name', 'pricePaise')
  .all();

// The oldest dish comes first, because restaurants usually add their main dish first.
const findAvailableDishes = () => getDB().orm.public.MenuItem
  .where({ isAvailable: true })
  .select('restaurantId', 'name')
  .orderBy((item) => item.createdAt.asc())
  .all();

const updateMenuItem = (id, restaurantId, changes) => getDB().orm.public.MenuItem
  .where({ id, restaurantId })
  .select(...PUBLIC_FIELDS)
  .updateFirst(changes);

module.exports = { createMenuItem, findMenuItems, findAvailableMenuItems, findAvailableDishes, updateMenuItem };
