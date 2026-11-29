// Tamam, lifecycle: every account's batches follow the Agent Lifecycle SOP (TS-LD-SOP-001, by Mohamed Omar, L&D Head).
// A batch generates its SOP tasks with owners and due dates from the batch dates; the emails each step needs are
// written for you (open in Outlook or copy); gates close only when their tasks are done, or with a written exception.
IC.cycle = 'M21 12a9 9 0 1 1-3-6.7M21 4v5h-5M8 12l3 3 5-6';
IC.mail = 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 7l9 6 9-6';
IC.copy = 'M9 9h10v12H9zM5 15V3h12';
IC.back = 'M15 18l-6-6 6-6';
IC.flag = 'M5 21V4h11l-2 4 2 4H5';
IC.user = 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0';

const SOP_URL = 'https://mohamedomar00700-sudo.github.io/qa-scorecard-/lifecycle/';
const LCS = { training: ['تدريب', 'Training'], shadowing: ['شادوينج', 'Shadowing'], nesting: ['نستنج', 'Nesting'], certified: ['سيرتفايد', 'Certified'], dropped: ['ساب التدريب', 'Left training'], left: ['خرج', 'Left'] };
const LC_STG_AR = ['تجهيز الأكونت', 'السورسينج', 'الاختيار', 'الأونبوردينج', 'التدريب', 'النستنج', 'السيرتفيكيشن', 'البرودكشن', 'الأداء', 'التطوير', 'الخروج'];
const stgName = (n) => L(LC_STG_AR[n], TM.LC_STAGES[n]);
const PACK = [['A1', 'Hiring profile: minimum skills to hire'], ['A2', 'Selection toolkit'], ['A3', 'Curriculum and agenda'], ['A4', 'Scorecard and standards'], ['A5', 'Knowledge base'], ['A6', 'Systems and access list'], ['A7', 'Targets and KPIs'], ['A8', 'Nesting and certification criteria'], ['A9', 'Client obligations']];
S.lc = { acc: ls.get('tm_lc_acc', ''), batch: '', scroll: 0 };

const lcAccounts = () => (db.accounts ? db.accounts() : []).sort((a, b) => a.created - b.created);
const lcAcc = (id) => lcAccounts().find((a) => a.id === id);
const lcBatches = () => (db.batches ? db.batches() : []).sort((a, b) => (b.dates.train || '').localeCompare(a.dates.train || ''));
const lcBatch = (id) => db.batch && db.batch(id);
const lcTasks = (bt) => (bt.tasks || []).map((id) => db.task(id)).filter(Boolean);
const dayTxt = (d) => (d ? new Intl.DateTimeFormat(loc(), { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(Date.parse(d + 'T12:00:00Z')) : '—');
const dayEn = (d) => (d ? new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(Date.parse(d + 'T12:00:00Z')) : 'TBC');

// Where a batch stands on each SOP stage: done (gate closed), late, active or not started.
function stageState(bt, st) {
  const ts = lcTasks(bt).filter((t) => t.lc && t.lc.st === st && !t.lc.agent);
  const open = ts.filter((t) => TM.isOpen(t)), late = open.filter((t) => TM.overdue(t, now()));
  const gate = bt.gates && bt.gates[st];
  const state = gate ? (gate.exception ? 'exc' : 'done') : late.length ? 'late' : ts.length && open.length < ts.length ? 'active' : ts.length && !open.length ? 'ready' : ts.length ? 'todo' : 'none';
  return { ts, open, late, gate, state };
}
function agentCounts(bt) { const c = {}; (bt.agents || []).forEach((a) => { c[a.status] = (c[a.status] || 0) + 1; }); return c; }

function strip(bt, big) {
  const ag = agentCounts(bt);
  const cells = [1, 2, 3, 4, 5, 6].map((st) => {
    const s = stageState(bt, st); if (s.state === 'none') return '';
    const t = { done: L('الجيت اتقفل', 'Gate closed'), exc: L('اتقفل باستثناء', 'Closed with an exception'), late: L('فيه متأخر', 'Something is late'), active: L('شغال', 'In progress'), ready: L('جاهز يتقفل', 'Ready to close'), todo: L('لسه', 'Not started') }[s.state];
    return '<span class="lc-cell s-' + s.state + '" title="' + esc(stgName(st) + ' · ' + t) + '"><b>' + st + '</b>' + (big ? '<small>' + esc(stgName(st)) + '</small><em>' + (s.ts.length - s.open.length) + '/' + s.ts.length + '</em>' : '') + '</span>';
  }).join('');
  const prod = (ag.certified || 0), out = (ag.dropped || 0) + (ag.left || 0);
  return '<div class="lc-strip' + (big ? ' big' : '') + '">' + cells + '<span class="lc-cell s-' + (prod ? 'done' : 'todo') + '" title="' + L('في البرودكشن', 'In production') + '"><b>7+</b>' + (big ? '<small>' + L('برودكشن', 'Production') + '</small><em>' + prod + '</em>' : '') + '</span>' + (out ? '<span class="lc-out">' + L('خرج ', 'Out ') + out + '</span>' : '') + '</div>';
}

// ---------- the page ----------
function pageCycle() {
  const accs = lcAccounts();
  if (S.lc.batch && lcBatch(S.lc.batch)) return batchPage(lcBatch(S.lc.batch));
  S.lc.batch = '';
  const intro = '<p class="lc-intro">' + L('كل أكونت عنده Account Pack، وكل باتش بيمشي على مراحل الـ SOP. التاسكات بتتولد لوحدها بأصحابها ومواعيدها، والإيميلات بتبقى جاهزة جوه التاسك.', 'Each account has an Account Pack, and every batch follows the SOP stages. Tasks are created with their owners and due dates, and the emails are ready inside each task.') +
    ' <a href="' + SOP_URL + '" target="_blank" rel="noopener">' + L('افتح الـ SOP', 'Open the SOP') + '</a></p>';
  if (!accs.length) return intro + '<div class="empty">' + L('لسه مفيش أكونتات. ابدأ بإضافة أول أكونت وأسماء المسؤولين فيه.', 'No accounts yet. Start by adding the first account and who owns each role.') + '<div style="margin-top:12px"><button class="btn pri" data-a="lcAccount">' + ic('plus') + L('أكونت جديد', 'New account') + '</button></div></div>';
  if (S.lc.acc && !lcAcc(S.lc.acc)) S.lc.acc = '';
  const seg = '<div class="seg">' + [['', L('كل الأكونتات', 'All accounts')]].concat(accs.map((a) => [a.id, a.name])).map((x) => '<button class="' + (S.lc.acc === x[0] ? 'on' : '') + '" data-a="lcFilter" data-v="' + x[0] + '">' + esc(x[1]) + '</button>').join('') + '</div>';
  const bar = '<div class="bar-row">' + seg + '<span style="flex:1"></span><button class="btn" data-a="lcAccount">' + ic('plus') + L('أكونت', 'Account') + '</button><button class="btn pri" data-a="lcBatchNew">' + ic('plus') + L('باتش جديد', 'New batch') + '</button></div>';
  const shown = accs.filter((a) => !S.lc.acc || a.id === S.lc.acc);
  const accCards = '<div class="lc-accs">' + shown.map((a) => {
    const done = Object.keys(a.pack || {}).length, bs = lcBatches().filter((b) => b.acc === a.id);
    return '<button class="lc-acc" data-a="lcAccount" data-id="' + a.id + '"><b>' + esc(a.name) + '</b><span class="lc-bar"><i style="width:' + (done / 9) * 100 + '%"></i></span><small>' + L('الـ Account Pack ', 'Account Pack ') + done + '/9 · ' + bs.length + L(' باتش', ' batches') + '</small></button>';
  }).join('') + '</div>';
  const bts = lcBatches().filter((b) => !S.lc.acc || b.acc === S.lc.acc);
  const list = bts.length ? bts.map((bt) => {
    const a = lcAcc(bt.acc), ts = lcTasks(bt), open = ts.filter(TM.isOpen), late = open.filter((t) => TM.overdue(t, now())), c = agentCounts(bt);
    const next = sortTasks(open.slice())[0];
    return '<article class="card lc-batch" data-a="lcOpen" data-id="' + bt.id + '" tabindex="0"><div class="lc-bh"><div><h3>' + esc(bt.name) + '</h3><small>' + esc(a ? a.name : '') + ' · ' + L('التدريب ', 'Training ') + esc(dayTxt(bt.dates.train)) + '</small></div>' +
      (late.length ? '<span class="pill bad">' + late.length + L(' متأخر', ' late') + '</span>' : open.length ? '<span class="pill todo">' + open.length + L(' مفتوحة', ' open') + '</span>' : '<span class="pill done">' + L('كله خلص', 'All done') + '</span>') + '</div>' +
      strip(bt) + '<div class="lc-agc">' + Object.keys(LCS).filter((k) => c[k]).map((k) => '<span class="pill' + (k === 'dropped' || k === 'left' ? ' bad' : k === 'certified' ? ' doing' : '') + '">' + lbl(LCS, k) + ' ' + c[k] + '</span>').join('') + '</div>' +
      (next ? '<div class="lc-next">' + L('الجاية: ', 'Next: ') + esc(next.title.split(' · ')[0]) + ' · ' + esc(short(next.to)) + (next.due ? ' · ' + esc(fmtDue(next.due)) : '') + '</div>' : '') + '</article>';
  }).join('') : emptyBox(L('مفيش باتشات للأكونت ده لسه.', 'No batches for this account yet.'));
  return intro + bar + accCards + section(L('الباتشات', 'Batches'), bts.length, '<div class="lc-list">' + list + '</div>');
}

function batchPage(bt) {
  const a = lcAcc(bt.acc) || { name: '', emails: {} }, ts = lcTasks(bt), c = agentCounts(bt);
  const crumb = '<div class="lc-crumb"><button class="btn sm ghost" data-a="lcBack">' + ic('back').replace('<svg', '<svg style="transform:scaleX(' + (lang === 'ar' ? -1 : 1) + ')"') + L('كل الباتشات', 'All batches') + '</button><span>' + esc(a.name) + ' › <b>' + esc(bt.name) + '</b></span></div>';
  const head = '<div class="card lc-head"><div class="lc-bh"><div><h2>' + esc(bt.name) + '</h2><small>' + esc(a.name) + '</small></div><button class="btn sm" data-a="lcBatchEdit" data-id="' + bt.id + '">' + ic('edit') + L('المواعيد', 'Dates') + '</button></div>' +
    '<div class="lc-dates">' + [['train', L('التدريب', 'Training')], ['shadow', L('الشادوينج', 'Shadowing')], ['nest', L('النستنج', 'Nesting')], ['cert', L('السيرتفيكيشن', 'Certification')]].map((x) => '<div><small>' + x[1] + '</small><b>' + esc(dayTxt(bt.dates[x[0]])) + '</b></div>').join('') + '</div>' + strip(bt, true) + '</div>';
  // emails for the whole batch
  const mails = [['w1', L('طلب أكسس التدريب (IT)', 'Training access request (IT)')], ['handover', L('تسليم الباتش للـ L&D', 'Batch handover to L&D')], ['w2', L('أكسس اللايف (الموجة التانية)', 'Go-live access (wave 2)')], ['nest', L('إيميل النستنج للـ RTM', 'Nesting email to RTM')], ['nominate', L('ترشيح للسيرتفيكيشن', 'Certification nominations')]];
  const mailBox = '<div class="lc-mails">' + mails.map((m) => '<button class="btn sm" data-a="lcMail" data-k="' + m[0] + '" data-b="' + bt.id + '">' + ic('mail') + m[1] + '</button>').join('') + '</div>';
  // agents
  const rows = (bt.agents || []).map((ag, i) => '<tr><td><div class="nm">' + av(ag.name) + esc(ag.name) + '</div></td><td class="mono">' + esc(ag.hrId || '—') + '</td><td>' + esc(ag.shift || '—') + '</td><td>' + esc(ag.mentor || '—') + '</td>' +
    '<td><select class="field lc-st s-' + ag.status + '" data-change="lcStatus" data-b="' + bt.id + '" data-i="' + i + '">' + Object.keys(LCS).map((k) => '<option value="' + k + '" ' + (k === ag.status ? 'selected' : '') + '>' + lbl(LCS, k) + '</option>').join('') + '</select></td>' +
    '<td><button class="btn sm ghost" data-a="lcAgentEdit" data-b="' + bt.id + '" data-i="' + i + '">' + ic('edit') + '</button></td></tr>').join('');
  const bulk = (c.training ? '<button class="btn sm" data-a="lcBulk" data-b="' + bt.id + '" data-to="shadowing" data-from="training">' + L('كل اللي في التدريب ← شادوينج', 'All in training → shadowing') + '</button>' : '') +
    (c.training || c.shadowing ? '<button class="btn sm" data-a="lcBulk" data-b="' + bt.id + '" data-to="nesting" data-from="training,shadowing">' + L('كل المكملين ← نستنج', 'All continuing → nesting') + '</button>' : '');
  const agents = section(L('الإيجنتس', 'Agents'), (bt.agents || []).length, '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + L('الاسم', 'Name') + '</th><th>HR ID</th><th>' + L('الشيفت', 'Shift') + '</th><th>' + L('المنتور', 'Mentor') + '</th><th>' + L('الحالة', 'Status') + '</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="6">' + L('مفيش إيجنتس لسه', 'No agents yet') + '</td></tr>') + '</tbody></table></div>' +
    '<div class="lc-mails" style="margin-top:10px"><button class="btn sm" data-a="lcAgentAdd" data-b="' + bt.id + '">' + ic('plus') + L('ضيف إيجنت', 'Add agent') + '</button>' + bulk + '</div>' +
    '<p class="lc-hint">' + L('لما تغيّر حالة إيجنت لـ "سيرتفايد" أو "ساب التدريب" أو "خرج"، التاسكات والإيميلات بتاعتها بتتعمل لوحدها.', 'Setting an agent to Certified, Left training or Left creates their follow-up tasks and emails.') + '</p></div>', mailBox);
  // stages with their tasks and gates
  const stages = [1, 2, 3, 4, 5, 6].map((st) => {
    const s = stageState(bt, st); if (s.state === 'none') return '';
    const g = s.gate;
    const gateBtn = g ? '<span class="pill ' + (g.exception ? 'warn' : 'doing') + '">' + ic('flag').replace('<svg', '<svg width="13" height="13"') + (g.exception ? L('اتقفل باستثناء · ', 'Closed with exception · ') : L('الجيت اتقفل · ', 'Gate closed · ')) + esc(short(g.by)) + ' ' + esc(fmtStamp(g.at)) + '</span> <button class="btn sm ghost" data-a="lcGate" data-b="' + bt.id + '" data-st="' + st + '" data-open="1">' + L('افتحه', 'Reopen') + '</button>'
      : '<button class="btn sm ' + (s.open.length ? '' : 'ok') + '" data-a="lcGate" data-b="' + bt.id + '" data-st="' + st + '">' + ic('flag') + L('اقفل الجيت', 'Close gate') + '</button>';
    return '<section class="sec lc-stage s-' + s.state + '"><div class="sec-h"><span class="lc-n">' + st + '</span><h2>' + esc(stgName(st)) + '</h2><span class="c">' + (s.ts.length - s.open.length) + '/' + s.ts.length + '</span><span class="end">' + gateBtn + '</span></div>' +
      (g && g.note ? '<p class="lc-hint">' + esc(g.note) + '</p>' : '') + '<div class="lc-tasks">' + sortTasks(s.ts.slice()).sort((x, y) => TM.isOpen(y) - TM.isOpen(x)).map(taskCard).join('') + '</div></section>';
  }).join('');
  const agTasks = ts.filter((t) => t.lc && t.lc.agent);
  const events = agTasks.length ? section(L('متابعات الإيجنتس (سيرتفيكيشن وخروج)', 'Agent follow-ups (certification and exits)'), agTasks.length, '<div class="lc-tasks">' + sortTasks(agTasks.slice()).sort((x, y) => TM.isOpen(y) - TM.isOpen(x)).map(taskCard).join('') + '</div>') : '';
  return crumb + head + agents + stages + events;
}

// ---------- ready emails ----------
function lcMailFor(kind, bt, agentName) {
  const a = lcAcc(bt.acc) || { name: '', emails: {}, sys1: '', sys2: '' }, e = a.emails || {}, me1 = S.me;
  const owner = a.accessOwner === 'WFM' ? e.rtm : e.it, ag = bt.agents || [];
  const list = (arr) => arr.map((x, i) => (i + 1) + '. ' + x.name + (x.hrId ? ' (ID ' + x.hrId + ')' : '')).join('\n');
  const going = ag.filter((x) => x.status === 'training' || x.status === 'shadowing' || x.status === 'nesting');
  const one = ag.find((x) => x.name === agentName) || { name: agentName || '[agent]' };
  const sys1 = a.sys1 || 'KB, CRM sandbox, training materials', sys2 = a.sys2 || 'company email, phone extension, live CRM';
  const join = (...x) => x.filter(Boolean).join(',');
  const sign = '\n\nThanks,\n' + me1;
  const nesting = ag.filter((x) => x.status === 'nesting'), nestL = nesting.length ? nesting : going, restL = nesting.length ? ag.filter((x) => x.status === 'training' || x.status === 'shadowing') : [];
  const M = {
    w1: { to: e.it, cc: e.hr, subject: 'Training access needed: ' + a.name + ', ' + bt.name + ' (starts ' + dayEn(bt.dates.train) + ')',
      body: 'Hi IT team,\n\nPlease create training access for the new ' + a.name + ' batch (' + bt.name + '), ready by the working day before training starts on ' + dayEn(bt.dates.train) + '.\n\nSystems (training only, no live customer systems yet):\n' + sys1 + '\n\nNew hires:\n' + list(ag) + '\n\nL&D will test every login on day 1. Live access will be requested separately before shadowing.' + sign },
    handover: { to: (person((a.roles || {}).LD) || {}).email || '', cc: e.tl, subject: 'Batch handover: ' + a.name + ', ' + bt.name,
      body: 'Hi,\n\nHanding over ' + bt.name + ' on the ' + a.name + ' account to L&D. Training starts ' + dayEn(bt.dates.train) + '.\n\nAgents:\n' + list(ag) + '\n\nEmployee files are complete and training logins were requested. Assessment scores and any known needs are attached.' + sign },
    w2: { to: owner, cc: join(e.hr, e.tl), subject: 'Go-live access: ' + a.name + ', ' + bt.name,
      body: 'Hi,\n\nPlease create live access for the ' + a.name + ' agents below, ready by the end of the last training day (shadowing starts ' + dayEn(bt.dates.shadow) + ').\n\nAccess needed: ' + sys2 + '\n\nAgents continuing to shadowing:\n' + list(going) + '\n\nAgents who left training are not on this list. L&D will test the logins before shadowing.' + sign },
    nest: { to: e.rtm, cc: join(e.tl, e.am), subject: 'Nesting starts: ' + a.name + ', ' + bt.name,
      body: 'Hi,\n\nThe following agents from ' + bt.name + ' on the ' + a.name + ' account start nesting and taking live calls on ' + dayEn(bt.dates.nest) + '.\n\n* Batch training: started ' + dayEn(bt.dates.train) + '\n* Nesting period: starting ' + dayEn(bt.dates.nest) + '\n* Access needed: ' + sys2 + '\n\n' +
        nestL.map((x) => '- ' + x.name + (x.hrId ? ' (ID ' + x.hrId + ')' : '') + (x.shift ? ', shift ' + x.shift : '') + (x.mentor ? ', mentor ' + x.mentor : '')).join('\n') +
        '\n\nPlease mark them as Nesting in the reports, so their numbers aren\'t counted in the team\'s productivity or KPIs until they\'re certified.' +
        (restL.length ? '\n\nRest of the batch: please also create the same access for:\n' + list(restL) + '\nThey\'re still in shadowing and won\'t log in yet. I\'ll send their nesting dates once confirmed.' : '') +
        '\n\nEmployee IDs as per HR records.' + sign },
    nominate: { to: e.qa, cc: e.tl, subject: 'Certification nominations: ' + a.name + ', ' + bt.name,
      body: 'Hi Quality team,\n\nThe agents below met the nesting exit criteria and are nominated for certification on ' + dayEn(bt.dates.cert) + ':\n' + list(ag.filter((x) => x.status === 'nesting')) + '\n\nPlease run the certification as per the account\'s criteria (random eligible live calls plus one role play).' + sign },
    cert: { to: e.rtm, cc: join(e.tl, e.am, e.qa), subject: 'Certified, switch to Production: ' + one.name + ' (' + a.name + ')',
      body: 'Hi,\n\n' + one.name + (one.hrId ? ' (ID ' + one.hrId + ')' : '') + ' from ' + bt.name + ' on the ' + a.name + ' account passed certification.\n\nPlease switch them from Nesting to Production in the reports from today, so their numbers count in the team\'s KPIs.' + sign },
    drop: { to: owner, cc: e.hr, subject: 'Close access today: ' + one.name + ' (left training)',
      body: 'Hi,\n\n' + one.name + (one.hrId ? ' (ID ' + one.hrId + ')' : '') + ' from ' + bt.name + ' on the ' + a.name + ' account left training. Please close all of their access today.' + sign },
    exit: { to: e.it, cc: join(e.hr, e.rtm), subject: 'Revoke access on last working day: ' + one.name,
      body: 'Hi IT team,\n\n' + one.name + (one.hrId ? ' (ID ' + one.hrId + ')' : '') + ' (' + a.name + ') is leaving. Last working day: ' + dayEn(one.lastDay) + '.\n\nPlease revoke all system access at the end of that day (immediately if this is a termination) and confirm by reply.' + sign },
  };
  return M[kind];
}
function lcDrawerBlock(t) {
  if (!t.lc || !t.lc.mail) return '';
  const bt = lcBatch(t.lc.batch); if (!bt) return '';
  return '<div class="card sec lc-mailcard">' + ic('mail') + '<div><b>' + L('الإيميل جاهز', 'The email is ready') + '</b><small>' + L('بالأسامي والتواريخ. افتحه في Outlook أو انسخه، وبعدين دوس خلصت.', 'With the names and dates filled in. Open it in Outlook or copy it, then press Done.') + '</small></div><button class="btn pri sm" data-a="lcMail" data-k="' + t.lc.mail + '" data-b="' + bt.id + '" data-ag="' + esc(t.lc.agent || '') + '" data-t="' + t.id + '">' + L('افتح الإيميل', 'Open the email') + '</button></div>';
}

// ---------- windows ----------
const fieldRow = (id, label, value, type, extra) => '<div class="fgrp"><label class="lb" for="' + id + '">' + label + '</label><input class="field" id="' + id + '" ' + (type ? 'type="' + type + '" ' : '') + (extra || '') + ' value="' + esc(value || '') + '"></div>';
const peopleSel = (id, v) => '<select class="field" id="' + id + '"><option value="">' + L('— مش متحدد —', '— not set —') + '</option>' + db.team().filter((m) => m.active).map((m) => '<option value="' + esc(m.name) + '" ' + (m.name === v ? 'selected' : '') + '>' + esc(pname(m.name)) + ' · ' + esc(m.group) + '</option>').join('') + '</select>';
Object.assign(EXTRA_MODALS, {
  lcAccount(m) {
    const a = m.id ? lcAcc(m.id) : null, v = a || { name: '', roles: {}, emails: {}, accessOwner: 'IT', sys1: '', sys2: '', pack: {} }, r = v.roles || {}, e = v.emails || {};
    return '<form class="modal" data-form="lcAccount" data-id="' + (m.id || '') + '"><h3>' + (a ? esc(a.name) : L('أكونت جديد', 'New account')) + '</h3>' +
      fieldRow('la-name', L('اسم الأكونت', 'Account name'), v.name, '', 'maxlength="80"') +
      (a ? '<div class="fgrp"><label class="lb">' + L('الـ Account Pack (لازم A1 لـ A3 قبل أي هايرينج)', 'Account Pack (A1 to A3 before any hiring)') + '</label><div class="lc-pack">' + PACK.map((p) => { const x = (v.pack || {})[p[0]]; return '<label><input type="checkbox" data-change="lcPack" data-id="' + a.id + '" data-k="' + p[0] + '" ' + (x ? 'checked' : '') + '><span><b>' + p[0] + '</b> ' + esc(p[1]) + (x ? ' <span class="stamp">' + esc(short(x.by)) + ' ' + esc(fmtStamp(x.at)) + '</span>' : '') + '</span></label>'; }).join('') + '</div></div>' : '') +
      '<div class="fgrp"><label class="lb">' + L('مين صاحب كل دور في الأكونت ده (التاسكات بتروحله)', 'Who holds each role on this account (their tasks go to them)') + '</label><div class="frow">' +
      [['HR', 'HR'], ['LD', 'L&D'], ['QA', 'Quality'], ['OPS', L('الأوبريشن / التيم ليدر', 'Operations / TL')], ['WFM', 'WFM / RTM']].map((x) => '<div><small class="lb">' + x[1] + '</small>' + peopleSel('la-r-' + x[0], r[x[0]]) + '</div>').join('') + '</div></div>' +
      '<div class="fgrp"><label class="lb">' + L('إيميلات للإيميلات الجاهزة', 'Addresses for the ready emails') + '</label><div class="frow">' +
      [['it', 'IT'], ['rtm', 'WFM / RTM'], ['hr', 'HR'], ['qa', 'Quality'], ['tl', L('التيم ليدر (CC)', 'Team Leader (CC)')], ['am', L('الأكاونت مانجر (CC)', 'Account Manager (CC)')]].map((x) => '<div><small class="lb">' + x[1] + '</small><input class="field" dir="ltr" id="la-e-' + x[0] + '" value="' + esc(e[x[0]] || '') + '" placeholder="name@company.com"></div>').join('') + '</div></div>' +
      '<div class="fgrp"><label class="lb">' + L('مين بيعمل يوزرز اللايف (A6)', 'Who creates the live users (A6)') + '</label>' + chipset('la-owner', [['IT', 'IT'], ['WFM', 'WFM / RTM']], v.accessOwner || 'IT') + '</div>' +
      fieldRow('la-sys1', L('سيستمز التدريب (الموجة الأولى)', 'Training systems (wave 1)'), v.sys1, '', 'dir="ltr" placeholder="KB, CRM sandbox, training materials"') +
      fieldRow('la-sys2', L('سيستمز اللايف (الموجة التانية)', 'Live systems (wave 2)'), v.sys2, '', 'dir="ltr" placeholder="NT login, Yeastar extension, company email"') +
      '<div class="modal-foot"><button class="btn ghost" type="button" data-a="closeModal">' + L('إلغاء', 'Cancel') + '</button><button class="btn pri" type="submit">' + L('احفظ', 'Save') + '</button></div></form>';
  },
  lcBatch(m) {
    const bt = m.id ? lcBatch(m.id) : null, d = bt ? bt.dates : {}, accs = lcAccounts();
    return '<form class="modal" data-form="lcBatch" data-id="' + (m.id || '') + '"><h3>' + (bt ? L('تعديل الباتش', 'Edit batch') : L('باتش جديد', 'New batch')) + '</h3>' +
      (bt ? '' : '<div class="fgrp"><label class="lb" for="lb-acc">' + L('الأكونت', 'Account') + '</label><select class="field" id="lb-acc">' + accs.map((a) => '<option value="' + a.id + '" ' + (a.id === S.lc.acc ? 'selected' : '') + '>' + esc(a.name) + '</option>').join('') + '</select></div>') +
      fieldRow('lb-name', L('اسم الباتش', 'Batch name'), bt ? bt.name : '', '', 'maxlength="80" placeholder="Batch 3"') +
      '<div class="frow">' + fieldRow('lb-train', L('أول يوم تدريب', 'Training starts'), d.train, 'date') + fieldRow('lb-shadow', L('الشادوينج', 'Shadowing'), d.shadow, 'date') + fieldRow('lb-nest', L('النستنج', 'Nesting'), d.nest, 'date') + fieldRow('lb-cert', L('السيرتفيكيشن', 'Certification'), d.cert, 'date') + '</div>' +
      '<div style="margin:-6px 0 12px"><button class="btn sm ghost" type="button" data-a="lcSuggest">' + L('اقترح المواعيد من أول يوم تدريب', 'Suggest dates from the training start') + '</button> <small class="lc-hint">' + L('اقتراح بس: مدة النستنج بيحددها كل أكونت، وتقدر تقصّرها.', 'Only a suggestion: each account sets its nesting length, and it can be shorter.') + '</small><button hidden>' + '</button></div>' +
      (bt ? '<p class="lc-hint">' + L('التاسكات المفتوحة هتتحرك مع المواعيد الجديدة، واللي خلص بيفضل زي ما هو.', 'Open tasks move with the new dates; finished ones keep their record.') + '</p>'
        : '<div class="fgrp"><label class="lb" for="lb-agents">' + L('الإيجنتس: كل واحد في سطر (الاسم، HR ID، الشيفت، المنتور)', 'Agents, one per line (name, HR ID, shift, mentor)') + '</label><textarea class="field" id="lb-agents" dir="ltr" placeholder="Agent Name, 2140, 1:00 to 7:00, Mentor Name"></textarea></div>' +
          '<div class="fgrp"><label style="display:flex;gap:9px;align-items:center"><input type="checkbox" id="lb-hire" style="width:18px;height:18px"> ' + L('ابدأ من الهايرينج (تاسكات السورسينج والاختيار)', 'Start from hiring (sourcing and selection tasks)') + '</label></div>') +
      '<div class="modal-foot"><button class="btn ghost" type="button" data-a="closeModal">' + L('إلغاء', 'Cancel') + '</button><button class="btn pri" type="submit">' + (bt ? L('احفظ', 'Save') : L('اعمل الباتش والتاسكات', 'Create batch and tasks')) + '</button></div></form>';
  },
  lcAgent(m) {
    const bt = lcBatch(m.b), ag = m.i != null ? bt.agents[m.i] : null, v = ag || {};
    return '<form class="modal" data-form="lcAgent" data-b="' + m.b + '" data-i="' + (m.i != null ? m.i : '') + '"><h3>' + (ag ? esc(ag.name) : L('ضيف إيجنت', 'Add agent')) + '</h3>' +
      (ag ? '' : fieldRow('lg-name', L('الاسم (زي سجلات HR)', 'Name (as in HR records)'), '', '', 'maxlength="120"')) +
      '<div class="frow">' + fieldRow('lg-hr', 'HR ID', v.hrId, '', 'dir="ltr"') + fieldRow('lg-shift', L('الشيفت', 'Shift'), v.shift, '', 'dir="ltr" placeholder="1:00 to 7:00"') + fieldRow('lg-mentor', L('المنتور', 'Mentor'), v.mentor) + '</div>' +
      (ag && ag.log ? '<div class="sec"><ol class="tl">' + ag.log.slice().reverse().map((x) => '<li>' + stamp(x.at) + '<b>' + esc(short(x.by)) + '</b> ' + (x.from ? lbl(LCS, x.from) + ' ← ' : '') + '<b>' + lbl(LCS, x.to) + '</b>' + (x.note ? ' <span class="q">' + esc(x.note) + '</span>' : '') + '</li>').join('') + '</ol></div>' : '') +
      '<div class="modal-foot"><button class="btn ghost" type="button" data-a="closeModal">' + L('إلغاء', 'Cancel') + '</button><button class="btn pri" type="submit">' + L('احفظ', 'Save') + '</button></div></form>';
  },
  lcExit(m) {
    const left = m.status === 'left';
    return '<form class="modal" data-form="lcExit"><h3>' + esc(m.name) + ' · ' + lbl(LCS, m.status) + '</h3>' +
      (left ? fieldRow('lx-day', L('آخر يوم شغل', 'Last working day'), S.day, 'date') : '') +
      '<div class="fgrp"><label class="lb" for="lx-note">' + (left ? L('السبب (استقالة، إقالة، نهاية عقد…)', 'Reason (resignation, termination, end of contract…)') : L('السبب', 'Reason')) + '</label><textarea class="field" id="lx-note" maxlength="300"></textarea></div>' +
      '<p class="lc-hint">' + (left ? L('هيتعمل: إيميل قفل الأكسس للـ IT، الإكزت إنترفيو، تسليم المتابعات، والكليرانس.', 'This creates: the access revocation email to IT, the exit interview, the follow-up handover and the clearance.') : L('هيتعمل تاسك بإيميل قفل الأكسس النهارده.', 'This creates a task with the email to close their access today.')) + '</p>' +
      '<div class="modal-foot"><button class="btn ghost" type="button" data-a="closeModal">' + L('إلغاء', 'Cancel') + '</button><button class="btn pri" type="submit">' + L('سجّل', 'Record it') + '</button></div></form>';
  },
  lcGate(m) {
    const bt = lcBatch(m.b), s = stageState(bt, m.st);
    return '<form class="modal" data-form="lcGate"><h3>' + L('اقفل جيت ', 'Close the gate: ') + esc(stgName(m.st)) + '</h3>' +
      (s.open.length ? '<p class="lc-hint warn">' + L('فيه ', 'There are ') + s.open.length + L(' تاسك لسه مفتوحة في المرحلة دي. القفل هيتسجل كاستثناء، واكتب السبب.', ' open tasks in this stage. Closing now is logged as an exception; write the reason.') + '</p><ul class="lc-left">' + s.open.map((t) => '<li>' + esc(t.title.split(' · ')[0]) + ' · ' + esc(short(t.to)) + '</li>').join('') + '</ul>'
        : '<p class="lc-hint">' + L('كل تاسكات المرحلة خلصت.', 'Every task in this stage is done.') + '</p>') +
      '<div class="fgrp"><label class="lb" for="lgt-note">' + (s.open.length ? L('السبب (لازم)', 'Reason (required)') : L('ملاحظة (اختياري)', 'Note (optional)')) + '</label><textarea class="field" id="lgt-note" maxlength="500"></textarea></div>' +
      '<div class="modal-foot"><button class="btn ghost" type="button" data-a="closeModal">' + L('إلغاء', 'Cancel') + '</button><button class="btn pri" type="submit">' + L('اقفل الجيت', 'Close gate') + '</button></div></form>';
  },
  lcMail(m) {
    const x = m.mail, miss = !x.to;
    return '<div class="modal lc-mailm"><h3>' + ic('mail') + esc(x.subject) + '</h3>' +
      '<div class="lc-mh"><small>' + L('إلى', 'To') + '</small><span dir="ltr">' + (x.to ? esc(x.to) : '<em>' + L('مفيش إيميل متسجل، ضيفه في إعدادات الأكونت', 'No address saved; add it in the account settings') + '</em>') + '</span>' + (x.cc ? '<small>CC</small><span dir="ltr">' + esc(x.cc) + '</span>' : '') + '</div>' +
      '<pre class="lc-body" dir="ltr">' + esc(x.body) + '</pre>' +
      '<div class="modal-foot"><button class="btn ghost" type="button" data-a="closeModal">' + L('اقفل', 'Close') + '</button><button class="btn" type="button" data-a="lcCopy">' + ic('copy') + L('انسخ', 'Copy') + '</button>' +
      '<a class="btn pri" href="' + mailto(x) + '" ' + (miss ? '' : '') + ' data-a="lcSent">' + ic('mail') + L('افتح في Outlook', 'Open in Outlook') + '</a></div>' +
      (m.t && TM.isOpen(db.task(m.t) || {}) ? '<p class="lc-hint" style="margin-top:10px">' + L('بعد ما تبعته، دوس "خلصت" في التاسك.', 'After you send it, press Done on the task.') + ' <button class="btn sm ok" data-a="tact" data-act="done" data-id="' + m.t + '">' + ic('check') + L('بعته، خلصت', 'Sent, done') + '</button></p>' : '') + '</div>';
  },
});
const mailto = (x) => 'mailto:' + encodeURIComponent(x.to || '').replace(/%2C/g, ',').replace(/%40/g, '@') + '?' + (x.cc ? 'cc=' + encodeURIComponent(x.cc).replace(/%2C/g, ',').replace(/%40/g, '@') + '&' : '') + 'subject=' + encodeURIComponent(x.subject) + '&body=' + encodeURIComponent(x.body);

function suggestDates(train) {
  const c = core.cfg(), we = c.weekend || [5, 6];
  const mv = (d, n) => { let x = d, left = n; while (left > 0) { x = TM.addDays(x, 1); if (we.indexOf(TM.weekday(x)) < 0) left--; } return x; };
  const shadow = mv(train, 7), nest = mv(shadow, 1), cert = mv(nest, 5); // a suggestion only: each account sets its own nesting length (A8)
  return { shadow, nest, cert };
}

// ---------- buttons, forms and changes ----------
const LC_DO = {
  lcFilter(el) { S.lc.acc = el.dataset.v; ls.set('tm_lc_acc', S.lc.acc); render(); },
  lcOpen(el) { S.lc.scroll = window.scrollY; S.lc.batch = el.dataset.id; render({ fresh: true }); window.scrollTo(0, 0); },
  lcBack() { S.lc.batch = ''; render({ fresh: true }); window.scrollTo(0, S.lc.scroll || 0); },
  lcAccount(el) { openModal({ type: 'lcAccount', id: el.dataset.id || '' }); },
  lcBatchNew() { if (!lcAccounts().length) return toast(L('ضيف أكونت الأول', 'Add an account first'), true); openModal({ type: 'lcBatch' }); },
  lcBatchEdit(el) { openModal({ type: 'lcBatch', id: el.dataset.id }); },
  lcSuggest() { const t = val('lb-train'); if (!t) return toast(L('اختار أول يوم تدريب', 'Pick the training start first'), true); const s = suggestDates(t); $('#lb-shadow').value = s.shadow; $('#lb-nest').value = s.nest; $('#lb-cert').value = s.cert; },
  lcAgentAdd(el) { openModal({ type: 'lcAgent', b: el.dataset.b }); },
  lcAgentEdit(el) { openModal({ type: 'lcAgent', b: el.dataset.b, i: Number(el.dataset.i) }); },
  async lcBulk(el) { await act('lcAgentsBulk', { batch: el.dataset.b, status: el.dataset.to, from: el.dataset.from.split(',') }); },
  lcGate(el) {
    if (el.dataset.open) return act('lcGate', { batch: el.dataset.b, st: Number(el.dataset.st), open: true });
    openModal({ type: 'lcGate', b: el.dataset.b, st: Number(el.dataset.st) });
  },
  lcMail(el) {
    const bt = lcBatch(el.dataset.b); if (!bt) return;
    const mail = lcMailFor(el.dataset.k, bt, el.dataset.ag || '');
    openModal({ type: 'lcMail', mail, t: el.dataset.t || '' });
  },
  async lcCopy() {
    const x = S.modal && S.modal.mail; if (!x) return;
    const txt = 'To: ' + (x.to || '') + (x.cc ? '\nCC: ' + x.cc : '') + '\nSubject: ' + x.subject + '\n\n' + x.body;
    try { await navigator.clipboard.writeText(txt); toast(L('اتنسخ', 'Copied')); } catch (e) { toast(L('معرفتش أنسخ، حدد النص وانسخه', 'Could not copy; select the text and copy it'), true); }
  },
  lcSent(el) { if (!(S.modal && S.modal.mail && S.modal.mail.to)) { toast(L('ضيف إيميل المستلم في إعدادات الأكونت', 'Add the recipient address in the account settings'), true); } window.location.href = el.getAttribute('href'); },
};
const LC_FORMS = {
  async lcAccount(f) {
    const roles = {}, emails = {};
    ['HR', 'LD', 'QA', 'OPS', 'WFM'].forEach((k) => { roles[k] = val('la-r-' + k); });
    ['it', 'rtm', 'hr', 'qa', 'tl', 'am'].forEach((k) => { emails[k] = val('la-e-' + k); });
    const res = await act('lcAccountSave', { id: f.dataset.id || undefined, name: val('la-name'), roles, emails, accessOwner: picked('la-owner')[0] || 'IT', sys1: val('la-sys1'), sys2: val('la-sys2') });
    if (res.ok) { closeModal(); if (!f.dataset.id && res.account) { S.lc.acc = res.account; ls.set('tm_lc_acc', res.account); } toast(L('اتحفظ', 'Saved')); render(); }
  },
  async lcBatch(f) {
    const dates = { train: val('lb-train'), shadow: val('lb-shadow'), nest: val('lb-nest'), cert: val('lb-cert') };
    if (!dates.train) return toast(L('اختار أول يوم تدريب', 'Pick the training start'), true);
    const sug = suggestDates(dates.train); ['shadow', 'nest', 'cert'].forEach((k) => { if (!dates[k]) dates[k] = sug[k]; });
    let res;
    if (f.dataset.id) res = await act('lcBatchEdit', { batch: f.dataset.id, name: val('lb-name'), dates });
    else {
      const agents = val('lb-agents').split('\n').map((l) => l.split(',').map((x) => x.trim())).filter((p) => p[0]).map((p) => ({ name: p[0], hrId: p[1] || '', shift: p[2] || '', mentor: p[3] || '' }));
      res = await act('lcBatchNew', { acc: val('lb-acc'), name: val('lb-name'), dates, agents, hire: $('#lb-hire').checked });
      if (res.ok && res.batch) { S.lc.batch = res.batch; }
    }
    if (res.ok) { closeModal(); toast(f.dataset.id ? L('اتحفظ', 'Saved') : L('الباتش اتعمل والتاسكات اتوزعت', 'Batch created and tasks assigned')); render({ fresh: true }); }
  },
  async lcAgent(f) {
    const b = f.dataset.b, patch = { hrId: val('lg-hr'), shift: val('lg-shift'), mentor: val('lg-mentor') };
    const res = f.dataset.i === '' ? await act('lcAgent', { batch: b, add: true, agent: Object.assign({ name: val('lg-name') }, patch) }) : await act('lcAgent', { batch: b, i: Number(f.dataset.i), patch });
    if (res.ok) closeModal();
  },
  async lcExit() {
    const m = S.modal, res = await act('lcAgent', { batch: m.b, i: m.i, patch: { status: m.status, note: val('lx-note'), day: val('lx-day') || undefined } });
    if (res.ok) { closeModal(); toast(L('اتسجل، والتاسكات اتعملت', 'Recorded, and the tasks were created')); }
  },
  async lcGate() {
    const m = S.modal, res = await act('lcGate', { batch: m.b, st: m.st, note: val('lgt-note') });
    if (res.ok) closeModal();
  },
};
const LC_CHANGE = {
  async lcStatus(el) {
    const bt = lcBatch(el.dataset.b), i = Number(el.dataset.i), ag = bt.agents[i], st = el.value;
    if (st === 'dropped' || st === 'left') { el.value = ag.status; return openModal({ type: 'lcExit', b: bt.id, i, status: st, name: ag.name }); }
    const res = await act('lcAgent', { batch: bt.id, i, patch: { status: st } });
    if (res.ok && st === 'certified') toast(L('اتعمل تاسك إيميل الـ RTM ومتابعة الشهر الأول', 'Created the RTM email task and the first-month follow-up'));
  },
  async lcPack(el) { const res = await act('lcPack', { id: el.dataset.id, key: el.dataset.k, done: el.checked }); if (res.ok) renderModal(); },
};
ERR.need_date = ['اختار أول يوم تدريب', 'Pick the training start date'];
ERR.gate_open_tasks = ['فيه تاسكات مفتوحة، اكتب سبب الاستثناء', 'Open tasks remain; write the reason for the exception'];

// ---------- demo: one made-up account and batch, so the module can be tried before the sheet is connected ----------
function lcSeedDemo() {
  if (!DEMO || lcAccounts().length) return;
  const owner = db.team().find((m) => m.role === 'owner'); if (!owner) return;
  const run = (a, b) => core.run(owner, a, b);
  const r = run('lcAccountSave', { name: 'Demo Clinic Account', roles: { HR: 'Rana Khaled', LD: 'Omar Sami', QA: 'Dina Magdy', OPS: 'Karim Adel', WFM: 'Tamer Nabil' },
    emails: { it: 'it@example.com', rtm: 'rtm@example.com', hr: 'hr@example.com', qa: 'quality@example.com', tl: 'teamleader@example.com', am: 'accountmanager@example.com' }, accessOwner: 'WFM', sys1: 'KB, CRM sandbox, training materials', sys2: 'NT login, phone extension, company email' });
  ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].forEach((k) => run('lcPack', { id: r.account, key: k, done: true }));
  const today = env.day(env.now()), we = [5, 6];
  const back = (d, n) => { let x = d, left = n; while (left > 0) { x = TM.addDays(x, -1); if (we.indexOf(TM.weekday(x)) < 0) left--; } return x; };
  const train = back(today, 6), s = suggestDates(train);
  const b = run('lcBatchNew', { acc: r.account, name: 'Batch 4', dates: { train, shadow: s.shadow, nest: s.nest, cert: s.cert },
    agents: [{ name: 'Salma Fathy', hrId: '3101', shift: '1:00 to 7:00', mentor: 'Farida Samir' }, { name: 'Nour Hesham', hrId: '3102', shift: '1:00 to 7:00', mentor: 'Laila Hany' }, { name: 'Yasmin Adel', hrId: '3103', shift: '10:00 to 6:00', mentor: 'Mariam Fouad' }, { name: 'Hana Ashraf', hrId: '3104', shift: '10:00 to 6:00', mentor: 'Farida Samir' }] });
  const bt = db.batch(b.batch);
  lcTasks(bt).forEach((t) => { if (t.lc.st === 3) { t.status = 'done'; t.ackAt = t.seenAt = t.startedAt = t.created; t.doneAt = t.due; t.log.push({ at: t.due, by: t.to, a: 'done' }); db.putTask(t); } });
  run('lcGate', { batch: bt.id, st: 3, note: '' });
  run('lcAgent', { batch: bt.id, i: 3, patch: { status: 'dropped', note: 'Resigned on day 3' } });
  S.lc.acc = r.account; saveDemo();
}
