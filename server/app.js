import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env, isDemoMode, isSupabaseConfigured, getIntegrationStatus } from './config/env.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import catalogRoutes from './routes/catalogRoutes.js';
import commerceRoutes from './routes/commerceRoutes.js';
import operationsRoutes from './routes/operationsRoutes.js';
import extrasRoutes from './routes/extrasRoutes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || origin === env.clientUrl || origin.startsWith('http://localhost:')) {
        return cb(null, true);
      }
      return cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  })
);
if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

app.get('/api/v1/health', (_req, res) => {
  res.json({
    success: true,
    service: 'SHIVAM BAKERY API',
    status: 'ok',
    environment: env.nodeEnv,
    database_mode: isSupabaseConfigured ? 'supabase' : isDemoMode ? 'demo_json_store' : 'unconfigured',
    demo_mode: isDemoMode,
    integrations: getIntegrationStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/catalog', catalogRoutes);
app.use('/api/v1', commerceRoutes);
app.use('/api/v1', operationsRoutes);
app.use('/api/v1', extrasRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
