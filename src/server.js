import { env, validateEnv } from './config/env.js';
import connectDB from './config/db.js';
import app from './app.js';

async function startServer() {
  try {
    validateEnv();
    await connectDB();

    app.listen(env.PORT, () => {
      console.log(`Server running on http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
