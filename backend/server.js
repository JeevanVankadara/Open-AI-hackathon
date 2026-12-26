const cors = require('cors');
const express = require('express');
const dotenv = require('dotenv');
const { connectDB } = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const restaurantRoutes = require('./routes/restaurant.routes');
const orderRoutes = require('./routes/order.routes');
const handleError = require('./middleware/error.middleware');

dotenv.config();

const app = express();
const PORT = process.env.PORT;
const FRONTEND_URLS = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',');

app.use(cors({ origin: FRONTEND_URLS }));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/orders', orderRoutes);
app.use(handleError);

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}).catch((error) => {
  console.error('Database startup failed:', error.message);
  process.exitCode = 1;
});

