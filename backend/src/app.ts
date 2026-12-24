import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { UPLOAD_ROOT } from './middleware/upload';
import { apiRouter } from './routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.corsOrigins.includes('*') ? true : env.corsOrigins }));
  // gzip JSON responses; analytics and history payloads shrink a lot over cellular.
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  if (!env.isTest) app.use(morgan(env.isDev ? 'dev' : 'combined'));

  app.use('/uploads', express.static(UPLOAD_ROOT, { maxAge: '7d', index: false }));
  app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
