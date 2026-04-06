import { createServer } from 'http';
import connectDB from './config/db';
import { env } from './config/env';
import app from './app';
import { initializeSocket } from './sockets/socket';

const startServer = async (): Promise<void> => {
  await connectDB();

  const httpServer = createServer(app);
  initializeSocket(httpServer);

  httpServer.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT}`);
  });
};

startServer().catch((error) => {
  console.error('Server startup failed:', error);
  process.exit(1);
});