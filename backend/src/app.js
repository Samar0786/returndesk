const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { pool } = require('./db/pool');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { returnRoutes } = require('./routes/returnRoutes');

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (curl, Postman, server health checks) and whitelisted origins
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  })
);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '100kb' }));

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res
      .status(200)
      .json({ status: 'ok', service: 'returndesk-api', database: 'connected' });
  } catch (_err) {
    return res
      .status(503)
      .json({ status: 'error', service: 'returndesk-api', database: 'disconnected' });
  }
});


app.use('/api/v1/returns', returnRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = { app };