import express from 'express';
import cors from 'cors';
import { requestLogger, errorLogger } from './middleware/logger.js';
import { authMiddleware } from './middleware/auth.js';
import { errorHandler } from './middleware/error-handler.js';
import reposRouter from './routes/repos.js';
import scansRouter from './routes/scans.js';
import reportsRouter from './routes/reports.js';
import configRouter from './routes/config.js';
import healthRouter from './routes/health.js';

const app = express();
const PORT = parseInt(process.env.API_PORT) || 3031;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(requestLogger);
app.use('/api', authMiddleware);

// Routes
app.use('/api/repos', reposRouter);
app.use('/api/scans', scansRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/config', configRouter);
app.use('/api/health', healthRouter);

// Error logging + handler
app.use(errorLogger);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Bey-SAST API server running on port ${PORT}`);
});

export default app;
