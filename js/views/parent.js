import { t, getLang } from '../core/i18n.js';
import { getDB } from '../core/store.js';
import { person, classOf, subjectOf, childrenOf } from '../core/permissions.js';
import { esc, fmtDate } from '../core/ui.js';
import { card, stat, chip, bar, avatar } from '../components/cards.js';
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

export function parentHome(actor) {
  const kids = childrenOf(actor.id);
  return {
    title: t('dashboard'), html: `
      <div class="grid auto">
        ${kids.map(k => {
          const a = attendanceSummary(k.id);
          return `<div class="card"><div class="card-b">
            <div class="row">${avatar(k, 'lg')}<div><b>${esc(name(k.id))}</b><div class="small muted">${esc(className(k.classId))}</div></div></div>
            <div class="grid g2" style="margin-top:12px">
              <div><div class="tiny muted">Attendance</div><b>${a.pct}%</b></div>
              <div><div class="tiny muted">Average</div><b>${avgScore(k.id, '2025')}%</b></div>
            </div>
            <button class="btn sm primary block" style="margin-top:12px" data-act="viewChild" data-id="${k.id}">${t('view')}</button>
          </div></div>`;
        }).join('')}
      </div>
      ${card('🔔 Recent announcements', getDB().communication.announcements.slice(0, 3).map(a => `<div style="padding:8px 0;border-bottom:1px solid #f0f3fc"><b>${esc(a.title)}</b><div class="small muted">${esc(a.body)}</div></div>`).join(''))}
    `
  };
}

export function parentChildren(actor) {
  const kids = childrenOf(actor.id);
  return {
    title: t('children'), html: kids.map(k => {
      const a = attendanceSummary(k.id);
      const obs = getDB().development.observations.filter(o => o.studentId === k.id);
      const pf = getDB().development.portfolio.filter(p => p.studentId === k.id);
      return card('👧 ' + esc(name(k.id)) + ' — ' + esc(className(k.classId)), `
        <div class="grid g4">
          ${stat('Attendance', a.pct + '%', '', '#e8f7ee')}
          ${stat('Average', avgScore(k.id, '2025') + '%', '2025', '#eef1ff')}
          ${stat('Observations', obs.length, '', '#fff3e0')}
          ${stat('Portfolio', pf.length, '', '#f3e8ff')}
        </div>
        <div class="hr"></div>
        ${table(['Subject', '2024', '2025'], getDB().school.subjects.map(sub => {
          const r24 = getDB().records.results.find(x => x.studentId === k.id && x.subjectId === sub.id && x.year === '2024');
          const r25 = getDB().records.results.find(x => x.studentId === k.id && x.subjectId === sub.id && x.year === '2025');
          return `<tr><td>${esc(getLang() === 'ur' ? sub.nameUr : sub.name)}</td><td class="num">${r24 ? r24.score : '—'}</td><td class="num">${r25 ? r25.score : '—'}</td></tr>`;
        }))}
      `, {});
    }).join('')
  };
}

export function parentHomeLearning(actor) {
  const kids = childrenOf(actor.id);
  const sessions = getDB().learning.homeLearning.filter(h => kids.some(k => k.classId === h.classId));
  return {
    title: t('homelearning'), html: `
      <div class="small muted">${t('homeSession')} — 1–2 hours. Stay with your child, help gently, and mark the session complete.</div>
      ${card('🌙 Sessions', sessions.map(h => {
        const kid = kids.find(k => k.classId === h.classId);
        const c = getDB().learning.hlCompletions.find(x => x.sessionId === h.id && x.studentId === kid.id);
        return `<div class="between" style="padding:10px 0;border-bottom:1px solid #f0f3fc">
          <div><b>${esc(h.title)}</b><div class="small muted">${esc(name(kid.id))} · ${h.durationMin} ${t('minutes')} · ${t('due')} ${fmtDate(h.due)}</div></div>
          <div class="row">${c ? chip('✅ ' + t('completed'), 'ok') : chip('⏳ ' + t('pending'), 'warn')}
          <button class="btn sm primary" data-act="openHL" data-id="${h.id}">${c ? 'View' : 'Open'}</button></div>
        </div>`;
      }).join('') || `<div class="empty">${t('noData')}</div>`)}
    `
  };
}

export function parentFees(actor) {
  const kids = childrenOf(actor.id);
  const inv = getDB().finance.invoices.filter(i => kids.some(k => k.id === i.studentId));
  const total = inv.reduce((s, i) => s + i.amount, 0);
  const paid = inv.reduce((s, i) => s + i.paid, 0);
  return {
    title: t('fees'), html: `
      <div class="grid auto">
        ${stat('Billed', total, '2 terms', '#eef1ff')}
        ${stat('Paid', paid, 'received', '#e8f7ee')}
        ${stat('Outstanding', total - paid, 'balance', '#fff3e0')}
      </div>
      ${card('💳 Statements ' + chip(t('readOnly'), 'warn'), table(['Child', 'Term', 'Amount', 'Paid', 'Status', 'Due'], inv.map(i => `<tr><td>${esc(name(i.studentId))}</td><td>${esc(i.term)}</td><td class="num">${i.amount}</td><td class="num">${i.paid}</td><td>${i.status === 'paid' ? chip('Paid', 'ok') : i.status === 'partial' ? chip('Partial', 'warn') : chip('Unpaid', 'bad')}</td><td>${fmtDate(i.due)}</td></tr>`)))}
      <div class="small muted">Online payment is ${t('simulatedNote').toLowerCase()}. Contact the school office for payment queries.</div>
    `
  };
}

export function parentMessages(actor) {
  const th = getDB().communication.threads.filter(x => x.between.includes(actor.id));
  return {
    title: t('messages'), html: `
      ${card('📢 Announcements', getDB().communication.announcements.map(a => `<div style="padding:8px 0;border-bottom:1px solid #f0f3fc"><b>${esc(a.title)}</b><div class="small muted">${esc(a.body)}</div></div>`).join(''))}
      ${card('💬 Teacher messages', th.length ? th.map(x => `<div class="between" style="padding:8px 0;border-bottom:1px solid #f0f3fc"><div><b>${esc(name(x.between.find(id => id !== actor.id)))}</b><div class="small muted">${esc(x.messages[x.messages.length - 1].text)}</div></div><button class="btn sm" data-act="openThread" data-id="${x.id}">${t('open')}</button></div>`).join('') : `<div class="empty">${t('noData')}</div>`)}
    `
  };
}

export function parentConsents(actor) {
  const kids = childrenOf(actor.id);
  return {
    title: t('consents'), html: `
      <div class="small muted">You control how your child's information is used. Changes are recorded in the audit trail.</div>
      ${kids.map(k => {
        const c = getDB().safeguarding.consents.find(x => x.studentId === k.id) || { studentId: k.id, photoUse: false, allianceShare: false, ariaResearch: false };
        return card('🔐 ' + esc(name(k.id)), `
          <div class="between" style="padding:8px 0"><div><b>Photo & media use</b><div class="small muted">School events, newsletters</div></div><button class="btn sm ${c.photoUse ? 'green' : ''}" data-act="toggleConsent" data-id="${k.id}" data-field="photoUse">${c.photoUse ? 'Allowed' : 'Blocked'}</button></div>
          <div class="between" style="padding:8px 0"><div><b>Programmes sharing</b><div class="small muted">Intra-school competitions and achievements</div></div><button class="btn sm ${c.allianceShare ? 'green' : ''}" data-act="toggleConsent" data-id="${k.id}" data-field="allianceShare">${c.allianceShare ? 'Allowed' : 'Blocked'}</button></div>
          <div class="between" style="padding:8px 0"><div><b>Research participation</b><div class="small muted">Aggregated research studies</div></div><button class="btn sm ${c.ariaResearch ? 'green' : ''}" data-act="toggleConsent" data-id="${k.id}" data-field="ariaResearch">${c.ariaResearch ? 'Allowed' : 'Blocked'}</button></div>
        `);
      }).join('')}
    `
  };
}