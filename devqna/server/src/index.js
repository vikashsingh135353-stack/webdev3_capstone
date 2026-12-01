import { createApp } from './app.js';
import { config } from './config.js';
import { connectDb, disconnectDb } from './db.js';

try {
  await connectDb();
} catch (error) {
  console.error(`Could not connect to MongoDB at ${config.mongoUri.replace(/\/\/[^@]*@/, '//***@')}`);
  console.error(error.message);
  process.exit(1);
}

const server = createApp().listen(config.port, (error) => {
  if (error) {
    console.error(error.message);
    process.exit(1);
  }
  console.log(`API ready on http://localhost:${config.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    server.closeAllConnections();
  });
}
