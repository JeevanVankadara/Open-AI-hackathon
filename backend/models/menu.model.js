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

const updateMenuItem = (id, restaurantId, changes) => getDB().orm.public.MenuItem
  .where({ id, restaurantId })
  .select(...PUBLIC_FIELDS)
  .updateFirst(changes);

module.exports = { createMenuItem, findMenuItems, findAvailableMenuItems, updateMenuItem };
