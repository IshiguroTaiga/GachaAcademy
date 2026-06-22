const express = require('express');
const db = require('../../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Get user's party
router.get('/', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT up.slot, uc.id as user_character_id, c.name, c.rarity, c.category, c.base_stat, uc.level 
       FROM user_party up 
       LEFT JOIN user_characters uc ON up.user_character_id = uc.id 
       LEFT JOIN characters c ON uc.character_id = c.id 
       WHERE up.user_id = ?
       ORDER BY up.slot ASC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update party slot
router.post('/equip', auth, async (req, res) => {
  const { slot, userCharacterId } = req.body; // slot: 1-5, userCharacterId: id from user_characters (or null to unequip)
  
  if (slot < 1 || slot > 5) return res.status(400).json({ error: 'Invalid slot' });

  try {
    await db.query('BEGIN TRANSACTION');

    // If unequipping or replacing, first remove any existing slot with this user_character_id
    if (userCharacterId) {
       await db.query('UPDATE user_party SET user_character_id = NULL WHERE user_id = ? AND user_character_id = ?', [req.user.id, userCharacterId]);
    }

    // Upsert the slot
    const existingSlot = await db.query('SELECT id FROM user_party WHERE user_id = ? AND slot = ?', [req.user.id, slot]);
    
    if (existingSlot.rows.length > 0) {
      await db.query('UPDATE user_party SET user_character_id = ? WHERE user_id = ? AND slot = ?', [userCharacterId || null, req.user.id, slot]);
    } else {
      await db.query('INSERT INTO user_party (user_id, slot, user_character_id) VALUES (?, ?, ?)', [req.user.id, slot, userCharacterId || null]);
    }

    await db.query('COMMIT');
    res.json({ success: true });
  } catch (err) {
    await db.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
