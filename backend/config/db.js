const { Pool } = require('pg');

let pool;

const connectDB = async () => {
  try {
    const uri = process.env.DATABASE_URI;

    if (!uri) {
      throw new Error('Set DATABASE_URI in the backend .env file.');
    }

    pool ??= new Pool({ connectionString: uri, ssl: false });
    await pool.query('SELECT 1');
    console.log('PostgreSQL connected');
    return pool;
  } catch (error) {
    console.error('PostgreSQL connection error:', error.message);
    throw error;
  }
};

module.exports = connectDB;
