const db = require('../../db');

const STARTER_DECKS = [
  { name: 'Data Structures', desc: 'Lists, Stacks, Queues, and Trees.' },
  { name: 'Operating Systems', desc: 'Processes, Memory, and File Systems.' },
  { name: 'Networking', desc: 'TCP/IP, OSI Model, and Protocols.' },
  { name: 'Software Engineering', desc: 'SDLC, Agile, and Patterns.' },
  { name: 'Cybersecurity', desc: 'Encryption, Attacks, and Defenses.' },
  { name: 'Artificial Intelligence', desc: 'Machine Learning and Neural Nets.' },
  { name: 'Databases', desc: 'SQL, NoSQL, Normalization, and ACID.' },
  { name: 'Web Development', desc: 'HTML, CSS, React, and DOM.' }
];

const STARTER_CARDS = [
  { deck: 'Data Structures', front: 'What is a Linked List?', back: 'A linear collection of nodes connected by pointers.' },
  { deck: 'Data Structures', front: 'What does LIFO stand for?', back: 'Last-In, First-Out.' },
  { deck: 'Data Structures', front: 'What does FIFO stand for?', back: 'First-In, First-Out.' },
  { deck: 'Data Structures', front: 'Time complexity of Binary Search?', back: 'O(log n)' },
  { deck: 'Data Structures', front: 'What is a Binary Tree?', back: 'A tree where each node has at most two children.' },
  { deck: 'Data Structures', front: 'Average case time complexity for QuickSort?', back: 'O(n log n)' },
  { deck: 'Data Structures', front: 'What data structure uses LIFO?', back: 'Stack' },
  { deck: 'Data Structures', front: 'What data structure uses FIFO?', back: 'Queue' },
  { deck: 'Operating Systems', front: 'What is a Process?', back: 'A program in execution.' },
  { deck: 'Operating Systems', front: 'What is a Deadlock?', back: 'Processes waiting indefinitely for resources held by each other.' },
  { deck: 'Operating Systems', front: 'What is Virtual Memory?', back: 'Abstraction of storage resources to give the illusion of large main memory.' },
  { deck: 'Operating Systems', front: 'What is a Thread?', back: 'The smallest sequence of programmed instructions managed independently.' },
  { deck: 'Operating Systems', front: 'What is Context Switching?', back: 'Storing and restoring the state of a CPU so multiple processes can share it.' },
  { deck: 'Operating Systems', front: 'What is Paging?', back: 'Memory management scheme that eliminates the need for contiguous allocation of physical memory.' },
  { deck: 'Networking', front: 'What does TCP stand for?', back: 'Transmission Control Protocol.' },
  { deck: 'Networking', front: 'How many layers are in the OSI model?', back: 'Seven.' },
  { deck: 'Networking', front: 'What is the function of DNS?', back: 'Translates human-readable domain names to IP addresses.' },
  { deck: 'Networking', front: 'What port does HTTPS use?', back: 'Port 443' },
  { deck: 'Networking', front: 'What port does HTTP use?', back: 'Port 80' },
  { deck: 'Networking', front: 'What does MAC address stand for?', back: 'Media Access Control address' },
  { deck: 'Software Engineering', front: 'What is Agile?', back: 'Iterative approach emphasizing flexibility and customer collaboration.' },
  { deck: 'Software Engineering', front: 'What is the Singleton Pattern?', back: 'Restricts class instantiation to a single object.' },
  { deck: 'Software Engineering', front: 'What does MVP stand for?', back: 'Minimum Viable Product.' },
  { deck: 'Software Engineering', front: 'What does API stand for?', back: 'Application Programming Interface' },
  { deck: 'Software Engineering', front: 'What is Git?', back: 'A distributed version control system.' },
  { deck: 'Software Engineering', front: 'What is a Unit Test?', back: 'Testing individual components of a software in isolation.' },
  { deck: 'Cybersecurity', front: 'What is Phishing?', back: 'Fraudulent practice of sending emails masquerading as reputable sources.' },
  { deck: 'Cybersecurity', front: 'What is a DDoS attack?', back: 'Distributed Denial of Service.' },
  { deck: 'Cybersecurity', front: 'What is Encryption?', back: 'Encoding information so only authorized parties can access it.' },
  { deck: 'Cybersecurity', front: 'What is a Firewall?', back: 'A network security system that monitors and controls incoming and outgoing traffic.' },
  { deck: 'Cybersecurity', front: 'What does VPN stand for?', back: 'Virtual Private Network' },
  { deck: 'Artificial Intelligence', front: 'What is Machine Learning?', back: 'Algorithms that improve automatically through experience and data.' },
  { deck: 'Artificial Intelligence', front: 'What does NLP stand for?', back: 'Natural Language Processing.' },
  { deck: 'Artificial Intelligence', front: 'What is a Neural Network?', back: 'Computing systems inspired by biological neural networks.' },
  { deck: 'Artificial Intelligence', front: 'What is Overfitting?', back: 'When a model learns the training data too well, failing to generalize.' },
  { deck: 'Artificial Intelligence', front: 'What is an LLM?', back: 'Large Language Model.' },
  { deck: 'Databases', front: 'What does SQL stand for?', back: 'Structured Query Language.' },
  { deck: 'Databases', front: 'What does ACID stand for?', back: 'Atomicity, Consistency, Isolation, Durability.' },
  { deck: 'Databases', front: 'What is a Primary Key?', back: 'A unique identifier for a database record.' },
  { deck: 'Databases', front: 'What is Normalization?', back: 'Organizing data to reduce redundancy and improve data integrity.' },
  { deck: 'Web Development', front: 'What does HTML stand for?', back: 'HyperText Markup Language.' },
  { deck: 'Web Development', front: 'What is the DOM?', back: 'Document Object Model.' },
  { deck: 'Web Development', front: 'What is React?', back: 'A JavaScript library for building user interfaces.' },
  { deck: 'Web Development', front: 'What does CSS stand for?', back: 'Cascading Style Sheets.' }
];

async function seedUserStarterKit(userId) {
  try {
    console.log(`Starting starter kit seed for user ${userId}...`);
    const deckIds = {};
    for (const d of STARTER_DECKS) {
      const res = await db.query('INSERT INTO decks (user_id, name, description) VALUES (?, ?, ?)', [userId, d.name, d.desc]);
      deckIds[d.name] = res.lastID;
    }

    // Use chunks to avoid too many parameters in a single query if needed, 
    // but 44 cards * 3 params = 132 which is fine for SQLite.
    const placeholders = STARTER_CARDS.map(() => '(?, ?, ?)').join(', ');
    const values = STARTER_CARDS.flatMap(card => [deckIds[card.deck], card.front, card.back]);
    await db.query(`INSERT INTO cards (deck_id, front, back) VALUES ${placeholders}`, values);
    
    console.log(`✅ Starter Kit successfully seeded for User ID: ${userId}`);
    return true;
  } catch (err) {
    console.error(`❌ Failed to seed Starter Kit for User ${userId}:`, err.message);
    throw err; // RE-THROW so caller knows it failed
  }
}

module.exports = { seedUserStarterKit };
