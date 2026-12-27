const { randomUUID } = require('crypto');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const { connectDB, getDB } = require('../config/db');
const { createActors } = require('../models/eval.model');

const BCRYPT_ROUNDS = 12;
const RIDER_CAPACITY = 2;

// The first dish of each restaurant is its main dish. Prices are in rupees.
const RESTAURANTS = [
  {
    name: 'Tulasi Tiffin House',
    latitude: 17.4261,
    longitude: 78.4512,
    dishes: [['Masala dosa', 90], ['Idli sambar', 60], ['Medu vada', 65], ['Onion uttapam', 95], ['Filter coffee', 40]],
  },
  {
    name: 'Charminar Dum Biryani',
    latitude: 17.4187,
    longitude: 78.4446,
    dishes: [['Chicken dum biryani', 280], ['Mutton biryani', 360], ['Veg biryani', 210], ['Chicken tikka', 260], ['Irani chai', 30]],
  },
  {
    name: 'Tandoor Junction',
    latitude: 17.4302,
    longitude: 78.4425,
    dishes: [['Seekh kebab', 270], ['Tandoori chicken', 340], ['Paneer butter masala', 240], ['Butter naan', 50], ['Dal makhani', 210]],
  },
  {
    name: 'Banjara Thali Room',
    latitude: 17.4168,
    longitude: 78.4539,
    dishes: [['Andhra veg thali', 180], ['Gutti vankaya curry', 170], ['Curd rice', 90], ['Aloo paratha', 80], ['Masala chai', 30]],
  },
  {
    name: 'Forno Pizza Kitchen',
    latitude: 17.4336,
    longitude: 78.4497,
    dishes: [['Margherita pizza', 299], ['Farmhouse pizza', 379], ['Arrabbiata pasta', 260], ['Garlic bread', 140]],
  },
  {
    name: 'Lucky Wok',
    latitude: 17.4215,
    longitude: 78.4381,
    dishes: [['Hakka noodles', 190], ['Veg fried rice', 180], ['Chilli paneer', 220], ['Chicken ramen', 290]],
  },
];

dotenv.config({ quiet: true });

// Adds restaurants with menus and accounts for a demo. Everything is saved together or not at all.
const addSampleData = async () => {
  const { DEMO_PASSWORD } = process.env;
  if (!DEMO_PASSWORD || DEMO_PASSWORD.length < 8 || DEMO_PASSWORD.length > 20) {
    throw new Error('Set DEMO_PASSWORD in the backend .env file. Use 8 to 20 characters.');
  }

  await connectDB();
  try {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);
    const data = createSampleData(passwordHash);
    await createActors(data);
    console.log(`Added ${data.restaurants.length} restaurants and ${data.menuItems.length} dishes. Accounts:`);
    data.users.forEach(({ role, name, email }) => console.log(`${role}: ${email} (${name})`));
  } finally {
    await getDB().close();
  }
};

function createSampleData(passwordHash) {
  const createUser = (name, email, role) => ({ id: randomUUID(), name, email, passwordHash, role });
  const customer = createUser('Demo Customer', 'customer@example.com', 'CUSTOMER');
  const riders = [1, 2].map((number) => createUser(`Demo Rider ${number}`, `rider${number}@example.com`, 'RIDER'));
  const owners = RESTAURANTS.map(({ name }, index) => createUser(name, `restaurant${index + 1}@example.com`, 'RESTAURANT'));
  const restaurants = RESTAURANTS.map(({ name, latitude, longitude }, index) => ({
    id: randomUUID(), userId: owners[index].id, name, latitude, longitude,
  }));

  return {
    users: [customer, ...riders, ...owners],
    riders: riders.map(({ id }) => ({ userId: id, capacity: RIDER_CAPACITY })),
    restaurants,
    menuItems: restaurants.flatMap(({ id }, index) => createMenu(id, RESTAURANTS[index].dishes)),
  };
}

// Gives each dish a later time than the one before it, because the site shows the oldest dish first.
function createMenu(restaurantId, dishes) {
  const startTime = Date.now() - dishes.length * 1000;
  return dishes.map(([name, rupees], index) => ({
    restaurantId, name, pricePaise: rupees * 100, createdAt: new Date(startTime + index * 1000),
  }));
}

addSampleData().catch((error) => {
  console.error('Could not add the sample data:', error.sqlState === '23505' ? 'It was already added.' : error.message);
  process.exitCode = 1;
});
