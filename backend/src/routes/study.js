const express = require('express');
const db = require('../../db');
const auth = require('../middleware/auth');
const { calculateNextReview } = require('../utils/srs');
const router = express.Router();

const { seedUserStarterKit } = require('../utils/starterKit');

// Get all decks for user
router.get('/decks', auth, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM decks WHERE user_id = ?', [req.user.id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Manual Starter Kit Sync
router.post('/sync-kit', auth, async (req, res) => {
  try {
    // Check if user already has decks
    const existing = await db.query('SELECT id FROM decks WHERE user_id = ?', [req.user.id]);
    if (existing.rows.length > 0) return res.status(400).json({ error: 'Starter kit already established.' });

    await seedUserStarterKit(req.user.id);
    res.json({ success: true, message: 'Academy databanks populated!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all cards for a specific deck
router.get('/decks/:deckId/cards', auth, async (req, res) => {
  const { deckId } = req.params;
  try {
    const result = await db.query(
      'SELECT * FROM cards WHERE deck_id = ? AND deck_id IN (SELECT id FROM decks WHERE user_id = ?)',
      [deckId, req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a specific card
router.delete('/cards/:cardId', auth, async (req, res) => {
  const { cardId } = req.params;
  try {
    await db.query(
      'DELETE FROM cards WHERE id = ? AND deck_id IN (SELECT id FROM decks WHERE user_id = ?)',
      [cardId, req.user.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new deck
router.post('/decks', auth, async (req, res) => {
  const { name, description } = req.body;
  try {
    const result = await db.query(
      'INSERT INTO decks (user_id, name, description) VALUES (?, ?, ?)',
      [req.user.id, name, description]
    );
    const deck = await db.query('SELECT * FROM decks WHERE id = ?', [result.lastID]);
    res.status(201).json(deck.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get cards for review (due today)
router.get('/review', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT c.* FROM cards c 
       JOIN decks d ON c.deck_id = d.id 
       WHERE d.user_id = ? AND c.next_review <= CURRENT_TIMESTAMP
       ORDER BY RANDOM() LIMIT 20`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Restock dungeon with random cards (ignores SRS schedule)
router.get('/restock', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT c.* FROM cards c 
       JOIN decks d ON c.deck_id = d.id 
       WHERE d.user_id = ? 
       ORDER BY RANDOM() LIMIT 15`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Submit a review
router.post('/review/:cardId', auth, async (req, res) => {
  const { grade, timeTaken } = req.body; // grade: 0-5, timeTaken: seconds
  const { cardId } = req.params;

  try {
    const cardRes = await db.query(
      'SELECT c.*, d.name as deck_name FROM cards c JOIN decks d ON c.deck_id = d.id WHERE c.id = ? AND d.user_id = ?',
      [cardId, req.user.id]
    );
    if (cardRes.rows.length === 0) return res.status(404).json({ error: 'Card not found' });

    const card = cardRes.rows[0];

    const nextState = calculateNextReview(
      grade,
      card.repetitions,
      card.interval,
      card.ease_factor
    );

    await db.query('BEGIN TRANSACTION');

    await db.query(
      `UPDATE cards SET 
        repetitions = ?, 
        interval = ?, 
        ease_factor = ?, 
        next_review = ? 
       WHERE id = ?`,
      [nextState.nextRepetitions, nextState.nextInterval, nextState.nextEaseFactor, nextState.nextReviewDate.toISOString(), cardId]
    );

    let baseReward = 0;
    let bonusReward = 0;
    let totalReward = 0;
    let partyDetails = [];

    if (grade >= 3) {
      // Time-based rewards
      if (timeTaken <= 5) baseReward = 250;
      else if (timeTaken <= 9) baseReward = 200;
      else if (timeTaken <= 29) baseReward = 150;
      else baseReward = 50;

      // Calculate Party Bonus
      const partyRes = await db.query(
        `SELECT uc.level, c.base_stat, c.category, c.name
         FROM user_party up 
         JOIN user_characters uc ON up.user_character_id = uc.id 
         JOIN characters c ON uc.character_id = c.id 
         WHERE up.user_id = ?`,
        [req.user.id]
      );

      let matchingPower = 0;
      partyRes.rows.forEach(scholar => {
        if (scholar.category === card.deck_name || scholar.category === 'All') {
          const power = scholar.base_stat + (scholar.level * 2);
          matchingPower += power;
          partyDetails.push({ name: scholar.name, power });
        }
      });

      // Every 100 power gives 1% bonus
      const bonusMultiplier = matchingPower / 10000; // e.g. 5000 power = 50% bonus. Let's make it / 1000 for 10% per 1000 power? Actually wait, base stats go up to 9999.
      // If Turing is 9999, that's +99.9% bonus.
      bonusReward = Math.floor(baseReward * (matchingPower / 10000));
      totalReward = baseReward + bonusReward;

      await db.query('UPDATE users SET currency = currency + ? WHERE id = ?', [totalReward, req.user.id]);
    }

    await db.query(
      'INSERT INTO study_logs (user_id, card_id, grade) VALUES (?, ?, ?)',
      [req.user.id, cardId, grade]
    );

    await db.query('COMMIT');

    res.json({
      message: 'Review recorded',
      reward: totalReward,
      baseReward,
      bonusReward,
      partyDetails,
      nextReview: nextState.nextReviewDate
    });

  } catch (err) {
    await db.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

// Add card to deck
router.post('/decks/:deckId/cards', auth, async (req, res) => {
    const { front, back } = req.body;
    const { deckId } = req.params;
    try {
        const result = await db.query(
            'INSERT INTO cards (deck_id, front, back) VALUES (?, ?, ?)',
            [deckId, front, back]
        );
        const card = await db.query('SELECT * FROM cards WHERE id = ?', [result.lastID]);
        res.status(201).json(card.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
