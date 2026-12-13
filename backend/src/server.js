const app = require('./app');
const config = require('./config/env');
const { connectMongoDB } = require('./db/mongo');
const { initRedis } = require('./db/redis');
const { seedIfEmpty } = require('./utils/seedData');

async function startServer() {
  try {
    initRedis();
    await connectMongoDB();
    await seedIfEmpty();

    app.listen(config.port, () => {
      console.log(`[Server] Aai Nursery & Sheti Avajare API running on http://localhost:${config.port}`);
    });
  } catch (error) {
    console.error('[Server] Startup failed:', error.message);
    process.exit(1);
  }
}

startServer();
