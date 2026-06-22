require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/gacha', require('./src/routes/gacha'));
app.use('/api/study', require('./src/routes/study'));
app.use('/api/party', require('./src/routes/party'));
app.use('/api/admin', require('./src/routes/admin'));

app.get('/', (req, res) => {
  res.send('Gacha Academy Backend API is running');
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const result = await db.query('SELECT datetime("now")');
    res.json({ status: 'ok', time: result.rows[0]['datetime("now")'] });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

module.exports = app;

