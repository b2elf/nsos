import { t, getLang } from '../core/i18n.js';
import { getDB } from '../core/store.js';
import { person, classOf, subjectOf, students } from '../core/permissions.js';
import { esc, fmtDate, todayISO } from '../core/ui.js';
import { card, stat, chip, bar, avatar } from '../components/cards.js';
import { table } from '../components/table.js';

const name = id => { const p = person(id); return p ? (getLang() === 'ur' ? p.nameUr : p.name) : '—'; };
const subjectName = id => { const s = subjectOf(id); return s ? (getLang() === 'ur' ? s.nameUr : s.name) : '—'; };
const className = id => { const c = classOf(id); return c ? c.name : '—'; };

function attendanceSummary(studentId) {
  const rows = getDB().records.attendance.filter(a => a.studentId === studentId);
  const p = rows.filter(r => r.status === 'P').length;
  const a = rows.filter(r => r.status === 'A').length;
  return { pct: rows.length ? Math.round((p / rows.length) * 100) : 0, p, a, total: rows.length };
}

function avgScore(studentId, year) {
  const rows = getDB().records.results.filter(r => r.studentId === studentId && r.year === year);
  return rows.length ? Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length) : 0;
}

export function studentToday(actor) {
  const cls = classOf(actor.classId);
  const pending = getDB().records.submissions.filter(s => s.studentId === actor.id && s.status === 'pending');
  const hl = getDB().learning.homeLearning.filter(h => h.classId === actor.classId);
  const done = getDB().learning.hlCompletions.filter(c => c.studentId === actor.id);
  const att = attendanceSummary(actor.id);
  const points = getDB().dost.points[actor.id] || 0;

  return {
    title: t('today'), html: `
      <div class="grid auto">
        ${stat('Attendance', att.pct + '%', `${att.total} school days`, '#e8f7ee')}
        ${stat('Points', points, 'coCurri Dost', '#fff3e0')}
        ${stat('Pending', pending.length, 'assignments', '#eef1ff')}
        ${stat('Home sessions', done.length + '/' + hl.length, 'completed', '#f3e8ff')}
      </div>
      ${card('✍️ Pending work', pending.length ? pending.map(s => {
        const a = getDB().records.assignments.find(x => x.id === s.assignmentId);
        return `<div class="between" style="padding:8px 0;border-bottom:1px solid #f0f3fc">
          <div><b>${esc(a ? a.title : 'Task')}</b><div class="small muted">${esc(subjectName(a ? a.subjectId : ''))} · ${t('due')} ${fmtDate(a ? a.due : '')}</div></div>
          <button class="btn sm primary" data-act="submitAssignment" data-id="${s.id}">${t('submit')}</button>
        </div>`;
      }).join('') : `<div class="empty">🎉 All caught up!</div>`)}
      <div class="grid g2">
        ${card('🌙 Home learning', hl.length ? hl.map(h => {
          const c = getDB().learning.hlCompletions.find(x => x.sessionId === h.id && x.studentId === actor.id);
          return `<div class="between" style="padding:8px 0;border-bottom:1px solid #f0f3fc">
            <div><b>${esc(h.title)}</b><div class="small muted">${t('due')} ${fmtDate(h.due)} · ${h.durationMin} ${t('minutes')}</div></div>
            ${c ? chip('✅ ' + t('completed'), 'ok') : chip('⏳ ' + t('pending'), 'warn')}
          </div>`;
        }).join('') : `<div class="empty">${t('noData')}</div>`)}
        ${card('🧪 Micro-tools', `<div class="grid auto">${getDB().learning.tools.map(tool => `
          <button class="persona" data-act="openTool" data-id="${tool.id}" style="padding:10px">
            <div class="av" style="background:${tool.color}22;color:${tool.color}">${tool.emoji}</div>
            <div><b>${esc(getLang() === 'ur' ? tool.nameUr : tool.name)}</b><span>${esc(tool.desc)}</span></div>
          </button>`).join('')}</div>`)}
      </div>`
  };
}

export function studentLearn(actor) {
  const res = getDB().records.resources.filter(r => r.classId === actor.classId);
  return {
    title: t('learn'), html: `<div class="grid auto">${res.map(r => `
      <div class="card"><div class="card-b">
        <div class="row"><div class="avatar lg" style="background:#eef1ff">${r.emoji}</div><div><b>${esc(r.title)}</b><div class="small muted">${esc(subjectName(r.subjectId))} · ${r.mins} min · ${r.type}</div></div></div>
        <div style="margin-top:12px"><button class="btn sm primary" data-act="openResource" data-id="${r.id}">▶ ${t('open')}</button></div>
      </div></div>`).join('')}
    </div>`
  };
}

export function studentAssignments(actor) {
  const mine = getDB().records.submissions.filter(s => s.studentId === actor.id);
  return {
    title: t('assignments'), html: card('✍️ My assignments', table(['Assignment', 'Subject', 'Due', 'Status', 'Score'], mine.map(s => {
      const a = getDB().records.assignments.find(x => x.id === s.assignmentId);
      return `<tr>
        <td><b>${esc(a ? a.title : '—')}</b></td>
        <td>${esc(subjectName(a ? a.subjectId : ''))}</td>
        <td>${fmtDate(a ? a.due : '')}</td>
        <td>${s.status === 'submitted' ? chip('✅ ' + t('completed'), 'ok') : chip('⏳ ' + t('pending'), 'warn')}</td>
        <td class="num">${s.score ?? '—'}</td>
      </tr>`;
    })))
  };
}

export function studentResults(actor) {
  const subs = getDB().school.subjects;
  const rows = subs.map(sub => {
    const a = getDB().records.results.find(x => x.studentId === actor.id && x.subjectId === sub.id && x.year === '2024');
    const b = getDB().records.results.find(x => x.studentId === actor.id && x.subjectId === sub.id && x.year === '2025');
    const delta = b && a ? b.score - a.score : 0;
    return `<tr>
      <td><b>${esc(getLang() === 'ur' ? sub.nameUr : sub.name)}</b></td>
      <td class="num">${a ? a.score : '—'}</td>
      <td class="num">${b ? b.score : '—'}</td>
      <td class="num">${delta > 0 ? '+' : ''}${delta}</td>
      <td style="min-width:130px">${bar(b ? b.score : 0, sub.color)}</td>
    </tr>`;
  });
  return {
    title: t('results'), html: `
      <div class="grid auto">
        ${stat('Overall 2025', avgScore(actor.id, '2025') + '%', 'average across subjects', '#eef1ff')}
        ${stat('Overall 2024', avgScore(actor.id, '2024') + '%', 'previous year', '#f3e8ff')}
        ${stat('Attendance', attendanceSummary(actor.id).pct + '%', 'this term', '#e8f7ee')}
      </div>
      ${card('📊 Subject-wise results', table(['Subject', '2024', '2025', 'Change', 'Progress'], rows))}
      ${card('💛 Remember', `<div class="small muted">Examination scores are only one source of evidence about your learning. Your curiosity, projects, kindness and persistence matter too — see your <a href="#/s/portfolio" style="color:var(--brand);font-weight:700">portfolio</a>.</div>`)}
    `
  };
}

export function studentPortfolio(actor) {
  const obs = getDB().development.observations.filter(o => o.studentId === actor.id);
  const pf = getDB().development.portfolio.filter(p => p.studentId === actor.id);
  const ach = getDB().development.achievements.filter(a => a.studentId === actor.id);
  const comp = getDB().development.competencies.filter(c => c.studentId === actor.id);
  return {
    title: t('portfolio'), html: `
      <div class="grid auto">
        ${ach.map(a => stat(a.title, a.emoji, fmtDate(a.date), '#fff3e0')).join('') || stat('Badges', 0, 'earn your first badge', '#fff3e0')}
      </div>
      <div class="grid g2">
        ${card('👀 Teacher observations', obs.length ? obs.map(o => `<div style="padding:8px 0;border-bottom:1px solid #f0f3fc"><div class="row">${chip(o.tag, 'info')}<span class="small muted">${fmtDate(o.date)} · ${esc(name(o.by))}</span></div><div>${esc(o.text)}</div></div>`).join('') : `<div class="empty">${t('noData')}</div>`)}
        ${card('🎨 Portfolio', pf.length ? `<div class="grid auto">${pf.map(p => `<div class="card"><div class="card-b"><div class="avatar lg" style="background:#eef1ff">${p.emoji}</div><b>${esc(p.title)}</b><div class="small muted">${esc(p.type)} · ${fmtDate(p.date)}</div></div></div>`).join('')}</div>` : `<div class="empty">${t('noData')}</div>`)}
      </div>
      ${card('🧠 Competencies', comp.length ? comp.map(c => `<div class="between" style="padding:6px 0"><span>${esc(c.name)}</span><div style="width:180px">${bar(c.level * 25)}</div></div>`).join('') : `<div class="empty">${t('noData')}</div>`)}
    `
  };
}

export function studentLibrary(actor) {
  const issued = getDB().operations.library.issues.filter(i => i.studentId === actor.id && !i.returnedAt);
  const history = getDB().operations.library.issues.filter(i => i.studentId === actor.id);
  return {
    title: t('library'), html: `
      <div class="grid auto">
        ${stat('Borrowed', issued.length, 'currently out', '#eef1ff')}
        ${stat('History', history.length, 'total issues', '#e8f7ee')}
      </div>
      ${card('📚 Currently borrowed', table(['Book', 'Due', 'Status'], issued.map(i => {
        const b = getDB().operations.library.books.find(x => x.id === i.bookId);
        const overdue = new Date(i.due) < new Date();
        return `<tr><td><b>${esc(b ? (getLang() === 'ur' ? b.titleUr : b.title) : '—')}</b></td><td>${fmtDate(i.due)}</td><td>${overdue ? chip('Overdue', 'bad') : chip('OK', 'ok')}</td></tr>`;
      })))}
    `
  };
}

export function studentDost(actor) {
  const pts = getDB().dost.points;
  const ranked = Object.entries(pts).sort((a, b) => b[1] - a[1]);
  const myRank = ranked.findIndex(([id]) => id === actor.id) + 1;
  return {
    title: t('dost'), html: `
      <div class="grid auto">
        ${stat('Your points', pts[actor.id] || 0, getDB().dost.season, '#fff3e0')}
        ${stat('Your rank', myRank ? '#' + myRank : '—', 'out of ' + ranked.length, '#eef1ff')}
        ${stat('Competitions', getDB().dost.competitions.length, 'this month', '#f3e8ff')}
      </div>
      ${card('🏆 Leaderboard', table(['#', 'Student', 'Class', 'Points'], ranked.map(([id, p], i) => {
        const s = person(id);
        return `<tr><td class="num">${i + 1}</td><td>${s ? avatar(s, 'sm') + ' ' + esc(name(id)) : '—'}</td><td>${s ? esc(className(s.classId)) : '—'}</td><td class="num"><b>${p}</b></td></tr>`;
      })))}
      ${card('🎨 This month\'s challenges', `<div class="grid auto">${getDB().dost.competitions.map(c => `
        <div class="card"><div class="card-b">
          <div class="row"><div class="avatar lg" style="background:#eef1ff">${c.emoji}</div><div><b>${esc(c.title)}</b><div class="small muted">${esc(c.desc)}</div></div></div>
          <div class="row" style="margin-top:10px">${chip(c.type, 'info')}${chip('Closes ' + fmtDate(c.closes), 'warn')}</div>
          <div class="small muted" style="margin-top:8px">${c.entries.length} entries</div>
          <button class="btn sm primary" style="margin-top:10px" data-act="enterCompetition" data-id="${c.id}">✍️ ${t('enter')}</button>
        </div></div>`).join('')}</div>`)}
      ${card('🎖️ Badges', `<div class="row">${getDB().dost.badges.map(b => `<span class="pill">${b.emoji} ${esc(b.name)} · ${esc(name(b.to))}</span>`).join('')}</div>`)}
    `
  };
}