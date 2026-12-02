const app = require('./app');
const env = require('./config/env');
const logger = require('./utils/logger');
const collab = require('./collab/server');

const server = app.listen(env.port, () => {
  logger.info(`Server running on port ${env.port} (${env.nodeEnv})`);
});
collab.attach(server);

process.on('unhandledRejection', (err) => {
  logger.error('UNHANDLED REJECTION', err);
  server.close(() => process.exit(1));
});

process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION', err);
  process.exit(1);
});
