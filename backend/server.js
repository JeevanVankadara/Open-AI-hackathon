const express = require('express');
const dotenv = require('dotenv');
const { connectDB } = require('./config/db');
const authRoutes = require('./routes/auth');
const handleError = require('./middleware/error.middleware');
const { getJwtSecret } = require('./utils/jwt');

dotenv.config();

const app = express();
const PORT = process.env.PORT;

app.use(express.json());
app.use('/api/auth', authRoutes);
app.use(handleError);

getJwtSecret();
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}).catch((error) => {
  console.error('Database startup failed:', error.message);
  process.exitCode = 1;
});

