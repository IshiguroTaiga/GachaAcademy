const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../db');
const { seedUserStarterKit } = require('../utils/starterKit');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// Register
router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    
    await db.query('BEGIN TRANSACTION');

    const result = await db.query(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      [username, passwordHash]
    );
    
    const userId = result.lastID;

    // AUTO-SEED Starter Kit
    await seedUserStarterKit(userId);

    await db.query('COMMIT');

    // Fetch the user
    const userRes = await db.query('SELECT id, username, currency FROM users WHERE id = ?', [userId]);
    res.status(201).json(userRes.rows[0]);
  } catch (err) {
    await db.query('ROLLBACK');
    res.status(400).json({ error: 'Username already exists or invalid data' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const result = await db.query('SELECT * FROM users WHERE username = ?', [username]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, username: user.username, isAdmin: user.is_admin === 1 }, JWT_SECRET, { expiresIn: '24h' });
    res.json({
      token,
      user: { id: user.id, username: user.username, currency: user.currency, isAdmin: user.is_admin === 1 }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
