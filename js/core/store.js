const DB_KEY = 'nsos_db_v2';
const SESSION_KEY = 'nsos_session_v2';
let db = null;
let session = null;

async function fetchJSON(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error('Failed to load ' + path);
  return r.json();
}

export async function initStore() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) { db = JSON.parse(raw); session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); return; }
  } catch (e) { console.warn('store init', e); }
  await seedDB();
}

async function seedDB() {
  const paths = [
    'data/school.json', 'data/people.json', 'data/records.json', 'data/learning.json',
    'data/development.json', 'data/finance.json', 'data/safeguarding.json',
    'data/communication.json', 'data/operations.json', 'data/dost.json', 'data/audit.json'
  ];
  const [school, people, records, learning, development, finance, safeguarding, communication, operations, dost, audit] = await Promise.all(paths.map(fetchJSON));
  db = { school, people, records, learning, development, finance, safeguarding, communication, operations, dost, audit };
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function save() { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
export function getDB() { return db; }
export function setDB(next) { db = next; save(); }
export function getSession() { return session; }
export function setSession(s) { session = s; if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s)); else localStorage.removeItem(SESSION_KEY); }

export async function resetDB() {
  localStorage.removeItem(DB_KEY);
  localStorage.removeItem(SESSION_KEY);
  await seedDB();
  session = null;
}