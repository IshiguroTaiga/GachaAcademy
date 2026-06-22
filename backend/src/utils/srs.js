/**
 * SuperMemo-2 (SM-2) Algorithm Implementation
 * 
 * @param {number} grade - User grade from 0 to 5
 * @param {number} repetitions - Number of successful repetitions
 * @param {number} interval - Current interval in days
 * @param {number} easeFactor - Current ease factor (default 2.5)
 * @returns {object} Updated SRS data
 */
function calculateNextReview(grade, repetitions, interval, easeFactor) {
  let nextInterval;
  let nextEaseFactor = easeFactor;
  let nextRepetitions = repetitions;

  if (grade >= 3) {
    if (repetitions === 0) {
      nextInterval = 1;
    } else if (repetitions === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.round(interval * easeFactor);
    }
    
    nextRepetitions += 1;
    nextEaseFactor = easeFactor + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));
  } else {
    nextRepetitions = 0;
    nextInterval = 1;
  }

  if (nextEaseFactor < 1.3) {
    nextEaseFactor = 1.3;
  }

  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + nextInterval);

  return {
    nextInterval,
    nextEaseFactor,
    nextRepetitions,
    nextReviewDate
  };
}

module.exports = { calculateNextReview };
