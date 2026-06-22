const express = require('express');
const db = require('../../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Middleware to check if user is admin
const adminOnly = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({ error: 'Access denied: Administrators only.' });
  }
  next();
};

// Inject Currency
router.post('/currency', [auth, adminOnly], async (req, res) => {
  const { amount } = req.body;
  if (!amount || typeof amount !== 'number') return res.status(400).json({ error: 'Invalid amount' });

  try {
    await db.query('UPDATE users SET currency = currency + ? WHERE id = ?', [amount, req.user.id]);
    const userRes = await db.query('SELECT currency FROM users WHERE id = ?', [req.user.id]);
    res.json({ success: true, newCurrency: userRes.rows[0].currency });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Force Spawn Scholar
router.post('/spawn', [auth, adminOnly], async (req, res) => {
  const { characterId, level } = req.body;
  if (!characterId) return res.status(400).json({ error: 'Character ID required' });
  const lvl = level || 1;

  try {
    const charRes = await db.query('SELECT * FROM characters WHERE id = ?', [characterId]);
    if (charRes.rows.length === 0) return res.status(404).json({ error: 'Character not found' });

    // Assuming 100 exp per level
    const exp = (lvl - 1) * 100;

    await db.query(
      'INSERT INTO user_characters (user_id, character_id, level, experience) VALUES (?, ?, ?, ?)',
      [req.user.id, characterId, lvl, exp]
    );

    res.json({ success: true, message: `Spawned ${charRes.rows[0].name} at Level ${lvl}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all character definitions for the admin dropdown
router.get('/characters', [auth, adminOnly], async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM characters ORDER BY rarity DESC, name ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
