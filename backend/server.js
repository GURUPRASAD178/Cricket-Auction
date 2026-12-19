require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./src/app');
const { provisionAdminFromEnvironment } = require('./src/utils/adminAuth');

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cricket-auction';

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    const created = await provisionAdminFromEnvironment();
    if (created) console.log('Initial admin account provisioned from environment configuration');
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
