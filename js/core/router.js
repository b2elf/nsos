import { currentUser, defaultRoute } from './auth.js';
import { canSeeStudent } from './permissions.js';

const routes = {};
let currentHandler = null;

export function register(pattern, handler) { routes[pattern] = handler; }
export function resolveRoute(hash) {
  const clean = (hash || '').replace(/^#\/?/, '') || 'login';
  return { path: clean, parts: clean.split('/') };
}

export function go(hash) { location.hash = hash; }

export function routeFor(actor) {
  if (!actor) return 'login';
  return defaultRoute(actor.role);
}

export function buildNav(role) {
  const N = {
    student: [
      ['s/today', '🏠', 'today'],
      ['s/learn', '📚', 'learn'],
      ['s/assignments', '✍️', 'assignments'],
      ['s/results', '📊', 'results'],
      ['s/portfolio', '🌟', 'portfolio'],
      ['s/library', '📖', 'library'],
      ['s/dost', '🏆', 'dost'],
    ],
    teacher: [
      ['t/today', '🏠', 'today'],
      ['t/classes', '🏫', 'classes'],
      ['t/attendance', '✅', 'attendance'],
      ['t/assignments', '✍️', 'assignments'],
      ['t/students', '👥', 'students'],
      ['t/homelearning', '🌙', 'homelearning'],
      ['t/communication', '💬', 'communication'],
    ],
    parent: [
      ['p/home', '🏠', 'dashboard'],
      ['p/children', '👧', 'children'],
      ['p/homelearning', '🌙', 'homelearning'],
      ['p/fees', '💳', 'fees'],
      ['p/messages', '💬', 'messages'],
      ['p/consents', '🔐', 'consents'],
    ],
    principal: [
      ['a/overview', '🏠', 'overview'],
      ['a/people', '👥', 'people'],
      ['a/academics', '📚', 'academics'],
      ['a/timetable', '🗓️', 'timetable'],
      ['a/attendance', '✅', 'attendance'],
      ['a/finance', '💰', 'finance'],
      ['a/operations', '🏛️', 'operations'],
      ['a/programmes', '🏆', 'programmes'],
      ['a/reports', '📈', 'reports'],
      ['a/audit', '🧾', 'audit'],
      ['a/consents', '🔐', 'consents'],
    ],
  };
  return N[role] || [];
}

export function routeAllowed(actor, path) {
  if (!actor) return false;
  if (path === 'login') return true;
  const prefix = ({ student: 's/', teacher: 't/', parent: 'p/', principal: 'a/' })[actor.role];
  return path.startsWith(prefix);
}