import { t, getLang } from '../core/i18n.js';
import { getDB, save } from '../core/store.js';
import { person, classOf, subjectOf, students, teachers, parents } from '../core/permissions.js';
import { esc, fmtDate, todayISO, uid } from '../core/ui.js';
import { logAudit } from '../core/audit.js';
import { card, stat, chip, bar, avatar, lockedBox } from '../components/cards.js';
import { table } from '../components/table.js';

const name = id => { const p = person(id); return p ? (getLang() === 'ur' ? p.nameUr : p.name) : '—'; };
const className = id => { const c = classOf(id); return c ? c.name : '—'; };
const subjectName = id => { const s = subjectOf(id); return s ? (getLang() === 'ur' ? s.nameUr : s.name) : '—'; };

function attendanceSummary(studentId) {
  const rows = getDB().records.attendance.filter(a => a.studentId === studentId);
  const p = rows.filter(r => r.status === 'P').length;
  return { pct: rows.length ? Math.round((p / rows.length) * 100) : 0 };
}
function avgScore(studentId, year) {
  const rows = getDB().records.results.filter(r => r.studentId === studentId && r.year === year);
  return rows.length ? Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length) : 0;
}

export function adminOverview(actor) {
  const ss = students();
  const avgAtt = ss.length ? Math.round(ss.reduce((a, s) => a + attendanceSummary(s.id).pct, 0) / ss.length) : 0;
  const totalInv = getDB().finance.invoices.reduce((s, i) => s + i.amount, 0);
  const paidInv = getDB().finance.invoices.reduce((s, i) => s + i.paid, 0);
  return {
    title: t('overview'), html: `
      <div class="grid auto">
        ${stat('Students', ss.length, 'active', '#eef1ff')}
        ${stat('Staff', teachers().length + 1, 'teachers & principal', '#e8f7ee')}
        ${stat('Attendance', avgAtt + '%', 'school average', '#fff3e0')}
        ${stat('Fee collection', Math.round(totalInv ? paidInv / totalInv * 100 : 0) + '%', 'of billed', '#f3e8ff')}
      </div>
      <div class="grid g2">
        ${card('🏫 Classes', table(['Class', 'Teacher', 'Students', 'Room'], getDB().school.classes.map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(name(c.teacherId))}</td><td class="num">${ss.filter(s => s.classId === c.id).length}</td><td>${esc(c.room)}</td></tr>`)))}
        ${card('📊 Recent audit', table(['When', 'Actor', 'Action'], getDB().audit.slice(0, 6).map(a => `<tr><td>${fmtDate(a.at)}</td><td>${esc(name(a.actor))}</td><td><code class="small">${esc(a.action)}</code></td></tr>`)))}
      </div>
    `
  };
}

export function adminPeople(actor) {
  const ss = students(); const st = teachers(); const pa = parents();
  return {
    title: t('people'), html: `
      ${card('🧒 Students', table(['Student', 'Class', 'Guardian', 'House', 'Status'], ss.map(s => `<tr><td>${avatar(s, 'sm')} <b>${esc(name(s.id))}</b></td><td>${esc(className(s.classId))}</td><td>${esc(name(s.guardianIds[0]))}</td><td>${esc(s.house)}</td><td>${chip(s.status, 'ok')}</td></tr>`)))}
      ${card('👩‍🏫 Staff', table(['Name', 'Role', 'Email'], [...st, person('u_admin')].map(p => `<tr><td>${avatar(p, 'sm')} <b>${esc(name(p.id))}</b></td><td>${esc(p.title)}</td><td class="small muted">${esc(p.email)}</td></tr>`)))}
      ${card('👨‍👩‍👧 Parents', table(['Name', 'Children', 'Phone'], pa.map(p => `<tr><td>${avatar(p, 'sm')} <b>${esc(name(p.id))}</b></td><td>${getDB().people.filter(x => x.role === 'student' && (x.guardianIds || []).includes(p.id)).map(c => esc(name(c.id))).join(', ') || '—'}</td><td class="small muted">${esc(p.phone)}</td></tr>`)))}
    `
  };
}

export function adminAcademics(actor) {
  return {
    title: t('academics'), html: `
      ${card('📚 Subjects', table(['Subject', 'Urdu', 'Color'], getDB().school.subjects.map(s => `<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.nameUr)}</td><td><span class="pill" style="background:${s.color}22;color:${s.color}">${esc(s.name)}</span></td></tr>`)))}
      ${card('🏫 Classes & curriculum coverage', table(['Class', 'Grade', 'Teacher', 'Coverage'], getDB().school.classes.map(c => {
        const pct = 60 + (c.id.charCodeAt(1) % 25);
        return `<tr><td><b>${esc(c.name)}</b></td><td>${c.grade}</td><td>${esc(name(c.teacherId))}</td><td style="min-width:140px">${bar(pct)}<span class="tiny muted">${pct}%</span></td></tr>`;
      })))}
    `
  };
}

export function adminTimetable(actor) {
  return {
    title: t('timetable'), html: getDB().school.classes.map(c => {
      const tt = getDB().school.timetable[c.id] || [];
      return card('🗓️ ' + esc(c.name), table(['Day', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6'], tt.map(d => `<tr><td><b>${d.day}</b></td>${d.periods.map(p => `<td>${esc(subjectName(p.subjectId))}</td>`).join('')}</tr>`)));
    }).join('')
  };
}

export function adminAttendance(actor) {
  const ss = students();
  const byClass = getDB().school.classes.map(c => {
    const cs = ss.filter(s => s.classId === c.id);
    const pct = cs.length ? Math.round(cs.reduce((a, s) => a + attendanceSummary(s.id).pct, 0) / cs.length) : 0;
    return `<div class="between" style="padding:8px 0"><div><b>${esc(c.name)}</b></div><div style="width:220px">${bar(pct)}</div><div class="num small">${pct}%</div></div>`;
  }).join('');
  return {
    title: t('attendance'), html: `
      ${card('✅ School-wide attendance', byClass)}
      ${card('📅 Recent absences', table(['Date', 'Student', 'Class', 'Reason'], getDB().records.attendance.filter(a => a.status === 'A').slice(0, 12).map(a => {
        const s = person(a.studentId);
        return `<tr><td>${fmtDate(a.date)}</td><td>${esc(name(a.studentId))}</td><td>${esc(className(s ? s.classId : ''))}</td><td>${esc(a.reason || '—')}</td></tr>`;
      })))}
    `
  };
}

export function adminFinance(actor) {
  const total = getDB().finance.invoices.reduce((s, i) => s + i.amount, 0);
  const paid = getDB().finance.invoices.reduce((s, i) => s + i.paid, 0);
  return {
    title: t('finance'), html: `
      <div class="grid auto">
        ${stat('Billed', total, 'all students', '#eef1ff')}
        ${stat('Collected', paid, 'received', '#e8f7ee')}
        ${stat('Outstanding', total - paid, 'balance', '#fff3e0')}
      </div>
      ${card('💰 Ledger', table(['Date', 'Student', 'Type', 'Amount', 'Note', 'By'], getDB().finance.ledger.map(l => `<tr><td>${fmtDate(l.date)}</td><td>${esc(name(l.studentId))}</td><td>${chip(l.type, l.type === 'payment' ? 'ok' : 'warn')}</td><td class="num">${l.amount}</td><td>${esc(l.note)}</td><td>${esc(name(l.by))}</td></tr>`)))}
      ${card('➕ Add ledger entry', `<div class="grid g2">
        <div class="form-row"><label>Student</label><select id="lgStudent">${students().map(s => `<option value="${s.id}">${esc(name(s.id))}</option>`).join('')}</select></div>
        <div class="form-row"><label>Type</label><select id="lgType"><option value="payment">Payment</option><option value="discount">Discount</option><option value="adjustment">Adjustment</option></select></div>
        <div class="form-row"><label>Amount</label><input id="lgAmount" type="number" value="1000"></div>
        <div class="form-row"><label>Note</label><input id="lgNote" placeholder="e.g. Term 1 — cash"></div>
      </div><button class="btn primary" style="margin-top:12px" data-act="addLedger">${t('add')}</button>`)}
    `
  };
}

export function adminOperations(actor) {
  const lib = getDB().operations.library;
  const tr = getDB().operations.transport;
  const h = getDB().operations.health;
  const ev = getDB().operations.events;
  return {
    title: t('operations'), html: `
      <div class="grid auto">
        ${stat('Books', lib.books.length, 'in catalogue', '#eef1ff')}
        ${stat('Issues', lib.issues.filter(i => !i.returnedAt).length, 'out now', '#e8f7ee')}
        ${stat('Routes', tr.routes.length, 'transport', '#fff3e0')}
        ${stat('Sick bay', h.visits.length, 'visits', '#f3e8ff')}
        ${stat('Events', ev.length, 'scheduled', '#eaf4ff')}
      </div>
      ${card('📚 Library catalogue', table(['Title', 'Author', 'Category', 'Copies'], lib.books.map(b => `<tr><td><b>${esc(b.title)}</b></td><td>${esc(b.author)}</td><td>${esc(b.category)}</td><td class="num">${b.copies}</td></tr>`)))}
      ${card('🚌 Transport routes', table(['Route', 'Vehicle', 'Driver', 'Stops'], tr.routes.map(r => `<tr><td><b>${esc(r.name)}</b></td><td>${esc(r.vehicle)}</td><td>${esc(r.driver)}</td><td class="num">${r.stops.length}</td></tr>`)))}
      ${card('🏥 Recent sick bay visits', table(['Date', 'Student', 'Complaint', 'Outcome'], h.visits.slice(0, 8).map(v => `<tr><td>${fmtDate(v.date)}</td><td>${esc(name(v.studentId))}</td><td>${esc(v.complaint)}</td><td>${esc(v.outcome)}</td></tr>`)))}
      ${card('🎉 Upcoming events', table(['Date', 'Event', 'Audience', 'Venue'], ev.slice(0, 8).map(e => `<tr><td>${fmtDate(e.date)}</td><td><b>${esc(e.title)}</b></td><td>${esc(e.audience)}</td><td>${esc(e.venue)}</td></tr>`)))}
    `
  };
}

export function adminProgrammes(actor) {
  return {
    title: t('programmes'), html: `
      ${card('🏆 coCurri Dost — ' + esc(getDB().dost.season), `<div class="grid auto">${getDB().dost.competitions.map(c => `
        <div class="card"><div class="card-b">
          <div class="row"><div class="avatar lg" style="background:#eef1ff">${c.emoji}</div><div><b>${esc(c.title)}</b><div class="small muted">${esc(c.desc)}</div></div></div>
          <div class="row" style="margin-top:10px">${chip(c.type, 'info')}${chip('Closes ' + fmtDate(c.closes), 'warn')}</div>
          <div class="small muted" style="margin-top:8px">${c.entries.length} entries</div>
          <div style="margin-top:8px">${c.entries.map(e => `<span class="tag">${esc(name(e.studentId))} — ${esc(e.title)}</span>`).join('') || '<span class="tiny muted">No entries yet</span>'}</div>
        </div></div>`).join('')}</div>`)}
      ${card('📊 Leaderboard', table(['#', 'Student', 'Class', 'Points'], Object.entries(getDB().dost.points).sort((a, b) => b[1] - a[1]).map(([id, p], i) => `<tr><td class="num">${i + 1}</td><td>${esc(name(id))}</td><td>${esc(className((person(id) || {}).classId || ''))}</td><td class="num"><b>${p}</b></td></tr>`)))}
    `
  };
}

export function adminReports(actor) {
  return {
    title: t('reports'), html: `
      ${card('📈 School indicators', `<div class="grid auto">
        ${stat('Retention', 96, 'students continuing', '#e8f7ee')}
        ${stat('Avg attendance', Math.round(students().reduce((a, s) => a + attendanceSummary(s.id).pct, 0) / students().length) + '%', 'this term', '#eef1ff')}
        ${stat('Avg score', Math.round(students().reduce((a, s) => a + avgScore(s.id, '2025'), 0) / students().length) + '%', '2025', '#fff3e0')}
      </div>`)}
      ${card('🧾 Report cards', table(['Student', 'Class', 'Average', 'Attendance', ''], students().map(s => {
        const a = attendanceSummary(s.id);
        return `<tr><td>${esc(name(s.id))}</td><td>${esc(className(s.classId))}</td><td class="num">${avgScore(s.id, '2025')}%</td><td>${a.pct}%</td><td><button class="btn sm" data-act="printReport" data-id="${s.id}">🖨️ ${t('print')}</button></td></tr>`;
      })))}
    `
  };
}

export function adminAudit(actor) {
  return {
    title: t('audit'), html: card('🧾 Audit trail', table(['When', 'Actor', 'Action', 'Detail'], getDB().audit.map(a => `<tr><td>${fmtDate(a.at)}</td><td>${esc(name(a.actor))}</td><td><code class="small">${esc(a.action)}</code></td><td class="small muted">${esc(a.detail)}</td></tr>`)))
  };
}

export function adminConsents(actor) {
  return {
    title: t('consents'), html: `
      ${card('🔐 Consent matrix', table(['Student', 'Photo', 'Programmes', 'Research', 'Updated'], getDB().safeguarding.consents.map(c => `<tr><td>${esc(name(c.studentId))}</td><td>${c.photoUse ? chip('Yes', 'ok') : chip('No', 'bad')}</td><td>${c.allianceShare ? chip('Yes', 'ok') : chip('No', 'bad')}</td><td>${c.ariaResearch ? chip('Yes', 'ok') : chip('No', 'bad')}</td><td>${fmtDate(c.updatedAt)}</td></tr>`)))}
      <div class="small muted">Restricted records (counselling, private parent–teacher notes) are not shown here even to the principal, by design.</div>
    `
  };
}