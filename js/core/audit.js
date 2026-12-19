import { getDB, save } from './store.js';

export function logAudit(actor, action, detail) {
  const db = getDB();
  if (!db) return;
  db.audit.unshift({ id: 'au_' + Math.random().toString(36).slice(2, 8), at: new Date().toISOString().slice(0, 10), actor: actor ? actor.id : 'system', action, detail });
  if (db.audit.length > 300) db.audit.length = 300;
  save();
}

export function getAudit() { return getDB().audit; }