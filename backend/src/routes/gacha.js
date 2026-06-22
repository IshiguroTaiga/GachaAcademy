const express = require('express');
const db = require('../../db');
const auth = require('../middleware/auth');
const { performMultiplePulls } = require('../utils/gacha');
const router = express.Router();

// Get user characters
router.get('/inventory', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT uc.*, c.name, c.rarity, c.base_stat, c.description, c.image_url 
       FROM user_characters uc 
       JOIN characters c ON uc.character_id = c.id 
       WHERE uc.user_id = ?
       ORDER BY uc.acquired_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Perform a pull (summon)
router.post('/summon', auth, async (req, res) => {
  const pullCount = req.body.count === 10 ? 10 : 1;
  const COST_PER_PULL = 100;
  const totalCost = COST_PER_PULL * pullCount;
  
  try {
    // 1. Get user data
    const userRes = await db.query(
      'SELECT currency, pity_sr, pity_ssr, pity_ur, pity_scr, pity_usr FROM users WHERE id = ?', 
      [req.user.id]
    );
    const user = userRes.rows[0];
    
    if (user.currency < totalCost) {
      return res.status(400).json({ error: 'Insufficient Crystal Shards' });
    }

    // 2. Get character pool
    const poolRes = await db.query('SELECT * FROM characters');
    const pool = poolRes.rows;

    const initialPities = {
      pity_sr: user.pity_sr || 0,
      pity_ssr: user.pity_ssr || 0,
      pity_ur: user.pity_ur || 0,
      pity_scr: user.pity_scr || 0,
      pity_usr: user.pity_usr || 0
    };

    // 3. Perform Pulls
    const { results, newPities } = performMultiplePulls(pullCount, initialPities, pool);

    // 4. Update Database
    await db.query('BEGIN TRANSACTION');
    
    await db.query(
      `UPDATE users SET 
        currency = currency - ?, 
        pity_sr = ?, 
        pity_ssr = ?, 
        pity_ur = ?, 
        pity_scr = ?, 
        pity_usr = ? 
       WHERE id = ?`,
      [
        totalCost, 
        newPities.pity_sr, 
        newPities.pity_ssr, 
        newPities.pity_ur, 
        newPities.pity_scr, 
        newPities.pity_usr, 
        req.user.id
      ]
    );

    for (const res of results) {
      await db.query(
        'INSERT INTO user_characters (user_id, character_id) VALUES (?, ?)',
        [req.user.id, res.character.id]
      );
    }

    await db.query('COMMIT');

    res.json({
      results,
      newPities,
      cost: totalCost
    });

  } catch (err) {
    await db.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

const RARITY_SELL_VALUE = { USR: 20000, SCR: 5000, UR: 1000, SSR: 200, SR: 50, R: 10 };
const RARITY_EXP_VALUE = { USR: 10000, SCR: 2000, UR: 500, SSR: 100, SR: 25, R: 5 };

// Sell scholars
router.post('/sell', auth, async (req, res) => {
  const { characterIds } = req.body;
  if (!characterIds || characterIds.length === 0) return res.status(400).json({error: 'No characters selected'});

  try {
    const placeholders = characterIds.map(() => '?').join(',');
    const queryParams = [...characterIds, req.user.id];
    
    const charsRes = await db.query(
      `SELECT uc.id, c.rarity FROM user_characters uc JOIN characters c ON uc.character_id = c.id WHERE uc.id IN (${placeholders}) AND uc.user_id = ?`,
      queryParams
    );
    
    if (charsRes.rows.length === 0) return res.status(400).json({error: 'Invalid characters'});
    
    let totalGain = 0;
    charsRes.rows.forEach(c => {
      totalGain += RARITY_SELL_VALUE[c.rarity] || 10;
    });

    await db.query('BEGIN TRANSACTION');
    await db.query(`DELETE FROM user_characters WHERE id IN (${placeholders}) AND user_id = ?`, queryParams);
    await db.query('UPDATE users SET currency = currency + ? WHERE id = ?', [totalGain, req.user.id]);
    await db.query('COMMIT');

    res.json({ success: true, earned: totalGain });
  } catch (err) {
    await db.query('ROLLBACK');
    res.status(500).json({error: err.message});
  }
});

// Fuse scholars
router.post('/fuse', auth, async (req, res) => {
  const { targetId, materialIds } = req.body;
  if (!targetId || !materialIds || materialIds.length === 0) return res.status(400).json({error: 'Invalid fusion parameters'});

  try {
    const targetRes = await db.query('SELECT level, experience FROM user_characters WHERE id = ? AND user_id = ?', [targetId, req.user.id]);
    if (targetRes.rows.length === 0) return res.status(400).json({error: 'Target not found'});
    let { level, experience } = targetRes.rows[0];

    const placeholders = materialIds.map(() => '?').join(',');
    const queryParams = [...materialIds, req.user.id];
    const matsRes = await db.query(
      `SELECT uc.id, c.rarity FROM user_characters uc JOIN characters c ON uc.character_id = c.id WHERE uc.id IN (${placeholders}) AND uc.user_id = ?`,
      queryParams
    );

    if (matsRes.rows.length === 0) return res.status(400).json({error: 'No valid materials'});

    let expGained = 0;
    matsRes.rows.forEach(m => {
      expGained += RARITY_EXP_VALUE[m.rarity] || 5;
    });

    experience += expGained;
    const newLevel = Math.floor(experience / 100) + 1; // 100 exp per level

    await db.query('BEGIN TRANSACTION');
    await db.query(`DELETE FROM user_characters WHERE id IN (${placeholders}) AND user_id = ?`, queryParams);
    await db.query('UPDATE user_characters SET level = ?, experience = ? WHERE id = ?', [newLevel, experience, targetId]);
    await db.query('COMMIT');

    res.json({ success: true, newLevel, expGained, experience });
  } catch (err) {
    await db.query('ROLLBACK');
    res.status(500).json({error: err.message});
  }
});

module.exports = router;
