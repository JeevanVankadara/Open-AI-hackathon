const DATABASE_PORT = 5599;
const PORT = 4199;
const DATABASE_URI = `postgresql://postgres:test@localhost:${DATABASE_PORT}/postgres`;
const WEBHOOK_SECRET = 'whsec_aiopen_r2_test';

const SERVER_SETTINGS = {
  DATABASE_URI,
  PORT: String(PORT),
  JWT_SECRET: 'only-for-automated-tests-on-this-computer',
  PAYMENT_WEBHOOK_SECRET: WEBHOOK_SECRET,
  EVAL_MODE: 'true',
  TRUST_PROXY_HOPS: '0',
};

module.exports = { DATABASE_PORT, DATABASE_URI, PORT, SERVER_SETTINGS, WEBHOOK_SECRET };
