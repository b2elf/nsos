import { initStore, getDB, resetDB, getSession } from './core/store.js';
import { currentUser, signIn, signOut, defaultRoute } from './core/auth.js';
import { getLang, setLang, t } from './core/i18n.js';
import { logAudit } from './core/audit.js';
import { $, esc, modal, closeModal, toast, confetti, todayISO, uid } from './core/ui.js';
import { register, resolveRoute, go, routeFor, routeAllowed } from './core/router.js';
import { person, classOf, subjectOf, students, childrenOf } from './core/permissions.js';
import { shell } from './components/shell.js';
import { landingView, loginView } from './views/login.js';
import * as studentViews from './views/student.js';
import * as teacherViews from './views/teacher.js';
import * as parentViews from './views/parent.js';
import * as principalViews from './views/principal.js';
import { openTool, answerQuiz, answerNum, finishTool } from './components/tools.js';
import { whatsappShare, sharePDF, shareToWhatsAppButton } from './components/whatsapp.js';

/* ---------- register routes ---------- */
register('s/today', studentViews.studentToday);
register('s/learn', studentViews.studentLearn);
register('s/assignments', studentViews.studentAssignments);
register('s/results', studentViews.studentResults);
register('s/portfolio', studentViews.studentPortfolio);
register('s/library', studentViews.studentLibrary);
register('s/dost', studentViews.studentDost);
register('t/today', teacherViews.teacherToday);
register('t/classes', teacherViews.teacherClasses);
register('t/attendance', teacherViews.teacherAttendance);
register('t/assignments', teacherViews.teacherAssignments);
register('t/students', teacherViews.teacherStudents);
register('t/homelearning', teacherViews.teacherHomeLearning);
register('t/communication', teacherViews.teacherCommunication);
register('p/home', parentViews.parentHome);
register('p/children', parentViews.parentChildren);
register('p/homelearning', parentViews.parentHomeLearning);
register('p/fees', parentViews.parentFees);
register('p/messages', parentViews.parentMessages);
register('p/consents', parentViews.parentConsents);
register('a/overview', principalViews.adminOverview);
register('a/people', principalViews.adminPeople);
register('a/academics', principalViews.adminAcademics);
register('a/timetable', principalViews.adminTimetable);
register('a/attendance', principalViews.adminAttendance);
register('a/finance', principalViews.adminFinance);
register('a/operations', principalViews.adminOperations);
register('a/programmes', principalViews.adminProgrammes);
register('a/reports', principalViews.adminReports);
register('a/audit', principalViews.adminAudit);
register('a/consents', principalViews.adminConsents);

/* ---------- view resolution ---------- */
const viewModules = {};
function resolveView(path, actor) {
  if (path === 'login') return { title: t('signInTitle'), html: loginView(), isLogin: true };
  if (path === 'landing' || path === '') return { title: 'NSOS', html: landingView(), isLanding: true };
  if (!routeAllowed(actor, path)) return { title: t('accessDenied'), html: `<div class="locked"><div class="ic">🔒</div><h4>${t('accessDenied')}</h4></div>` };
  const fn = viewModules[path];
  if (!fn) return { title: 'Not found', html: `<div class="empty">404</div>` };
  return fn(actor);
}

async function loadAndRegister() {
  // already registered above; nothing to do
}

/* ---------- render ---------- */
function render() {
  const app = document.getElementById('app');
  document.documentElement.lang = getLang();
  document.documentElement.dir = getLang() === 'ur' ? 'rtl' : 'ltr';
  document.documentElement.dataset.lang = getLang();

  const hash = (location.hash || '#/login').replace(/^#\/?/, '');
  const actor = currentUser();

  if (!actor || hash === 'login') {
    if (hash === 'login' || !actor) {
      app.innerHTML = loginView();
      return;
    }
  }
  if (hash === 'landing') { app.innerHTML = landingView(); return; }

  if (!actor) { app.innerHTML = loginView(); return; }

  const view = resolveView(hash, actor);
  app.innerHTML = shell(actor, view, hash);
  window.scrollTo(0, 0);
}

/* ---------- actions ---------- */
const ACTIONS = {
  login(el) {
    const id = el.dataset.id;
    signIn(id);
    const u = currentUser();
    go('#/' + defaultRoute(u.role));
  },
  googleSim() {
    modal('Google sign-in', `<div class="small muted">This is a ${t('sim')} Google account chooser. No real Google request is made.</div>
      <div class="grid" style="margin-top:12px">
        ${['s1', 'u_t1', 'g1', 'u_admin'].map(id => {
          const p = person(id);
          const n = getLang() === 'ur' ? p.nameUr : p.name;
          return `<button class="persona" data-act="login" data-id="${id}"><div class="av">${p.emoji}</div><div><b>${esc(n)}</b><span>${esc(p.email)}</span></div></button>`;
        }).join('')}
      </div>`);
  },
  logout() { signOut(); go('#/login'); render(); },
  async reset() { await resetDB(); toast('Demo reset', 'ok'); go('#/login'); render(); },
  lang() { setLang(getLang() === 'en' ? 'ur' : 'en'); render(); },
  closeModal() { closeModal(); },
  exoriosModal() {
    modal('Built by Exorios', `
      <div class="center" style="padding:8px 0">
        <div class="avatar lg" style="margin:0 auto;background:#eef1ff">⚡</div>
        <h3 style="margin-top:10px">Exorios</h3>
        <p class="small muted">Crafting tools for learning. NSOS is built with care by Exorios.</p>
        <div class="row" style="justify-content:center;margin-top:14px">
          <a class="btn primary" href="https://github.com/exorios" target="_blank" rel="noopener">${t('viewOnGithub')} →</a>
          <a class="btn" href="https://exorios.github.io" target="_blank" rel="noopener">${t('visitSite')} →</a>
        </div>
        <div class="tiny muted" style="margin-top:14px">github.com/exorios · exorios.github.io</div>
      </div>
    `);
  },
  openTool(el) { openTool(el.dataset.id, currentUser()); },
  answerQuiz(el) { answerQuiz(el.dataset.i, currentUser()); },
  answerNum() { answerNum(currentUser()); },
  finishTool() { finishTool(currentUser()); },
  openResource(el) {
    const r = getDB().records.resources.find(x => x.id === el.dataset.id);
    modal('📚 ' + esc(r.title), `<div class="empty">▶ ${t('sim')} content player.<div class="small muted">In the real product this streams the lesson.</div></div>`);
  },
  submitAssignment(el) {
    const db = getDB(); const s = db.records.submissions.find(x => x.id === el.dataset.id);
    if (!s) return;
    s.status = 'submitted'; s.at = todayISO();
    logAudit(currentUser(), 'assignment.submit', s.assignmentId);
    const { save } = await_import_store();
    confetti(); toast('Submitted ✅', 'ok'); render();
  },
  gradeSubmission(el) {
    const s = getDB().records.submissions.find(x => x.id === el.dataset.id);
    modal('📝 Grade submission', `
      <div class="small muted">${esc(person(s.studentId).name)}</div>
      <div class="form-row"><label>Score /100</label><input id="gradeScore" type="number" value="${s.score ?? ''}"></div>
      <div class="form-row"><label>Feedback</label><textarea id="gradeFb" rows="2">${esc(s.feedback)}</textarea></div>
      <button class="btn primary" style="margin-top:10px" data-act="saveGrade" data-id="${s.id}">${t('save')}</button>`);
  },
  saveGrade(el) {
    const db = getDB(); const s = db.records.submissions.find(x => x.id === el.dataset.id);
    s.score = Number(document.getElementById('gradeScore').value) || 0;
    s.feedback = document.getElementById('gradeFb').value;
    s.status = 'submitted';
    logAudit(currentUser(), 'assignment.grade', s.id);
    persist(); closeModal(); toast('Graded', 'ok'); render();
  },
  saveAttendance(el) {
    const db = getDB(); const cid = el.dataset.id; const date = todayISO();
    document.querySelectorAll('[data-att]').forEach(sel => {
      const sid = sel.dataset.att; const status = sel.value;
      let rec = db.records.attendance.find(a => a.studentId === sid && a.date === date);
      if (rec) rec.status = status;
      else db.records.attendance.unshift({ id: uid('att'), studentId: sid, date, status, reason: '' });
    });
    logAudit(currentUser(), 'attendance.save', cid);
    persist(); toast('Attendance saved', 'ok'); render();
  },
  createAssignment() {
    const db = getDB(); const title = document.getElementById('asTitle').value.trim();
    if (!title) { toast('Enter a title', 'warn'); return; }
    const a = { id: uid('as'), classId: document.getElementById('asClass').value, subjectId: document.getElementById('asSubject').value, by: currentUser().id, title, due: document.getElementById('asDue').value, type: 'homework', desc: '' };
    db.records.assignments.unshift(a);
    db.people.filter(p => p.role === 'student' && p.classId === a.classId).forEach(s => {
      db.records.submissions.unshift({ id: uid('sub'), assignmentId: a.id, studentId: s.id, status: 'pending', at: null, score: null, feedback: '' });
    });
    logAudit(currentUser(), 'assignment.create', a.id);
    persist(); toast('Assignment created', 'ok'); render();
  },
  createHL() {
    const db = getDB(); const title = document.getElementById('hlTitle').value.trim();
    if (!title) { toast('Enter a title', 'warn'); return; }
    const h = { id: uid('hl'), classId: document.getElementById('hlClass').value, by: currentUser().id, title, toolId: document.getElementById('hlTool').value, reading: '', durationMin: Number(document.getElementById('hlDur').value) || 45, due: todayISO(), instructions: document.getElementById('hlInstr').value || 'Complete the activity with a parent.', status: 'assigned' };
    db.learning.homeLearning.unshift(h);
    logAudit(currentUser(), 'homelearning.create', h.id);
    persist(); toast('Home learning assigned', 'ok'); render();
  },
  openHL(el) {
    const h = getDB().learning.homeLearning.find(x => x.id === el.dataset.id);
    const actor = currentUser();
    const kid = childrenOf(actor.id).find(k => k.classId === h.classId);
    const tool = getDB().learning.tools.find(x => x.id === h.toolId);
    modal('🌙 ' + esc(h.title), `
      <div class="row">${chip(classOf(h.classId).name, 'info')}${chip(h.durationMin + ' ' + t('minutes'), 'warn')}${chip('SIMULATED', 'sim')}</div>
      <p class="small muted">${esc(h.instructions)}</p>
      <div class="card"><div class="card-b">
        <div class="row"><div class="avatar lg" style="background:${tool.color}22;color:${tool.color}">${tool.emoji}</div>
        <div><b>${esc(getLang() === 'ur' ? tool.nameUr : tool.name)}</b><div class="small muted">${esc(tool.desc)}</div></div></div>
        <button class="btn primary" style="margin-top:10px" data-act="openTool" data-id="${tool.id}">🚀 ${t('open')}</button>
      </div></div>
      <div class="hr"></div>
      <div class="form-row"><label>${t('parentNote')}</label><textarea id="hlNote" rows="2" placeholder="e.g. Read well, needed help with two words."></textarea></div>
      <div class="row" style="margin-top:12px"><button class="btn green" data-act="finishHL" data-id="${h.id}" data-kid="${kid.id}">✅ ${t('finishSession')}</button></div>
    `);
  },
  finishHL(el) {
    const db = getDB(); const h = db.learning.homeLearning.find(x => x.id === el.dataset.id);
    const kidId = el.dataset.kid;
    db.learning.hlCompletions.unshift({ id: uid('hlc'), sessionId: h.id, studentId: kidId, parentId: currentUser().id, completedAt: todayISO(), minutes: h.durationMin, parentNote: document.getElementById('hlNote').value, tags: [] });
    logAudit(currentUser(), 'homelearning.complete', h.id);
    persist(); closeModal(); confetti(); toast('Session completed ✅', 'ok'); render();
  },
  viewStudent(el) {
    const actor = currentUser();
    const sid = el.dataset.id;
    const s = person(sid);
    const a = (function () {
      const rows = getDB().records.attendance.filter(r => r.studentId === sid);
      const p = rows.filter(r => r.status === 'P').length;
      return { pct: rows.length ? Math.round(p / rows.length * 100) : 0 };
    })();
    modal('👤 ' + esc(getLang() === 'ur' ? s.nameUr : s.name), `
      <div class="row"><div class="avatar lg">${s.emoji}</div><div><b style="font-size:17px">${esc(getLang() === 'ur' ? s.nameUr : s.name)}</b><div class="small muted">${esc(classOf(s.classId).name)} · ${esc(s.house)} house</div></div></div>
      <div class="grid g4" style="margin-top:14px">
        <div class="stat"><div class="k">Attendance</div><div class="v">${a.pct}%</div></div>
        <div class="stat"><div class="k">House</div><div class="v" style="font-size:16px">${esc(s.house)}</div></div>
      </div>
      <div class="hr"></div>
      <div class="locked"><div class="ic">🔒</div><h4>Restricted record</h4><div class="small muted">Personal counselling and private parent–teacher notes are available only to authorised staff, not to the principal account.</div></div>
    `);
  },
  viewChild(el) { go('#/p/children'); },
  toggleConsent(el) {
    const db = getDB(); const actor = currentUser();
    if (actor.role !== 'parent' || !childrenOf(actor.id).some(k => k.id === el.dataset.id)) { toast('Access denied', 'bad'); return; }
    const c = db.safeguarding.consents.find(x => x.studentId === el.dataset.id);
    c[el.dataset.field] = !c[el.dataset.field]; c.updatedAt = todayISO();
    logAudit(actor, 'consent.update', el.dataset.id + ' ' + el.dataset.field);
    persist(); toast('Consent updated', 'ok'); render();
  },
  addLedger() {
    const db = getDB(); const actor = currentUser();
    if (actor.role !== 'principal') { toast('Access denied', 'bad'); return; }
    const l = { id: uid('lg'), date: todayISO(), studentId: document.getElementById('lgStudent').value, type: document.getElementById('lgType').value, amount: Number(document.getElementById('lgAmount').value) || 0, note: document.getElementById('lgNote').value || '—', by: actor.id };
    db.finance.ledger.unshift(l);
    logAudit(actor, 'ledger.add', l.id);
    persist(); toast('Entry added', 'ok'); render();
  },
  printReport(el) {
    const sid = el.dataset.id; const s = person(sid);
    const db = getDB();
    const html = `<div class="print-header"><h1>${esc(db.school.name)}</h1><div class="sub">${esc(db.school.campus)} · ${esc(db.school.year)}</div></div>
      <p><b>Student:</b> ${esc(s.name)} &nbsp; <b>Class:</b> ${esc(classOf(s.classId).name)}</p>
      <table class="tbl"><tr><th>Subject</th><th>2024</th><th>2025</th></tr>
      ${db.school.subjects.map(sub => {
        const r24 = db.records.results.find(x => x.studentId === sid && x.subjectId === sub.id && x.year === '2024');
        const r25 = db.records.results.find(x => x.studentId === sid && x.subjectId === sub.id && x.year === '2025');
        return `<tr><td>${esc(sub.name)}</td><td>${r24 ? r24.score : '—'}</td><td>${r25 ? r25.score : '—'}</td></tr>`;
      }).join('')}</table>
      <div class="print-footer">Generated by NSOS · ${new Date().toLocaleDateString()}</div>`;
    sharePDF(html, `report-${s.name.replace(/\s/g, '-')}`);
  },
  openThread(el) {
    const th = getDB().communication.threads.find(x => x.id === el.dataset.id);
    const actor = currentUser();
    const other = th.between.find(id => id !== actor.id);
    modal('💬 ' + esc(person(other).name), `
      <div>${th.messages.map(m => `<div style="margin:8px 0;padding:8px 10px;border-radius:12px;background:${m.from === actor.id ? '#eef1ff' : '#f6f8ff'}"><div class="small muted">${esc(person(m.from).name)} · ${fmtDate(m.at)}</div>${esc(m.text)}</div>`).join('')}</div>
      <div class="row" style="margin-top:10px"><input id="thMsg" class="btn grow" placeholder="Type a message…"><button class="btn primary" data-act="sendThread" data-id="${th.id}">${t('submit')}</button></div>
      <div class="tiny muted" style="margin-top:8px">${t('simulatedNote')}</div>`);
  },
  sendThread(el) {
    const th = getDB().communication.threads.find(x => x.id === el.dataset.id);
    const v = document.getElementById('thMsg').value.trim(); if (!v) return;
    th.messages.push({ id: uid('m'), from: currentUser().id, at: todayISO(), text: v });
    persist(); closeModal(); toast('Message sent (simulated)', 'ok');
  },
  enterCompetition(el) {
    const db = getDB(); const c = db.dost.competitions.find(x => x.id === el.dataset.id);
    const actor = currentUser();
    if (actor.role !== 'student') return;
    if (c.entries.some(e => e.studentId === actor.id)) { toast('You already entered', 'warn'); return; }
    c.entries.push({ studentId: actor.id, title: 'My entry', at: todayISO() });
    db.dost.points[actor.id] = (db.dost.points[actor.id] || 0) + 5;
    logAudit(actor, 'dost.enter', c.id);
    persist(); confetti(); toast('Entered! +5 points', 'ok'); render();
  },
  waShare(el) { whatsappShare(decodeURIComponent(el.dataset.text || '')); },
};

/* hack to access save() from store — dynamic import is overkill for our small demo */
function persist() {
  // call store's save via module side effect: simplest is JSON round-trip through localStorage
  // We'll just re-save db
  const db = getDB();
  localStorage.setItem('nsos_db_v2', JSON.stringify(db));
}
function await_import_store() {
  return { save: persist };
}

/* ---------- event wiring ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
window.addEventListener('hashchange', render);

/* ---------- init ---------- */
(async function main() {
  await initStore();
  if (!location.hash) {
    const u = currentUser();
    location.hash = u ? '#/' + defaultRoute(u.role) : '#/login';
  }
  render();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();