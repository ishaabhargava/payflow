const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const prisma = require('./lib/prisma');

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN })); // one explicit origin, never '*'
app.use(express.json({ limit: '10kb' }));      // cap body size

app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'up' });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'down' });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

module.exports = app;