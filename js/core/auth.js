import { getDB, getSession, setSession, save } from './store.js';
import { logAudit } from './audit.js';

export function currentUser() {
  const s = getSession();
  if (!s) return null;
  return getDB().people.find(p => p.id === s.id) || null;
}

export function signIn(userId) {
  const user = getDB().people.find(p => p.id === userId);
  if (!user) throw new Error('No such user');
  setSession({ id: userId });
  logAudit(user, 'auth.signin', 'Simulated sign-in');
  save();
  return user;
}

export function signOut() {
  const u = currentUser();
  if (u) logAudit(u, 'auth.signout', '');
  setSession(null);
}

export function defaultRoute(role) {
  return ({ student: 's/today', teacher: 't/today', parent: 'p/home', principal: 'a/overview' })[role] || 'login';
}