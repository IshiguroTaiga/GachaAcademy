/**
 * Stochastic Gacha Engine with Multi-Tiered Pity System
 */

const RATES = {
  USR: 0.00005, // 0.005%
  SCR: 0.005,   // 0.5%
  UR:  0.01,    // 1%
  SSR: 0.05,    // 5%
  SR:  0.20     // 20%
  // R is the remainder (~73.495%)
};

const PITY_THRESHOLDS = {
  USR: 10000,
  SCR: 1000,
  UR:  200,
  SSR: 10,
  SR:  5
};

function performMultiplePulls(count, initialPities, pool) {
  let pities = { ...initialPities };
  const results = [];

  // Pre-filter pools to optimize pulls
  const poolByRarity = {
    USR: pool.filter(c => c.rarity === 'USR'),
    SCR: pool.filter(c => c.rarity === 'SCR'),
    UR:  pool.filter(c => c.rarity === 'UR'),
    SSR: pool.filter(c => c.rarity === 'SSR'),
    SR:  pool.filter(c => c.rarity === 'SR'),
    R:   pool.filter(c => c.rarity === 'R')
  };

  for (let i = 0; i < count; i++) {
    // 1. Increment all pity counters
    pities.pity_usr++;
    pities.pity_scr++;
    pities.pity_ur++;
    pities.pity_ssr++;
    pities.pity_sr++;

    let pulledRarity = 'R';

    // 2. Check Pity (from highest rarity to lowest)
    if (pities.pity_usr >= PITY_THRESHOLDS.USR) {
      pulledRarity = 'USR';
      pities.pity_usr = 0;
    } else if (pities.pity_scr >= PITY_THRESHOLDS.SCR) {
      pulledRarity = 'SCR';
      pities.pity_scr = 0;
    } else if (pities.pity_ur >= PITY_THRESHOLDS.UR) {
      pulledRarity = 'UR';
      pities.pity_ur = 0;
    } else if (pities.pity_ssr >= PITY_THRESHOLDS.SSR) {
      pulledRarity = 'SSR';
      pities.pity_ssr = 0;
    } else if (pities.pity_sr >= PITY_THRESHOLDS.SR) {
      pulledRarity = 'SR';
      pities.pity_sr = 0;
    } 
    // 3. Roll the dice if no pity triggered
    else {
      const roll = Math.random();
      
      let cumulative = 0;
      if (roll < (cumulative += RATES.USR)) {
        pulledRarity = 'USR';
        pities.pity_usr = 0;
      } else if (roll < (cumulative += RATES.SCR)) {
        pulledRarity = 'SCR';
        pities.pity_scr = 0;
      } else if (roll < (cumulative += RATES.UR)) {
        pulledRarity = 'UR';
        pities.pity_ur = 0;
      } else if (roll < (cumulative += RATES.SSR)) {
        pulledRarity = 'SSR';
        pities.pity_ssr = 0;
      } else if (roll < (cumulative += RATES.SR)) {
        pulledRarity = 'SR';
        pities.pity_sr = 0;
      } else {
        pulledRarity = 'R';
      }
    }

    // 4. Select a random character from that rarity
    const rarityPool = poolByRarity[pulledRarity];
    const character = rarityPool[Math.floor(Math.random() * rarityPool.length)];

    results.push({
      character,
      rarity: pulledRarity
    });
  }

  return { results, newPities: pities };
}

module.exports = { performMultiplePulls };
