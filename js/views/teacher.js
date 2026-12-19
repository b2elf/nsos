import { t, getLang } from '../core/i18n.js';
import { getDB } from '../core/store.js';
import { person, classOf, subjectOf, students, teacherClassIds, canSeeStudent } from '../core/permissions.js';
import { esc, fmtDate, todayISO } from '../core/ui.js';
import { card, stat, chip, bar, avatar, lockedBox } from '../components/cards.js';
import { table } from '../components/table.js';

const name = id => { const p = person(id); return p ? (getLang() === 'ur' ? p.nameUr : p.name) : '—'; };
const subjectName = id => { const s = subjectOf(id); return s ? (getLang() === 'ur' ? s.nameUr : s.name) : '—'; };
const className = id => { const c = classOf(id); return c ? c.name : '—'; };

function attendanceSummary(studentId) {
  const rows = getDB().records.attendance.filter(a => a.studentId === studentId);
  const p = rows.filter(r => r.status === 'P').length;
  return { pct: rows.length ? Math.round((p / rows.length) * 100) : 0 };
}
function avgScore(studentId, year) {
  const rows = getDB().records.results.filter(r => r.studentId === studentId && r.year === year);
  return rows.length ? Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length) : 0;
}

export function teacherToday(actor) {
  const cids = teacherClassIds(actor);
  const myStudents = students().filter(s => cids.includes(s.classId));
  const pendingSubs = getDB().records.submissions.filter(s => s.status === 'pending' && myStudents.some(x => x.id === s.studentId));
  const hl = getDB().learning.homeLearning.filter(h => cids.includes(h.classId));
  return {
    title: t('today'), html: `
      <div class="grid auto">
        ${stat('My classes', cids.length, 'assigned to you', '#eef1ff')}
        ${stat('My students', myStudents.length, 'across classes', '#e8f7ee')}
        ${stat('To review', pendingSubs.length, 'pending submissions', '#fff3e0')}
        ${stat('Home sessions', hl.length, 'active', '#f3e8ff')}
      </div>
      <div class="grid g2">
        ${card('🏫 My classes', cids.map(id => {
          const c = classOf(id); const n = students().filter(s => s.classId === id).length;
          return `<div class="between" style="padding:8px 0;border-bottom:1px solid #f0f3fc"><div><b>${esc(c.name)}</b><div class="small muted">${n} students · ${esc(c.room)}</div></div><a class="btn sm" href="#/t/classes">${t('view')}</a></div>`;
        }).join(''))}
        ${card('📝 Pending submissions', pendingSubs.slice(0, 6).map(s => {
          const a = getDB().records.assignments.find(x => x.id === s.assignmentId); const st = person(s.studentId);
          return `<div class="between" style="padding:8px 0;border-bottom:1px solid #f0f3fc"><div><b>${esc(st ? st.name : '—')}</b><div class="small muted">${esc(a ? a.title : '')}</div></div><button class="btn sm green" data-act="gradeSubmission" data-id="${s.id}">Grade</button></div>`;
        }).join('') || `<div class="empty">🎉 Nothing pending</div>`)}
      </div>
    `
  };
}

export function teacherClasses(actor) {
  const cids = teacherClassIds(actor);
  return {
    title: t('classes'), html: cids.map(id => {
      const c = classOf(id); const ss = students().filter(s => s.classId === id);
      return card('🏫 ' + esc(c.name), table(['Student', 'Guardian', 'Attendance', 'Overall'], ss.map(s => {
        const a = attendanceSummary(s.id);
        return `<tr><td>${avatar(s, 'sm')} <b>${esc(name(s.id))}</b></td><td>${esc(name(s.guardianIds[0]))}</td><td>${a.pct}%</td><td class="num">${avgScore(s.id, '2025')}%</td></tr>`;
      })), { right: chip(ss.length + ' students', 'info') });
    }).join('')
  };
}

export function teacherAttendance(actor) {
  const cids = teacherClassIds(actor);
  const cid = cids[0];
  const ss = students().filter(s => s.classId === cid);
  const date = todayISO();
  const existing = getDB().records.attendance.filter(a => a.date === date && ss.some(s => s.id === a.studentId));
  return {
    title: t('attendance'), html: card('✅ ' + t('markAttendance') + ' — ' + esc(className(cid)) + ' · ' + fmtDate(date),
      table(['Student', 'Status', 'Reason'], ss.map(s => {
        const rec = existing.find(e => e.studentId === s.id);
        const st = rec ? rec.status : 'P';
        return `<tr><td>${avatar(s, 'sm')} <b>${esc(name(s.id))}</b></td>
          <td><select data-att="${s.id}" class="btn sm">${[['P', 'Present'], ['A', 'Absent'], ['L', 'Late'], ['E', 'Early']].map(([v, l]) => `<option value="${v}" ${st === v ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
          <td class="small muted">${rec ? esc(rec.reason || '—') : '—'}</td></tr>`;
      })), { right: `<button class="btn sm primary" data-act="saveAttendance" data-id="${cid}">${t('save')}</button>` })
  };
}

export function teacherAssignments(actor) {
  const cids = teacherClassIds(actor);
  const mine = getDB().records.assignments.filter(a => cids.includes(a.classId));
  return {
    title: t('assignments'), html: `
      ${card('✍️ Assignments', table(['Title', 'Class', 'Subject', 'Due', 'Submitted'], mine.map(a => {
        const subs = getDB().records.submissions.filter(s => s.assignmentId === a.id);
        const done = subs.filter(s => s.status === 'submitted').length;
        return `<tr><td><b>${esc(a.title)}</b></td><td>${esc(className(a.classId))}</td><td>${esc(subjectName(a.subjectId))}</td><td>${fmtDate(a.due)}</td><td class="num">${done}/${subs.length}</td></tr>`;
      })))}
      ${card('➕ Create assignment', `<div class="grid g2">
        <div class="form-row"><label>Title</label><input id="asTitle" placeholder="e.g. Fractions worksheet"></div>
        <div class="form-row"><label>Class</label><select id="asClass">${getDB().school.classes.filter(c => cids.includes(c.id)).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
        <div class="form-row"><label>Subject</label><select id="asSubject">${getDB().school.subjects.map(s => `<option value="${s.id}">${esc(getLang() === 'ur' ? s.nameUr : s.name)}</option>`).join('')}</select></div>
        <div class="form-row"><label>Due</label><input id="asDue" type="date" value="${todayISO()}"></div>
      </div><button class="btn primary" style="margin-top:12px" data-act="createAssignment">${t('create')}</button>`)}
    `
  };
}

export function teacherStudents(actor) {
  const cids = teacherClassIds(actor);
  const ss = students().filter(s => cids.includes(s.classId));
  return {
    title: t('students'), html: card('👥 My students', table(['Student', 'Class', 'Attendance', 'Overall', ''], ss.map(s => {
      const a = attendanceSummary(s.id);
      return `<tr><td>${avatar(s, 'sm')} <b>${esc(name(s.id))}</b></td><td>${esc(className(s.classId))}</td><td>${a.pct}%</td><td class="num">${avgScore(s.id, '2025')}%</td><td><button class="btn sm" data-act="viewStudent" data-id="${s.id}">${t('view')}</button></td></tr>`;
    })))
  };
}

export function teacherHomeLearning(actor) {
  const cids = teacherClassIds(actor);
  const hl = getDB().learning.homeLearning.filter(h => cids.includes(h.classId));
  return {
    title: t('homelearning'), html: `
      ${card('🌙 Sessions', table(['Title', 'Class', 'Tool', 'Due', 'Completed'], hl.map(h => {
        const done = getDB().learning.hlCompletions.filter(c => c.sessionId === h.id).length;
        const total = students().filter(s => s.classId === h.classId).length;
        return `<tr><td><b>${esc(h.title)}</b></td><td>${esc(className(h.classId))}</td><td>${esc((getDB().learning.tools.find(x => x.id === h.toolId) || {}).name || '—')}</td><td>${fmtDate(h.due)}</td><td class="num">${done}/${total}</td></tr>`;
      })))}
      ${card('➕ Assign home learning', `<div class="grid g2">
        <div class="form-row"><label>Title</label><input id="hlTitle" placeholder="e.g. Urdu Word Garden — 30 min"></div>
        <div class="form-row"><label>Class</label><select id="hlClass">${getDB().school.classes.filter(c => cids.includes(c.id)).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
        <div class="form-row"><label>Tool</label><select id="hlTool">${getDB().learning.tools.map(tool => `<option value="${tool.id}">${tool.emoji} ${esc(getLang() === 'ur' ? tool.nameUr : tool.name)}</option>`).join('')}</select></div>
        <div class="form-row"><label>Duration (min)</label><input id="hlDur" type="number" value="45"></div>
        <div class="form-row" style="grid-column:1/-1"><label>Instructions</label><textarea id="hlInstr" rows="2"></textarea></div>
      </div><button class="btn primary" style="margin-top:12px" data-act="createHL">${t('create')}</button>`)}
    `
  };
}

export function teacherCommunication(actor) {
  const th = getDB().communication.threads.filter(x => x.between.includes(actor.id));
  return {
    title: t('communication'), html: `
      ${card('📢 Announcements', getDB().communication.announcements.map(a => `<div style="padding:10px 0;border-bottom:1px solid #f0f3fc"><div class="row">${chip(a.audience, 'info')}<span class="small muted">${fmtDate(a.at)} · ${esc(name(a.by))}</span></div><b>${esc(a.title)}</b><div class="small muted">${esc(a.body)}</div></div>`).join(''))}
      ${card('💬 Threads', th.length ? th.map(x => `<div class="between" style="padding:8px 0;border-bottom:1px solid #f0f3fc"><div><b>${esc(name(x.between.find(id => id !== actor.id)))}</b><div class="small muted">${esc(x.messages[x.messages.length - 1].text)}</div></div><button class="btn sm" data-act="openThread" data-id="${x.id}">${t('open')}</button></div>`).join('') : `<div class="empty">${t('noData')}</div>`)}
    `
  };
}