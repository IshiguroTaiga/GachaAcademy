-- Gacha Academy Initial Schema (SQLite Version)

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    currency INTEGER DEFAULT 1000,
    pity_sr INTEGER DEFAULT 0,
    pity_ssr INTEGER DEFAULT 0,
    pity_ur INTEGER DEFAULT 0,
    pity_scr INTEGER DEFAULT 0,
    pity_usr INTEGER DEFAULT 0,
    is_admin INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Decks Table
CREATE TABLE IF NOT EXISTS decks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Cards Table (with SRS fields)
CREATE TABLE IF NOT EXISTS cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    deck_id INTEGER REFERENCES decks(id) ON DELETE CASCADE,
    front TEXT NOT NULL,
    back TEXT NOT NULL,
    next_review DATETIME DEFAULT CURRENT_TIMESTAMP,
    interval INTEGER DEFAULT 0,
    ease_factor REAL DEFAULT 2.5,
    repetitions INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Characters Table (Gacha pool)
CREATE TABLE IF NOT EXISTS characters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    rarity TEXT NOT NULL, -- USR, SCR, UR, SSR, SR, R
    category TEXT, -- e.g., 'Data Structures', 'Networking', 'All'
    base_stat INTEGER DEFAULT 10,
    image_url TEXT,
    description TEXT
);

-- UserCharacters Table (Inventory)
CREATE TABLE IF NOT EXISTS user_characters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    character_id INTEGER REFERENCES characters(id) ON DELETE CASCADE,
    level INTEGER DEFAULT 1,
    experience INTEGER DEFAULT 0,
    acquired_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- User Party Table
CREATE TABLE IF NOT EXISTS user_party (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    slot INTEGER NOT NULL, -- 1 to 5
    user_character_id INTEGER REFERENCES user_characters(id) ON DELETE SET NULL,
    UNIQUE(user_id, slot)
);

-- StudyLogs Table
CREATE TABLE IF NOT EXISTS study_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    card_id INTEGER REFERENCES cards(id) ON DELETE CASCADE,
    grade INTEGER NOT NULL, -- 0 to 5
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed some characters
INSERT OR IGNORE INTO characters (id, name, rarity, category, base_stat, description) VALUES
(1, 'Turing''s Ghost', 'USR', 'All', 9999, 'The absolute origin of computation. Bends reality with a thought.'),
(2, 'The Quantum Oracle', 'SCR', 'Artificial Intelligence', 5000, 'Exists in all states simultaneously until observed.'),
(3, 'Hexadecimal Dragon', 'UR', 'Networking', 2000, 'Breathes raw machine code.'),
(4, 'Kernel Titan', 'UR', 'Operating Systems', 1800, 'The core of the operating system, impenetrable and absolute.'),
(5, 'Binary Archer', 'SSR', 'Data Structures', 500, 'A legendary archer who never misses a 1 or 0.'),
(6, 'Byte Wizard', 'SSR', 'Software Engineering', 480, 'Casts spells written in pure Assembly.'),
(7, 'Linked List Knight', 'SR', 'Data Structures', 150, 'A knight whose strength grows with every node.'),
(8, 'Stack Paladin', 'SR', 'Operating Systems', 140, 'Last in, first out - he protects the rear.'),
(9, 'Queue Ranger', 'SR', 'Networking', 130, 'First in, first out - strikes swiftly from the front.'),
(10, 'Boolean Mage', 'R', 'Cybersecurity', 50, 'She specializes in true and false dichotomies.'),
(11, 'Syntax Rogue', 'R', 'Software Engineering', 45, 'Quick to find the missing semicolon.'),
(12, 'Null Pointer Goblin', 'R', 'Data Structures', 30, 'Causes unexpected crashes when you least expect it.');
