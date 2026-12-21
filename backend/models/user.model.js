const { getDB } = require('../config/db');

const createUser = (data) => getDB().orm.public.User.create(data);

const findUserByEmail = (email) => getDB().orm.public.User.whereUnique({ email }).first();

const findUserById = (id) => getDB().orm.public.User
  .whereUnique({ id })
  .select('id', 'name', 'email', 'role')
  .first();

module.exports = { createUser, findUserByEmail, findUserById };
