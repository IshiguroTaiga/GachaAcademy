const db = require('./db');
const bcrypt = require('bcryptjs');

async function seed() {
  console.log('🌱 Starting Demo Seeding...');

  try {
    const username = 'student';
    const password = 'password123';
    const passwordHash = await bcrypt.hash(password, 10);
    const startCurrency = 100000;
    
    console.log(`👤 Checking demo user: ${username}...`);
    const existing = await db.query('SELECT id FROM users WHERE username = ?', [username]);
    let userId;

    if (existing.rows.length > 0) {
      userId = existing.rows[0].id;
      await db.query('DELETE FROM decks WHERE user_id = ?', [userId]);
    } else {
      const userRes = await db.query(
        'INSERT INTO users (username, password_hash, currency, pity_sr, pity_ssr, pity_ur, pity_scr, pity_usr) VALUES (?, ?, ?, 0, 0, 0, 0, 0)',
        [username, passwordHash, startCurrency]
      );
      userId = userRes.lastID;
    }

    // CREATE ADMIN ACCOUNT
    const adminUser = 'Ishi';
    const adminPass = 'SQDZerO2';
    const adminHash = await bcrypt.hash(adminPass, 10);
    console.log(`👑 Checking admin user: ${adminUser}...`);
    const existingAdmin = await db.query('SELECT id FROM users WHERE username = ?', [adminUser]);
    let adminId;
    if (existingAdmin.rows.length > 0) {
       adminId = existingAdmin.rows[0].id;
       await db.query('UPDATE users SET is_admin = 1 WHERE id = ?', [adminId]);
    } else {
       const adminRes = await db.query(
         'INSERT INTO users (username, password_hash, currency, pity_sr, pity_ssr, pity_ur, pity_scr, pity_usr, is_admin) VALUES (?, ?, ?, 0, 0, 0, 0, 0, 1)',
         [adminUser, adminHash, startCurrency]
       );
       adminId = adminRes.lastID;
    }

    console.log('📚 Creating expanded sample decks for both users...');
    
    const decksData = [
      { name: 'Data Structures', desc: 'Lists, Stacks, Queues, and Trees.' },
      { name: 'Operating Systems', desc: 'Processes, Memory, and File Systems.' },
      { name: 'Networking', desc: 'TCP/IP, OSI Model, and Protocols.' },
      { name: 'Software Engineering', desc: 'SDLC, Agile, and Patterns.' },
      { name: 'Cybersecurity', desc: 'Encryption, Attacks, and Defenses.' },
      { name: 'Artificial Intelligence', desc: 'Machine Learning and Neural Nets.' },
      { name: 'Databases', desc: 'SQL, NoSQL, Normalization, and ACID.' },
      { name: 'Web Development', desc: 'HTML, CSS, React, and DOM.' }
    ];

    const allCards = [
      // Data Structures
      { deck: 'Data Structures', front: 'What is a Linked List?', back: 'A linear collection of nodes connected by pointers.' },
      { deck: 'Data Structures', front: 'What does LIFO stand for?', back: 'Last-In, First-Out.' },
      { deck: 'Data Structures', front: 'What does FIFO stand for?', back: 'First-In, First-Out.' },
      { deck: 'Data Structures', front: 'Time complexity of Binary Search?', back: 'O(log n)' },
      { deck: 'Data Structures', front: 'What is a Binary Tree?', back: 'A tree where each node has at most two children.' },
      { deck: 'Data Structures', front: 'Average case time complexity for QuickSort?', back: 'O(n log n)' },
      { deck: 'Data Structures', front: 'What data structure uses LIFO?', back: 'Stack' },
      { deck: 'Data Structures', front: 'What data structure uses FIFO?', back: 'Queue' },
      
      // Operating Systems
      { deck: 'Operating Systems', front: 'What is a Process?', back: 'A program in execution.' },
      { deck: 'Operating Systems', front: 'What is a Deadlock?', back: 'Processes waiting indefinitely for resources held by each other.' },
      { deck: 'Operating Systems', front: 'What is Virtual Memory?', back: 'Abstraction of storage resources to give the illusion of large main memory.' },
      { deck: 'Operating Systems', front: 'What is a Thread?', back: 'The smallest sequence of programmed instructions managed independently.' },
      { deck: 'Operating Systems', front: 'What is Context Switching?', back: 'Storing and restoring the state of a CPU so multiple processes can share it.' },
      { deck: 'Operating Systems', front: 'What is Paging?', back: 'Memory management scheme that eliminates the need for contiguous allocation of physical memory.' },

      // Networking
      { deck: 'Networking', front: 'What does TCP stand for?', back: 'Transmission Control Protocol.' },
      { deck: 'Networking', front: 'How many layers are in the OSI model?', back: 'Seven.' },
      { deck: 'Networking', front: 'What is the function of DNS?', back: 'Translates human-readable domain names to IP addresses.' },
      { deck: 'Networking', front: 'What port does HTTPS use?', back: 'Port 443' },
      { deck: 'Networking', front: 'What port does HTTP use?', back: 'Port 80' },
      { deck: 'Networking', front: 'What does MAC address stand for?', back: 'Media Access Control address' },

      // Software Engineering
      { deck: 'Software Engineering', front: 'What is Agile?', back: 'Iterative approach emphasizing flexibility and customer collaboration.' },
      { deck: 'Software Engineering', front: 'What is the Singleton Pattern?', back: 'Restricts class instantiation to a single object.' },
      { deck: 'Software Engineering', front: 'What does MVP stand for?', back: 'Minimum Viable Product.' },
      { deck: 'Software Engineering', front: 'What does API stand for?', back: 'Application Programming Interface' },
      { deck: 'Software Engineering', front: 'What is Git?', back: 'A distributed version control system.' },
      { deck: 'Software Engineering', front: 'What is a Unit Test?', back: 'Testing individual components of a software in isolation.' },

      // Cybersecurity
      { deck: 'Cybersecurity', front: 'What is Phishing?', back: 'Fraudulent practice of sending emails masquerading as reputable sources.' },
      { deck: 'Cybersecurity', front: 'What is a DDoS attack?', back: 'Distributed Denial of Service.' },
      { deck: 'Cybersecurity', front: 'What is Encryption?', back: 'Encoding information so only authorized parties can access it.' },
      { deck: 'Cybersecurity', front: 'What is a Firewall?', back: 'A network security system that monitors and controls incoming and outgoing traffic.' },
      { deck: 'Cybersecurity', front: 'What does VPN stand for?', back: 'Virtual Private Network' },

      // AI
      { deck: 'Artificial Intelligence', front: 'What is Machine Learning?', back: 'Algorithms that improve automatically through experience and data.' },
      { deck: 'Artificial Intelligence', front: 'What does NLP stand for?', back: 'Natural Language Processing.' },
      { deck: 'Artificial Intelligence', front: 'What is a Neural Network?', back: 'Computing systems inspired by biological neural networks.' },
      { deck: 'Artificial Intelligence', front: 'What is Overfitting?', back: 'When a model learns the training data too well, failing to generalize.' },
      { deck: 'Artificial Intelligence', front: 'What is an LLM?', back: 'Large Language Model.' },

      // Databases
      { deck: 'Databases', front: 'What does SQL stand for?', back: 'Structured Query Language.' },
      { deck: 'Databases', front: 'What does ACID stand for?', back: 'Atomicity, Consistency, Isolation, Durability.' },
      { deck: 'Databases', front: 'What is a Primary Key?', back: 'A unique identifier for a database record.' },
      { deck: 'Databases', front: 'What is Normalization?', back: 'Organizing data to reduce redundancy and improve data integrity.' },

      // Web Development
      { deck: 'Web Development', front: 'What does HTML stand for?', back: 'HyperText Markup Language.' },
      { deck: 'Web Development', front: 'What is the DOM?', back: 'Document Object Model.' },
      { deck: 'Web Development', front: 'What is React?', back: 'A JavaScript library for building user interfaces.' },
      { deck: 'Web Development', front: 'What does CSS stand for?', back: 'Cascading Style Sheets.' }
    ];

    for (const uid of [userId, adminId]) {
      const deckIds = {};
      for (const d of decksData) {
        const res = await db.query('INSERT INTO decks (user_id, name, description) VALUES (?, ?, ?)', [uid, d.name, d.desc]);
        deckIds[d.name] = res.lastID;
      }

      const placeholders = allCards.map(() => '(?, ?, ?)').join(', ');
      const values = allCards.flatMap(card => [deckIds[card.deck], card.front, card.back]);
      await db.query(`INSERT INTO cards (deck_id, front, back) VALUES ${placeholders}`, values);
    }

    console.log(`✨ Seeding complete! Added ${allCards.length} questions across ${decksData.length} decks for both users.`);

  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
  } finally {
    process.exit(0);
  }
}

seed();
