const { getDB } = require('../config/db');

const createActors = ({ users, riders, restaurants, menuItems }) => getDB().transaction(async (tx) => {
  const models = tx.orm.public;
  const groups = [[models.User, users], [models.Rider, riders], [models.Restaurant, restaurants], [models.MenuItem, menuItems]];

  for (const [model, rows] of groups) {
    if (rows.length) {
      await model.createAll(rows);
    }
  }
});

module.exports = { createActors };
