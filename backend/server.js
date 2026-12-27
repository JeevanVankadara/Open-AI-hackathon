const { existsSync } = require('fs');
const path = require('path');
const cors = require('cors');
const express = require('express');
const dotenv = require('dotenv');
const swaggerUi = require('swagger-ui-express');
const { connectDB } = require('./config/db');
const openApi = require('./docs/openapi');
const normalizeBody = require('./middleware/body.middleware');
const handleError = require('./middleware/error.middleware');
const authRoutes = require('./routes/auth.routes');
const evalRoutes = require('./routes/eval.routes');
const orderRoutes = require('./routes/order.routes');
const paymentRoutes = require('./routes/payment.routes');
const restaurantRoutes = require('./routes/restaurant.routes');
const riderRoutes = require('./routes/rider.routes');
const { startDispatch } = require('./services/dispatch.service');
const { startSavingLocations } = require('./services/location.service');

dotenv.config({ quiet: true });

const REQUIRED_SETTINGS = ['DATABASE_URI', 'PORT', 'JWT_SECRET', 'PAYMENT_WEBHOOK_SECRET'];
const PORT = process.env.PORT;
const FRONTEND_FOLDER = path.join(__dirname, '..', 'frontend', 'dist');
const FRONTEND_URLS = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',');

const app = express();

// Hosting services pass the visitor's IP address through this many proxies.
app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS || 0));

app.use(cors({ origin: FRONTEND_URLS }));
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});
app.get('/docs.json', (req, res) => {
  res.json(openApi);
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApi));

// The webhook signature covers the raw body, so this route comes before the JSON parser.
app.use('/api/payments', paymentRoutes);
app.use(express.json());
app.use(normalizeBody);
app.use('/api/auth', authRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/riders', riderRoutes);
if (process.env.EVAL_MODE === 'true') {
  app.use('/api/eval', evalRoutes);
}

// The container also holds the built frontend. React handles every page address, so they all get index.html.
if (existsSync(FRONTEND_FOLDER)) {
  app.use(express.static(FRONTEND_FOLDER));
  app.get(/^\/(?!(api|assets)(\/|$))/, (req, res) => {
    res.sendFile('index.html', { root: FRONTEND_FOLDER });
  });
}

app.use((req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'This address does not exist.' } });
});
app.use(handleError);

const startServer = async () => {
  const missingSettings = REQUIRED_SETTINGS.filter((name) => !process.env[name]);
  if (missingSettings.length) {
    throw new Error(`Set ${missingSettings.join(', ')} in the backend .env file.`);
  }

  await connectDB();
  startSavingLocations();
  startDispatch();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error('Server startup failed:', error.message);
  process.exitCode = 1;
});
