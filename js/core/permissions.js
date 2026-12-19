import { getDB } from './store.js';

export function person(id) { return getDB().people.find(p => p.id === id); }
export function classOf(id) { return getDB().school.classes.find(c => c.id === id); }
export function subjectOf(id) { return getDB().school.subjects.find(s => s.id === id); }
export function students() { return getDB().people.filter(p => p.role === 'student'); }
export function teachers() { return getDB().people.filter(p => p.role === 'teacher'); }
export function parents() { return getDB().people.filter(p => p.role === 'parent'); }

export function teacherClassIds(actor) {
  if (!actor || actor.role !== 'teacher') return [];
  return getDB().school.classes.filter(c => c.teacherId === actor.id).map(c => c.id);
}

export function childrenOf(parentId) {
  return students().filter(s => (s.guardianIds || []).includes(parentId));
}

export function canSeeStudent(actor, studentId) {
  const s = person(studentId);
  if (!s || s.role !== 'student') return false;
  if (!actor) return false;
  if (actor.role === 'principal') return true;
  if (actor.role === 'teacher') return teacherClassIds(actor).includes(s.classId);
  if (actor.role === 'parent') return (s.guardianIds || []).includes(actor.id);
  if (actor.role === 'student') return actor.id === studentId;
  return false;
}

export function canSeeRestricted(actor) {
  // principal does NOT see counselling / private PTM notes, by design
  if (!actor) return false;
  return actor.role === 'teacher'; // a teacher can see their own class safeguarding only
}