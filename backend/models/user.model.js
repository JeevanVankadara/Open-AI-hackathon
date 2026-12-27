const { getDB } = require('../config/db');

const createUser = (data) => getDB().transaction(async (tx) => {
  const user = await tx.orm.public.User.create(data);
  if (user.role === 'RIDER') {
    await tx.orm.public.Rider.create({ userId: user.id });
  }
  return user;
});

const findUserByEmail = (email) => getDB().orm.public.User.whereUnique({ email }).first();

const findUserById = (id) => getDB().orm.public.User
  .whereUnique({ id })
  .select('id', 'name', 'email', 'role')
  .first();

module.exports = { createUser, findUserByEmail, findUserById };
