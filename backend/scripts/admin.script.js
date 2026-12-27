const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const { connectDB, getDB } = require('../config/db');
const { createUser } = require('../models/user.model');

const BCRYPT_ROUNDS = 12;

dotenv.config({ quiet: true });

// Admins cannot sign up through the API, so the project owner creates them with this script.
const createAdmin = async () => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in the backend .env file.');
  }

  await connectDB();
  try {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS);
    await createUser({ name: 'Admin', email: ADMIN_EMAIL.trim().toLowerCase(), passwordHash, role: 'ADMIN' });
    console.log('Admin account created.');
  } finally {
    await getDB().close();
  }
};

createAdmin().catch((error) => {
  console.error('Could not create the admin:', error.sqlState === '23505' ? 'This email is already used.' : error.message);
  process.exitCode = 1;
});
