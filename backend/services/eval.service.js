const { randomUUID } = require('crypto');
const { createActors } = require('../models/eval.model');
const { recordLocation } = require('./location.service');
const { createToken } = require('../utils/jwt');

const KM_PER_DEGREE = 111.2;
const MAX_RESTAURANT_KM = 0.3;
const MIN_RIDER_KM = 1;
const MAX_RIDER_KM = 2;
const MENU = [{ name: 'Masala dosa', pricePaise: 9000 }, { name: 'Filter coffee', pricePaise: 4000 }];

// Makes test accounts around one place. Restaurants are in the middle and riders start in a ring around them.
const createEvalActors = async ({ riders, restaurants, customers, near, riderCapacity }) => {
  const riderUsers = createUsers(riders, 'RIDER');
  const ownerUsers = createUsers(restaurants, 'RESTAURANT');
  const customerUsers = createUsers(customers, 'CUSTOMER');
  const newRestaurants = ownerUsers.map((user) => ({
    id: randomUUID(), userId: user.id, name: user.name, ...getPlaceNear(near, 0, MAX_RESTAURANT_KM),
  }));

  await createActors({
    users: [...riderUsers, ...ownerUsers, ...customerUsers],
    riders: riderUsers.map(({ id }) => ({ userId: id, capacity: riderCapacity })),
    restaurants: newRestaurants,
    menuItems: newRestaurants.flatMap(({ id: restaurantId }) => MENU.map((item) => ({ ...item, restaurantId }))),
  });
  riderUsers.forEach(({ id }) => recordLocation(id, getPlaceNear(near, MIN_RIDER_KM, MAX_RIDER_KM)));

  return {
    riders: riderUsers.map((user) => ({ id: user.id, token: createToken(user), capacity: riderCapacity })),
    restaurants: newRestaurants.map(({ id }, index) => ({ id, token: createToken(ownerUsers[index]) })),
    customers: customerUsers.map((user) => ({ id: user.id, token: createToken(user) })),
  };
};

// The password hash is not a real one, so nobody can log in to these accounts with a password.
function createUsers(count, role) {
  return Array.from({ length: count }, (_, index) => {
    const id = randomUUID();
    return { id, name: `Test ${role.toLowerCase()} ${index + 1}`, email: `eval-${id}@example.com`, passwordHash: 'none', role };
  });
}

function getPlaceNear({ latitude, longitude }, minKm, maxKm) {
  const distance = (minKm + Math.random() * (maxKm - minKm)) / KM_PER_DEGREE;
  const angle = Math.random() * 2 * Math.PI;
  return {
    latitude: latitude + distance * Math.sin(angle),
    longitude: longitude + (distance * Math.cos(angle)) / Math.cos((latitude * Math.PI) / 180),
  };
}

module.exports = { createEvalActors };
