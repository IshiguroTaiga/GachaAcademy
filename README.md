# Gacha Academy 🎓✨

A gamified study application built for a BSCS Thesis project. It combines the science of Spaced Repetition (SRS) with the addictive loop of Gacha RPGs.

## Features
- **Study Dungeon:** Review flashcards using the SuperMemo-2 (SM-2) algorithm. Earn Crystal Shards for every successful review.
- **Summon Altar:** Spend your Crystal Shards to summon legendary scholars. Features a 2% SSR rate and a 90-pull Pity System.
- **Scholars Inventory:** Collect and view your summoned heroes, each with unique rarities and stats.
- **Full Stack:** Built with React, Node.js, and PostgreSQL.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, Lucide Icons, Axios.
- **Backend:** Node.js, Express, PostgreSQL, JWT Auth, Bcrypt.
- **Algorithms:** SM-2 Spaced Repetition, Stochastic Gacha Engine.

## How to Run

### 1. Simple Start (Recommended)
You don't need to install any database servers. This project uses **SQLite**.
```bash
cd GachaAcademy
npm install
npm run dev
```
This will start both the backend and frontend at the same time.

### 2. Manual Start
If you prefer running them in separate terminals:
...
### Database
The database is a local file named `database.sqlite` in the `backend` folder. It is automatically initialized when the backend starts.

## Thesis Defensive Points
- **Algorithmic Complexity:** Implementation of the SM-2 SRS algorithm for optimized learning retention.
- **Stochastic Modeling:** Built a custom Gacha engine with a state-based pity counter (Markov Chain-like behavior) for statistical fairness.
- **User Engagement:** Utilization of variable ratio reinforcement schedules (Gacha) to combat student procrastination in repetitive study tasks.
