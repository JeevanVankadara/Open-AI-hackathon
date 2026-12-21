const { default: postgres } = require('@prisma/orm-postgres/runtime');
const { contractFromJson } = require('@prisma/orm-postgres/static');
const contractJson = require('../models/contract.json');

let db;

const connectDB = async () => {
  try {
    const uri = process.env.DATABASE_URI;

    if (!uri) {
      throw new Error('Set DATABASE_URI in the backend .env file.');
    }

    db ??= postgres({ contract: contractFromJson(contractJson), url: uri });
    await db.query(db.raw.sql`SELECT 1 AS ok`.returnsRow({ ok: 'pg/int4@1' }).build());
    console.log('PostgreSQL connected');
  } catch (error) {
    await db?.close();
    throw error;
  }
};

const getDB = () => db;

module.exports = { connectDB, getDB };
