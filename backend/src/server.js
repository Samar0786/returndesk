require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { pool } = require('./db/pool');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));
app.use(morgan('dev'));
app.use(express.json());

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ok', service: 'returndesk-api', database: 'connected' });
  } catch (_err) {
    res.status(503).json({ status: 'error', service: 'returndesk-api', database: 'disconnected' });
  }
});

app.listen(PORT, () => {
  console.log(`ReturnDesk API running on http://localhost:${PORT}`);
});