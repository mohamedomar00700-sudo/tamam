/* Tamam guide layer: first-run tour, page intros, suggested steps by task kind, follow-up tasks for other groups,
   the custom date range on the overview, the per-group executive view, delete / edit / remove steps,
   and alerts on the computer or phone (with each person's own choice of what to be told about).
   Loaded after buddy.js and before gfx.js. */

// ---------- small handlers for the pieces added to app2 / app3 ----------
DO.rangeMode = (el) => { S.f.range = el.dataset.v; S.historyKey = ''; render(); };
LC_CHANGE.rDay = (el) => { S.f.rDay = el.value; S.historyKey = ''; render(); };
LC_CHANGE.rFrom = (el) => { S.f.rFrom = el.value; S.historyKey = ''; render(); };
LC_CHANGE.rTo = (el) => { S.f.rTo = el.value; S.historyKey = ''; render(); };
DO.subEditOn = (el) => { S.subEdit = el.dataset.id + ':' + el.dataset.sid; renderDrawer(); const f = $('#d-subedit'); if (f) { f.focus(); f.select(); } };
DO.subEditOff = () => { S.subEdit = ''; renderDrawer(); };
DO.subDel = (el) => act('taskAct', { id: el.dataset.id, act: 'subDel', sid: el.dataset.sid });
FORMS.subEdit = async (f) => {
  const note = val('d-subedit'); if (!note) return toast(errMsg('need_note'), true);
  const res = await act('taskAct', { id: f.dataset.id, act: 'subEdit', sid: f.dataset.sid, note });
  if (res && res.ok) { S.subEdit = ''; renderDrawer(); }
};
PROMPTS.delete = (t) => ({
  title: L('امسح التاسك', 'Delete the task'), label: L('ليه؟ (اختياري، مثلاً: اتبعتت بالغلط)', 'Why? (optional, e.g. sent by mistake)'), optional: true, ok: L('امسحها', 'Delete it'),
  run: async (b) => { const r = await act('taskAct', { id: t.id, act: 'delete', note: b.note || '' }); if (r && r.ok) { S.drawer = ''; renderDrawer(); toast(L('اتمسحت', 'Deleted')); } return r; },
});
LOGK.delete = 'bad'; LOGK.subDel = 'warn'; LOGK.subEdit = 'acc';
const _logLineG = logLine;
logLine = function (e) {
  const d = e.d || {}, q = (s) => (s ? '<span class="q">' + esc(s) + '</span>' : '');
  if (e.a === 'delete') return L('مسح التاسك', 'deleted the task') + q(d.note);
  if (e.a === 'subDel') return L('شال خطوة: ', 'removed a step: ') + esc(d.text || '');
  if (e.a === 'subEdit') return L('عدّل خطوة: ', 'edited a step: ') + '<s>' + esc(d.from || '') + '</s> ← ' + esc(d.text || '');
  return _logLineG(e);
};

// ---------- suggested steps by task kind ----------
// k: words that point to this kind (an inner array means all of its words must be there). Groups only, never personal names.
const STEP_TPL = [
  { id: 'offcancel', k: [['الغاء', 'اوف'], ['الغي', 'اوف'], ['cancel', 'off'], ['الغاء', 'اجاز'], ['cancel', 'leave']], n: ['إلغاء داي أوف / إجازة', 'Cancel a day off / leave'],
    s: [['أتأكد من السبب ومين المطلوب يحضر', 'Confirm the reason and who must come in'], ['ابعت إيميل لـ RTM يحدّث الجدول ويلغي الإجازات', 'Email RTM to update the schedule and cancel the leaves'], ['أبلّغ الإيجنتس المتأثرين (وأسجلها في «بلّغت»)', 'Tell the affected agents (and log it in "I told")'], ['أتأكد إن الجدول الجديد نزل صح', 'Check the new schedule is out and right'], ['أبلّغ العميل لو التغطية هتتغير', 'Tell the client if coverage changes']],
    fu: [{ g: 'RTM', t: ['تحديث الجدول وإلغاء الإجازات (داي أوف اتلغى)', 'Update the schedule and cancel the leaves (day off cancelled)'] }] },
  { id: 'leave', k: ['اجازه', 'اجازات', 'leave', 'vacation', 'داي اوف', 'day off'], n: ['طلب إجازة / داي أوف', 'Leave / day-off request'],
    s: [['أراجع الرصيد والتغطية في الجدول', 'Check the balance and coverage on the schedule'], ['أوافق أو أرفض مع التيم ليدر', 'Approve or decline with the team leader'], ['ابعت لـ RTM يسجلها في الجدول', 'Send it to RTM to put on the schedule'], ['أرد على الإيجنت', 'Reply to the agent']],
    fu: [{ g: 'RTM', t: ['تسجيل إجازة في الجدول', 'Put a leave on the schedule'] }] },
  { id: 'shift', k: ['جدول', 'شيفت', 'schedule', 'shift', 'swap', 'تبديل', 'مواعيد'], n: ['تغيير جدول / شيفت', 'Schedule / shift change'],
    s: [['أحدد التغيير بالظبط (مين، إمتى، ليه)', 'Pin down the change (who, when, why)'], ['أتأكد إن التغطية مش هتقع', 'Make sure coverage does not drop'], ['ابعت لـ RTM يحدّث الجدول', 'Send it to RTM to update the schedule'], ['أبلّغ الإيجنتس بالجدول الجديد', 'Tell the agents the new schedule']],
    fu: [{ g: 'RTM', t: ['تحديث الجدول (تغيير شيفت)', 'Update the schedule (shift change)'] }] },
  { id: 'aux', k: ['aux', 'اوكس', 'بريك', 'break'], n: ['طلب AUX', 'AUX request'],
    s: [['أشوف السبب والمدة', 'Check the reason and length'], ['أوافق أو أرفض وأرد على الإيميل', 'Approve or decline and reply to the email'], ['أسجله في التراكر', 'Log it in the tracker']],
    fu: [{ g: 'RTM', t: ['تسجيل AUX في التراكر', 'Log an AUX in the tracker'] }] },
  { id: 'absent', k: ['غياب', 'غايب', 'absent', 'absence', 'متاخر', 'تاخير', 'late login', 'attendance', 'حضور'], n: ['غياب / تأخير', 'Absence / lateness'],
    s: [['أكلم الإيجنت وأعرف السبب', 'Call the agent and get the reason'], ['أسجلها في الحضور', 'Record it in attendance'], ['أبلّغ RTM', 'Tell RTM'], ['أطبق اللي في السياسة (تنبيه / خصم / خطة)', 'Apply the policy (warning / deduction / plan)']],
    fu: [{ g: 'RTM', t: ['تحديث الحضور (غياب / تأخير)', 'Update attendance (absence / lateness)'] }] },
  { id: 'complaint', k: ['شكوي', 'شكاوي', 'complaint', 'escalat', 'تصعيد', 'زعلان'], n: ['شكوى عميل', 'Customer complaint'],
    s: [['أجيب تفاصيل الشكوى وتسجيل المكالمة', 'Get the details and the call recording'], ['أتأكد هي صح ولا لأ', 'Check whether it is valid'], ['أصعّدها للعميل لو محتاجة', 'Escalate to the client if needed'], ['أعمل كوتشينج للإيجنت لو فيه غلط', 'Coach the agent if there was a mistake'], ['أقفلها مع العميل وأسجل اللي حصل', 'Close it with the customer and log the outcome']],
    fu: [{ g: 'Quality', t: ['مراجعة مكالمة الشكوى وتقييمها', 'Review and evaluate the complaint call'] }] },
  { id: 'booking', k: ['حجز', 'حجوزات', 'booking', 'fresha', 'فريشا', 'زياره', 'visit'], n: ['حجز', 'Booking'],
    s: [['أضيف الحجز على Fresha بالنوتس ورقم الـ Ref', 'Add it to Fresha with notes and the Ref #'], ['أسجله في تراكر الحجوزات', 'Log it in the bookings tracker'], ['مكالمة تأكيد قبل الزيارة', 'Confirmation call before the visit'], ['مكالمة بعد الزيارة وأسجل الفيدباك', 'After-visit call and log the feedback']],
    fu: [{ g: 'Quality', t: ['سماع مكالمة الحجز', 'Listen to the booking call'] }] },
  { id: 'offer', k: ['عرض', 'عروض', 'offer', 'سعر', 'اسعار', 'price', 'promo'], n: ['عرض / سعر جديد', 'New offer / price'],
    s: [['آخد تفاصيل العرض كاملة من العميل (المدة، الشروط)', 'Get the full offer from the client (dates, terms)'], ['أحدّث بوصلة / مكان المعلومة', 'Update the knowledge base'], ['أبلّغ الإيجنتس في البريفنج', 'Brief the agents'], ['أتأكد إنهم بيقولوه صح في المكالمات', 'Check they say it right on calls']],
    fu: [{ g: 'Quality', t: ['متابعة العرض الجديد في المكالمات', 'Check the new offer on calls'] }, { g: 'Operations', t: ['بريفنج للإيجنتس على العرض الجديد', 'Brief the agents on the new offer'] }] },
  { id: 'client', k: ['العميل طالب', 'العميل عايز', 'client asked', 'client request', 'طلب من العميل', 'استفسار'], n: ['طلب من العميل', 'Client request'],
    s: [['أفهم المطلوب بالظبط وميعاده', 'Get exactly what is needed and by when'], ['أوزع الشغل على اللي هيعمله', 'Split the work to whoever does it'], ['أرد على العميل بالنتيجة', 'Reply to the client with the result']], fu: [] },
  { id: 'coach', k: ['كوتشينج', 'coaching', 'pip', 'action plan', 'خطه تحسين', 'فيدباك', 'feedback'], n: ['كوتشينج / خطة تحسين', 'Coaching / action plan'],
    s: [['أجهز الأرقام والمكالمات', 'Prepare the numbers and the calls'], ['أقعد مع الإيجنت', 'Meet the agent'], ['نتفق على خطة بميعاد متابعة', 'Agree a plan with a follow-up date'], ['أسجل الجلسة', 'Log the session'], ['أتابع في الميعاد', 'Follow up on the date']],
    fu: [{ g: 'Quality', t: ['متابعة بعد الكوتشينج (اسمع مكالمتين)', 'Follow-up after coaching (listen to two calls)'] }] },
  { id: 'calib', k: ['كاليبريشن', 'calibration', 'calibrat'], n: ['كاليبريشن', 'Calibration'],
    s: [['أختار المكالمات', 'Pick the calls'], ['أبعتها للي هيحضروا', 'Send them to the people joining'], ['الجلسة ونتفق على الدرجات', 'Run the session and agree the scores'], ['أسجل النتيجة والقرارات', 'Log the outcome and decisions']], fu: [] },
  { id: 'odoo', k: ['odoo', 'اودو', 'errors', 'اخطاء', 'ايرور'], n: ['أخطاء Odoo', 'Odoo errors'],
    s: [['أطلع ليستة الأخطاء', 'Pull the error list'], ['أوزعها على كل إيجنت', 'Assign them to each agent'], ['أتابع التصليح', 'Follow the fixes'], ['أراجع إن الليستة فضيت', 'Check the list is clear']], fu: [] },
  { id: 'report', k: ['تقرير', 'ريبورت', 'report', 'scorecard', 'سكوركارد', 'kpi', 'tracker', 'تراكر'], n: ['تقرير', 'Report'],
    s: [['أجمع الداتا', 'Collect the data'], ['أراجع الأرقام', 'Check the numbers'], ['أبعته للناس المطلوبة', 'Send it to the right people'], ['أحفظ نسخة', 'Save a copy']], fu: [] },
  { id: 'hire', k: ['باتش', 'batch', 'تعيين', 'new hire', 'هايرينج', 'hiring', 'onboard'], n: ['باتش جديدة', 'New batch'],
    s: [['ابعت لـ IT الأكونتات والصلاحيات', 'Email IT for accounts and access'], ['أظبط الجدول مع RTM', 'Set the schedule with RTM'], ['خطة التدريب والنستنج', 'Training and nesting plan'], ['أتابعهم في أول أسبوع على الفلور', 'Follow them on the floor in week one']],
    fu: [{ g: 'RTM', t: ['جدول الباتش الجديدة', 'Schedule for the new batch'] }, { g: 'Quality', t: ['خطة تقييم الباتش الجديدة في النستنج', 'Evaluation plan for the new batch in nesting'] }] },
  { id: 'system', k: ['سيستم', 'system', 'access', 'اكسس', 'باسورد', 'password', 'pbx', 'تليفون', 'phone', 'نت', 'network', 'لابتوب', 'pc'], n: ['مشكلة سيستم / أكسس', 'System / access issue'],
    s: [['أوصف المشكلة وآخد سكرين', 'Describe it and take a screenshot'], ['ابعت لـ IT', 'Email IT'], ['حل مؤقت للإيجنتس', 'A workaround for the agents'], ['أتأكد إنها اتحلت', 'Confirm it is fixed']], fu: [] },
  { id: 'meet', k: ['اجتماع', 'ميتنج', 'meeting', 'call with'], n: ['اجتماع', 'Meeting'],
    s: [['أجهز الأجندة', 'Prepare the agenda'], ['أبعت الدعوة', 'Send the invite'], ['أكتب اللي اتقال', 'Write the minutes'], ['أحوّل كل قرار لتاسك', 'Turn each decision into a task']], fu: [] },
];
const normAr = (s) => String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ًٌٍَُِّْـ]/g, '');
function stepTpl(text) {
  const s = normAr(text); if (s.length < 3) return null;
  let best = null, top = 0;
  STEP_TPL.forEach((tp) => {
    let sc = 0;
    tp.k.forEach((k) => { if (Array.isArray(k) ? k.every((w) => s.indexOf(normAr(w)) >= 0) : s.indexOf(normAr(k)) >= 0) sc += Array.isArray(k) ? 3 : 1; });
    if (sc > top) { top = sc; best = tp; }
  });
  return best;
}
const groupPeople = (g) => db.team().filter((m) => m.active && m.group === g);
// in the task sheet: a task with no steps yet gets a suggestion its owner can take, change or ignore
function stepSuggest(t, can) {
  if (!can || (t.subs || []).length || ls.get('tm_sugg_off', {})[t.id]) return '';
  const tp = stepTpl(t.title + ' ' + (t.details || '')); if (!tp) return '';
  const fu = tp.fu.filter((f) => groupPeople(f.g).length);
  return '<div class="sugg"><div class="sugg-h">' + ic('bolt') + '<b>' + L('خطوات مقترحة', 'Suggested steps') + '</b><span class="sugg-k">' + esc(L(tp.n[0], tp.n[1])) + '</span></div>' +
    '<ol>' + tp.s.map((x) => '<li>' + esc(L(x[0], x[1])) + '</li>').join('') + '</ol>' +
    '<div class="sugg-act"><button class="btn sm pri" data-a="subTpl" data-id="' + t.id + '" data-tp="' + tp.id + '">' + ic('plus') + L('ضيفهم (وبعدين عدّل أو امسح براحتك)', 'Add them (then edit or remove freely)') + '</button>' +
    fu.map((f, i) => '<button class="btn sm" data-a="fuOpen" data-id="' + t.id + '" data-tp="' + tp.id + '" data-i="' + tp.fu.indexOf(f) + '">' + ic('hand') + L('تاسك متابعة لـ ', 'Follow-up for ') + esc(f.g) + '</button>').join('') +
    '<button class="btn sm ghost" data-a="suggOff" data-id="' + t.id + '">' + L('مش محتاجة', 'Not needed') + '</button></div></div>';
}
DO.subTpl = async (el) => {
  const tp = STEP_TPL.find((x) => x.id === el.dataset.tp); if (!tp) return;
  el.disabled = true;
  for (const x of tp.s) { const r = await act('taskAct', { id: el.dataset.id, act: 'subAdd', note: L(x[0], x[1]) }); if (!r || !r.ok) break; }
};
DO.suggOff = (el) => { const o = ls.get('tm_sugg_off', {}); o[el.dataset.id] = 1; ls.set('tm_sugg_off', o); renderDrawer(); };
DO.fuOpen = (el) => {
  const t = db.task(el.dataset.id), tp = STEP_TPL.find((x) => x.id === el.dataset.tp), f = tp && tp.fu[Number(el.dataset.i)]; if (!t || !f) return;
  const p = groupPeople(f.g)[0];
  openModal({ type: 'task', prefill: { title: L(f.t[0], f.t[1]), details: L('متابعة لتاسك ', 'Follow-up for task ') + t.id + ': ' + t.title, to: p ? [p.name] : [], pri: t.pri || 'normal', due: t.due || 0, est: 0, cat: t.cat || '' } });
};
// in the new-task window: suggestions as you type the title
function suggBox() {
  const box = $('#t-sugg'); if (!box) return;
  const tp = stepTpl(val('t-title') + ' ' + val('t-details'));
  if (!tp) { box.innerHTML = ''; box.hidden = true; return; }
  if (box.dataset.tp === tp.id && !box.hidden) return;
  box.dataset.tp = tp.id; box.hidden = false;
  const fu = tp.fu.filter((f) => groupPeople(f.g).length);
  box.innerHTML = '<div class="sugg-h">' + ic('bolt') + '<b>' + L('شكلها: ', 'Looks like: ') + esc(L(tp.n[0], tp.n[1])) + '</b><span class="grow"></span><button type="button" class="btn sm" data-a="suggFill">' + ic('plus') + L('حط الخطوات المقترحة', 'Use the suggested steps') + '</button></div>' +
    '<ol>' + tp.s.map((x) => '<li>' + esc(L(x[0], x[1])) + '</li>').join('') + '</ol>' +
    (fu.length ? '<div class="fu-list"><small>' + L('افتح كمان تاسك متابعة لجروب تاني (اختياري):', 'Also open a follow-up for another group (optional):') + '</small>' + fu.map((f, i) => '<label class="fu-row"><input type="checkbox" class="fu-on" data-i="' + i + '"><input class="field mini fu-t" value="' + esc(L(f.t[0], f.t[1])) + '" maxlength="200"><select class="field mini fu-p">' + groupPeople(f.g).map((m) => '<option value="' + esc(m.name) + '">' + esc(short(m.name)) + ' · ' + esc(f.g) + '</option>').join('') + '</select></label>').join('') + '</div>' : '');
}
DO.suggFill = () => {
  const tp = STEP_TPL.find((x) => x.id === ($('#t-sugg') || {}).dataset.tp), ta = $('#t-subs'); if (!tp || !ta) return;
  const have = ta.value.split('\n').map((s) => s.trim()).filter(Boolean);
  tp.s.forEach((x) => { const s = L(x[0], x[1]); if (have.indexOf(s) < 0) have.push(s); });
  ta.value = have.join('\n'); ta.style.minHeight = Math.min(220, 26 * have.length + 20) + 'px';
  toast(L('اتحطت. عدّل أو امسح أي سطر براحتك', 'Added. Edit or remove any line as you like'));
};
document.addEventListener('input', (ev) => { if (ev.target.id === 't-title' || ev.target.id === 't-details') { clearTimeout(suggBox.tm); suggBox.tm = setTimeout(suggBox, 250); } if (ev.target.id === 't-estn' && ev.target.value) document.querySelectorAll('#t-est .chip.on').forEach((c) => c.classList.remove('on')); });
document.addEventListener('click', (ev) => { const c = ev.target.closest('#t-est .chip'); if (c && $('#t-estn')) $('#t-estn').value = ''; }, true);
const _taskFormG = FORMS.task;
FORMS.task = async function (f) {
  const fus = f.dataset.id ? [] : Array.from(document.querySelectorAll('#t-sugg .fu-row')).filter((r) => r.querySelector('.fu-on').checked).map((r) => ({ title: r.querySelector('.fu-t').value.trim(), to: r.querySelector('.fu-p').value })).filter((x) => x.title && x.to);
  const title = val('t-title'), due = val('t-due') ? wallToMs(val('t-due')) : 0, pri = picked('t-pri')[0] || 'normal';
  await _taskFormG(f);
  if (S.modal || !fus.length) return;
  for (const x of fus) await act('taskNew', { title: x.title, to: [x.to], details: L('متابعة لـ: ', 'Follow-up for: ') + title, due, pri });
  toast(L('واتفتحت تاسكات المتابعة', 'Follow-up tasks opened too'));
};
const _renderModalG = renderModal;
renderModal = function () {
  _renderModalG();
  const m = S.modal; if (!m || m.type !== 'task' || m.id) return;
  const t = $('#t-title'); if (t && !$('#t-sugg')) { t.closest('.fgrp').insertAdjacentHTML('afterend', '<div class="sugg in-form" id="t-sugg" hidden></div>'); if (t.value) suggBox(); }
};

// ---------- first-run tour, page intros, help ----------
const TOUR = [
  { k: 'today', ic: 'today', t: ['يومي: ابدأ من هنا كل يوم', 'My day: start here every day'], d: ['كل اللي عليك النهارده في مكان واحد: تاسكات جديدة محتاجة تأكيد إنك استلمتها، المتأخر، اللي ميعاده النهارده، وروتينك اليومي. اضغط «استلمت» أول ما توصلك حاجة.', 'Everything on you today in one place: new tasks to confirm, what is late, what is due today, and your daily routine. Press "Got it" as soon as something arrives.'] },
  { k: 'tasks', ic: 'tasks', t: ['التاسكات: فين تاسكاتي؟', 'Tasks: where are my tasks?'], d: ['هنا كل التاسكات. فلتر «بتاعتي» بيوريك اللي عليك، و«بعتها أنا» اللي إنت اديتها لحد. تقدر تشوفها كبورد أو ليستة أو جدول أو كالندر، وتسحب الكارت من عمود لعمود.', 'All tasks live here. The "Mine" filter shows what is on you, and "I gave" what you gave others. See them as a board, list, table or calendar, and drag cards between columns.'] },
  { k: 'plan', ic: 'cal', t: ['خطتي: رتّب يومك', 'My plan: arrange your day'], d: ['اكتب أي حاجة في دماغك في الصندوق بسرعة، وبعدين حوّلها لتاسك أو امسحها. وحط تاسكاتك على ساعات اليوم عشان تعرف هتعمل إيه إمتى.', 'Drop anything on your mind into the inbox, then turn it into a task or clear it. Place your tasks on the hours of the day.'] },
  { k: 'told', ic: 'told', t: ['بلّغت: «أنا قلتله» بقت مسجلة', 'I told: "I told them" is on record'], d: ['لما تبلّغ حد بحاجة (كلام، واتساب، إيميل) سجلها هنا. بيتسجل الوقت من السيرفر، وكل واحد بيأكد إنه استلم. مفيش «محدش قالي» تاني.', 'When you tell someone something (in person, WhatsApp, email) log it here. The server time is stamped and each person confirms. No more "nobody told me".'] },
  { k: 'routine', ic: 'routine', t: ['الروتين: الحاجات اللي بتتكرر كل يوم', 'Routine: what repeats every day'], d: ['البنود اليومية لكل جروب بميعادها. علّم عليها وإنت بتخلّصها، والليدر بيشوف مين عمل إيه.', 'The daily items for each group with their times. Tick them as you go; leads see who did what.'] },
  { k: 'league', ic: 'trophy', t: ['الدوري: نقط على الشغل الحقيقي', 'League: points for real work'], d: ['نقط أسبوعية من الحاجات المتسجلة بس (استلام بدري، خلّصت في الميعاد، روتين كامل). مفيش خصم، وبيبدأ من جديد كل سبت.', 'Weekly points from stamped events only (quick confirm, on time, full routine). No deductions; it resets every Saturday.'] },
  { k: 'overview', ic: 'board', lead: 1, t: ['اللوحة: الصورة كلها لليدرز', 'Overview: the whole picture for leads'], d: ['المتأخر، اللي محدش استلمه، كل جروب عامل إيه، وكل واحد عامل إيه. اختار النهارده أو 7 أيام أو يوم معيّن أو من / إلى، ونزّل Excel.', 'What is late, not confirmed, how each group and each person is doing. Pick today, 7 days, one day or a from-to range, and download Excel.'] },
  { k: 'cycle', ic: 'cycle', lead: 1, t: ['اللايف سايكل: من التعيين للتخرج', 'Lifecycle: from hiring to graduation'], d: ['الأكونتات والباتشات. كل باتش بتعمل تاسكات الـ SOP لوحدها بمواعيدها، وإيميلات جاهزة.', 'Accounts and batches. Each batch creates its SOP tasks with dates by itself, with ready emails.'] },
  { k: '_add', ic: 'plus', t: ['تاسك جديدة في ثانية', 'A new task in a second'], d: ['زرار «تاسك جديدة» فوق، أو اكتب في السطر السريع زي: «كلم RTM @أحمد بكرة 3م !!». ولو العنوان شكله نوع معروف (إلغاء داي أوف، شكوى، حجز…) هتظهرلك خطوات مقترحة وتاسكات متابعة للجروبات التانية. Ctrl+K للبحث، والجرس فيه كل جديد، وزرار ؟ فوق بيرجعلك الشرح ده.', 'The "New task" button, or type in the quick line like "call RTM @Ahmed tomorrow 3pm !!". If the title looks like a known kind (cancel a day off, complaint, booking…) you get suggested steps and follow-ups for other groups. Ctrl+K searches, the bell has everything new, and the ? button brings this tour back.'] },
];
const tourKey = () => 'tm_tour_v1_' + S.me;
const tourSlides = () => TOUR.filter((x) => (x.k[0] === '_' || navOk(x.k)) && (!x.lead || lead()));
EXTRA_MODALS.tour = (m) => {
  const sl = tourSlides(), i = Math.max(0, Math.min(m.i || 0, sl.length - 1)), x = sl[i];
  return '<div class="modal tour"><div class="tour-emb pg-emb e-' + (x.k[0] === '_' ? 'today' : x.k) + '">' + ic(x.ic).replace('<svg', '<svg width="40" height="40"') + '</div>' +
    (i === 0 ? '<p class="tour-hi">' + L('أهلاً بيك في تمام', 'Welcome to Tamam') + (S.accName ? ' · ' + esc(S.accName) : '') + '</p>' : '') +
    '<h3>' + esc(L(x.t[0], x.t[1])) + '</h3><p>' + esc(L(x.d[0], x.d[1])) + '</p>' +
    '<div class="tour-dots">' + sl.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</div>' +
    '<div class="modal-foot"><button class="btn ghost" data-a="tourEnd">' + L('تخطي', 'Skip') + '</button><span class="grow"></span>' +
    (i ? '<button class="btn" data-a="tourStep" data-v="' + (i - 1) + '">' + L('اللي فات', 'Back') + '</button>' : '') +
    (x.k[0] !== '_' ? '<button class="btn" data-a="tourGo" data-v="' + x.k + '">' + L('وريني', 'Show me') + '</button>' : '') +
    (i < sl.length - 1 ? '<button class="btn pri" data-a="tourStep" data-v="' + (i + 1) + '">' + L('اللي بعده', 'Next') + '</button>' : '<button class="btn pri" data-a="tourEnd">' + L('يلا نبدأ', 'Let\'s start') + '</button>') + '</div></div>';
};
DO.tour = () => openModal({ type: 'tour', i: 0 });
DO.tourStep = (el) => { S.modal.i = Number(el.dataset.v); renderModal(); };
DO.tourEnd = () => { ls.set(tourKey(), 1); closeModal(); };
DO.tourGo = (el) => { ls.set(tourKey(), 1); const k = el.dataset.v; closeModal(); S.view = k; if (k === 'tasks') S.f.scope = 'mine'; location.hash = k; render({ fresh: true }); };
const INTRO = {
  today: ['كل اللي عليك النهارده. تاسكاتك كلها في «التاسكات» ← «بتاعتي».', 'Everything on you today. All your tasks are in "Tasks" → "Mine".'],
  plan: ['صندوق لأي فكرة بسرعة + ترتيب يومك على الساعات.', 'An inbox for quick thoughts + your day on the hours.'],
  tasks: ['كل التاسكات. «بتاعتي» = اللي عليك، «بعتها أنا» = اللي اديتها لحد.', 'All tasks. "Mine" = on you, "I gave" = what you gave others.'],
  told: ['سجّل أي حاجة بلّغتها لحد، وهو يأكد إنه استلم.', 'Log anything you told someone, and they confirm they got it.'],
  routine: ['البنود اليومية بميعادها. علّم عليها وإنت بتخلّصها.', 'The daily items with their times. Tick them as you go.'],
  league: ['نقط الأسبوع من الشغل المتسجل بس. بيبدأ من جديد كل سبت.', 'This week\'s points from stamped work only. Resets every Saturday.'],
  overview: ['الصورة كلها: المتأخر، اللي محدش استلمه، كل جروب وكل شخص.', 'The whole picture: late, unconfirmed, each group and each person.'],
  cycle: ['الأكونتات والباتشات وتاسكات الـ SOP بتاعتها.', 'Accounts, batches and their SOP tasks.'],
  setup: ['اللغة والشكل والتنبيهات، وللمسؤول: الفريق والإعدادات.', 'Language, look and alerts; for the owner: team and settings.'],
};
DO.introOff = () => { const o = ls.get('tm_intro_off', {}); o[S.view] = 1; ls.set('tm_intro_off', o); const x = $('#view .intro'); if (x) x.remove(); };
const _renderGd = render;
render = function (opt) {
  _renderGd(opt);
  if (!S.ready || !me()) return;
  const acc = S.accName || (DEMO && db.accounts ? ((db.accounts().filter((x) => x.active !== false)[0]) || {}).name || '' : '');
  const sm = document.querySelector('.rail .brand small'); if (sm && acc) sm.textContent = acc;
  const sub = document.querySelector('#top h1 .sub'); if (sub && acc && !sub.querySelector('.acc')) sub.insertAdjacentHTML('beforeend', '<span class="acc"> · ' + esc(acc) + '</span>');
  const top = $('#top'); if (top && !top.querySelector('.help-btn')) { const b = top.querySelector('.bell'); (b || top.lastElementChild).insertAdjacentHTML('beforebegin', '<button class="btn icon-btn help-btn" data-a="tour" title="' + L('إزاي أستخدم تمام', 'How to use Tamam') + '" aria-label="' + L('شرح', 'Help') + '">?</button>'); }
  const v = $('#view'), it = INTRO[S.view];
  if (v && it && !ls.get('tm_intro_off', {})[S.view] && !v.querySelector(':scope > .intro')) v.insertAdjacentHTML('afterbegin', '<div class="intro">' + ic('bolt') + '<span class="grow">' + esc(L(it[0], it[1])) + '</span><button class="btn sm ghost" data-a="tour">' + L('الشرح كامل', 'Full tour') + '</button><button class="btn sm ghost" data-a="introOff" aria-label="' + L('اخفي', 'Hide') + '">' + ic('x') + '</button></div>');
  if (!S.modal && !ls.get(tourKey(), 0) && !render.toured) { render.toured = 1; setTimeout(() => { if (!S.modal) openModal({ type: 'tour', i: 0 }); }, 400); }
  if (S.openAfter && db.task(S.openAfter)) { const id = S.openAfter; S.openAfter = ''; S.drawer = id; renderDrawer({ freshDrawer: true }); }
};

// ---------- executive view on the overview: one row per group ----------
function execView() {
  const b = boardData(), n = b.n, nudge = b.cfg.nudgeMin * MIN, team = db.team().filter((m) => m.active), grp = {};
  team.forEach((m) => { (grp[m.group] = grp[m.group] || []).push(m.name); });
  const d7 = []; for (let k = 6; k >= 0; k--) d7.push(env.day(n - k * DAY));
  const rows = Object.keys(grp).map((g) => {
    const ppl = grp[g], has = (t) => ppl.indexOf(t.to) >= 0, open = b.open.filter(has), done = b.doneIn.filter(has), wd = done.filter((t) => t.due);
    const trend = d7.map((d) => b.all.filter((t) => has(t) && t.status === 'done' && t.doneAt && env.day(t.doneAt) === d).length);
    return { g, ppl: ppl.length, open: open.length, late: open.filter((t) => TM.overdue(t, n)).length, unack: open.filter((t) => !t.ackAt && t.by !== t.to && n - t.created > nudge).length, done: done.length, onTime: wd.length ? Math.round((wd.filter((t) => t.doneAt <= t.due).length / wd.length) * 100) : null, load: open.reduce((s, t) => s + (t.est || 0), 0), trend };
  }).filter((r) => r.open + r.done || r.ppl);
  if (!rows.length) return '';
  const mx = Math.max(1, ...rows.map((r) => Math.max(...r.trend)));
  const spark = (tr) => '<span class="spark" title="' + L('اللي خلص كل يوم آخر 7 أيام', 'Done per day, last 7 days') + '">' + tr.map((v) => '<i style="height:' + (v ? Math.max(12, (v / mx) * 100) : 4) + '%"></i>').join('') + '</span>';
  return section(L('كل جروب عامل إيه', 'How each group is doing'), rows.length, '<div class="card"><div class="tbl-wrap"><table class="tbl exec"><thead><tr><th>' + L('الجروب', 'Group') + '</th><th>' + L('مفتوح', 'Open') + '</th><th>' + L('متأخر', 'Late') + '</th><th>' + L('مش متأكد', 'Unconfirmed') + '</th><th>' + L('خلص', 'Done') + '</th><th>' + L('في الميعاد', 'On time') + '</th><th>' + L('حمل الشغل', 'Workload') + '</th><th>' + L('آخر 7 أيام', 'Last 7 days') + '</th></tr></thead><tbody>' +
    rows.map((r) => '<tr><td><b>' + esc(r.g) + '</b> <small class="mono" style="color:var(--ink3)">' + r.ppl + '</small></td><td class="mono">' + r.open + '</td><td class="mono" style="' + (r.late ? 'color:var(--bad);font-weight:700' : '') + '">' + r.late + '</td><td class="mono" style="' + (r.unack ? 'color:var(--warn);font-weight:700' : '') + '">' + r.unack + '</td><td class="mono">' + r.done + '</td><td class="mono">' + (r.onTime == null ? '—' : r.onTime + '%') + '</td><td class="mono">' + (r.load ? fmtDur(r.load * MIN) : '—') + '</td><td>' + spark(r.trend) + '</td></tr>').join('') + '</tbody></table></div></div>');
}
const _pageBoardGd = pageBoard;
pageBoard = function () {
  const h = _pageBoardGd(); if (!lead()) return h;
  const i = h.indexOf('<div class="two sec">');
  return i < 0 ? h + execView() : h.slice(0, i) + execView() + h.slice(i);
};
PAGES.overview = pageBoard;

// ---------- alerts on the computer / phone ----------
const NTF_DEF = { new: 1, mention: 1, done: 1, ack: 1, due: 30, late: 1, routine: 1, team: 0, sound: 1 };
const ntfKey = () => 'tm_ntf_' + S.me;
const ntfPrefs = () => Object.assign({}, NTF_DEF, ls.get(ntfKey(), {}));
const ntfOk = () => !!(window.Notification && Notification.permission === 'granted');
const NTF_KIND = { assign: 'new', handoff: 'new', told: 'new', due: 'new', mention: 'mention', comment: 'mention', done: 'done', approve: 'done', return: 'done', ack: 'ack', nack: 'ack', wait: 'ack' };
let swReg = null;
if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.TM_ARTIFACT) {
  navigator.serviceWorker.register('sw.js').then((r) => { swReg = r; }).catch(() => {});
  navigator.serviceWorker.addEventListener('message', (e) => { const id = e.data && e.data.open; if (id) { window.focus(); if (db.task(id)) { S.drawer = id; renderDrawer({ freshDrawer: true }); } } });
}
try { const q = new URLSearchParams(location.search).get('open'); if (q) S.openAfter = q; } catch (e) {}
let installEv = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEv = e; });
function osNotify(title, body, id) {
  if (!ntfOk()) return;
  const opt = { body, tag: 'tm-' + (id || title), icon: 'assets/app-192.png', badge: 'assets/app-192.png', data: { id: id || '' }, lang: lang, dir: lang === 'ar' ? 'rtl' : 'ltr' };
  if (swReg && swReg.showNotification) { swReg.showNotification(title, opt).catch(() => {}); return; }
  try { const x = new Notification(title, opt); x.onclick = () => { window.focus(); if (id && db.task(id)) { S.drawer = id; renderDrawer({ freshDrawer: true }); } x.close(); }; } catch (e) {}
}
function beep() { try { const ctx = new (window.AudioContext || window.webkitAudioContext)(), o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; g.gain.value = 0.06; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.18); } catch (e) {} }
const BELL_T = { assign: ['اتبعتتلك تاسك', 'New task for you'], handoff: ['اتحولتلك تاسك', 'A task was handed to you'], told: ['حد بلّغك بحاجة', 'Someone told you something'], due: ['ميعاد تاسك اتغير', 'A due time changed'], mention: ['حد ذكرك', 'You were mentioned'], comment: ['تعليق جديد', 'New comment'], done: ['خلّص التاسك', 'finished the task'], approve: ['اتعتمدت', 'Approved'], return: ['اترجعتلك', 'Sent back to you'], ack: ['أكد إنه استلم', 'confirmed they got it'], nack: ['أكد إنه استلم التبليغ', 'confirmed the notice'], wait: ['مستني حاجة', 'is waiting on something'] };
// replaces the old mention-only check: everything from the bell that the person chose, as a toast and a system alert
bellCheck = function () {
  const last = S.bellPing || (S.bellPing = now() - 1), p = ntfPrefs();
  const fresh = feed().filter((x) => x.at > last && p[NTF_KIND[x.k]]);
  S.bellPing = now();
  if (!fresh.length) return;
  const x = fresh[0], head = short(x.by) + ' · ' + L(BELL_T[x.k][0], BELL_T[x.k][1]);
  toast(head + ': ' + x.title);
  fresh.slice(0, 3).forEach((y) => osNotify(L('تمام · ', 'Tamam · ') + short(y.by) + ' ' + L(BELL_T[y.k][0], BELL_T[y.k][1]), y.title + (y.text ? '\n' + y.text.slice(0, 120) : ''), y.id || ''));
  if (fresh.length > 3) osNotify(L('تمام', 'Tamam'), L('و', 'and ') + (fresh.length - 3) + L(' حاجات تانية جديدة', ' more new things'), '');
  if (p.sound) beep();
};
// the old "needs your confirmation" ping keeps its toast; the system alert now comes from bellCheck
ping = function (ids) {
  const first = db.task(ids[0]) || db.notice(ids[0]); if (!first) return;
  toast(L('جديد محتاج تأكيدك: ', 'New, needs your confirmation: ') + (first.title || first.subject) + (ids.length > 1 ? ' +' + (ids.length - 1) : ''));
};
// due soon, late, routine items about to be due, and (for leads who want it) the team
function dueCheck() {
  if (!S.ready || !me()) return;
  const p = ntfPrefs(), n = now(), sk = 'tm_ntf_sent_' + S.me, sent = ls.get(sk, {}), out = [];
  const once = (k, fn) => { if (sent[k]) return; sent[k] = n; fn(); };
  const first = !dueCheck.ran; dueCheck.ran = 1;
  db.tasks().filter(TM.isOpen).forEach((t) => {
    if (!t.due) return;
    const left = t.due - n, mine = t.to === S.me, gave = t.by === S.me && !mine, team = p.team && lead() && !mine && !gave;
    if (mine && p.due && left > 0 && left <= p.due * MIN) once(t.id + 's' + t.due, () => out.push([L('قرب ميعادها: ', 'Due soon: ') + t.title, L('باقي ', 'Left: ') + fmtDur(left), t.id]));
    if (left <= 0 && p.late && (mine || gave || team)) once(t.id + 'l' + t.due, () => { if (!first || -left < 2 * HOUR) out.push([L('اتأخرت: ', 'Late: ') + t.title, (mine ? L('عليك', 'On you') : short(t.to)) + ' · ' + L('متأخرة ', 'late ') + fmtDur(-left), t.id]); });
  });
  if (p.routine) {
    const r = myRoutine(), hm = env.hm(n), soon = env.hm(n + 10 * MIN);
    r.list.forEach((x) => { if (x.time && !r.doc.items[x.id] && x.time > hm && x.time <= soon) once(S.day + x.id, () => out.push([L('روتين قرب ميعاده: ', 'Routine due soon: ') + x.title, L('قبل ', 'By ') + x.time, ''])); });
  }
  if (p.team && lead()) {
    const lt = S.teamPing || (S.teamPing = n - 1);
    db.tasks().forEach((t) => (t.log || []).forEach((e) => { if (e.a === 'done' && e.at > lt && e.by !== S.me && t.by !== S.me && t.to !== S.me) out.push([short(e.by) + ' ' + L('خلّص: ', 'finished: ') + t.title, '', t.id]); }));
    S.teamPing = n;
  }
  Object.keys(sent).forEach((k) => { if (n - sent[k] > 4 * DAY) delete sent[k]; });
  ls.set(sk, sent);
  if (!out.length) return;
  toast(out[0][0]);
  out.slice(0, 3).forEach((x) => osNotify(x[0], x[1], x[2]));
  if (out.length > 3) osNotify(L('تمام', 'Tamam'), L('و', 'and ') + (out.length - 3) + L(' تنبيهات تانية', ' more alerts'), '');
  if (p.sound) beep();
}
setInterval(async () => {
  if (!S.ready || !me()) return;
  // the main loop pauses when the tab is hidden; keep checking every 2 minutes so alerts still arrive
  if (!DEMO && document.hidden && ntfOk() && Date.now() - (S.bgSync || 0) > 115000) { S.bgSync = Date.now(); try { await sync(false); } catch (e) {} }
  dueCheck();
}, 60000);
setTimeout(dueCheck, 5000);
// settings window
const NTF_ROWS = [['new', ['حاجة جديدة ليّا: تاسك، تحويل، تبليغ، تغيير ميعاد', 'Something new for me: task, hand-over, notice, due change']], ['mention', ['حد ذكرني أو علّق على تاسك ليّا', 'Someone mentions me or comments on my task']], ['done', ['تاسك بعتها خلصت (ومين خلصها)، أو اتعتمدت أو اترجعت', 'A task I gave is finished (and by whom), approved or sent back']], ['ack', ['حد أكد استلام حاجة بعتها، أو بقى مستني حاجة', 'Someone confirms what I sent, or is waiting on something']], ['late', ['تاسك ليّا أو بعتها اتأخرت', 'A task of mine or one I gave is late']], ['routine', ['بند روتين باقي على ميعاده 10 دقايق', 'A routine item is 10 minutes from its time']]];
EXTRA_MODALS.ntf = () => {
  const p = ntfPrefs(), sup = !!window.Notification, perm = sup ? Notification.permission : 'none', ios = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const st = !sup ? (ios && !standalone ? L('على الآيفون: افتح تمام من Safari ← زرار المشاركة ← «إضافة للشاشة الرئيسية»، وافتحها من الأيقونة، وبعدين فعّل التنبيهات من هنا.', 'On iPhone: open Tamam in Safari → Share → "Add to Home Screen", open it from the icon, then turn alerts on here.') : L('المتصفح ده مش بيدعم التنبيهات. جرب Chrome أو Edge.', 'This browser does not support alerts. Try Chrome or Edge.'))
    : perm === 'granted' ? L('التنبيهات شغالة على الجهاز ده.', 'Alerts are on for this device.') : perm === 'denied' ? L('التنبيهات مقفولة للموقع ده. افتحها من علامة القفل جنب اللينك ← Notifications ← Allow.', 'Alerts are blocked for this site. Open the lock icon next to the address → Notifications → Allow.') : L('التنبيهات لسه مش متفعلة على الجهاز ده.', 'Alerts are not on for this device yet.');
  return '<form class="modal ntf" data-form="ntf"><h3>' + ic('bell') + L('التنبيهات على الكمبيوتر والموبايل', 'Alerts on computer and phone') + '</h3>' +
    '<div class="ntf-st ' + (perm === 'granted' ? 'ok' : perm === 'denied' ? 'bad' : '') + '">' + esc(st) + '</div>' +
    '<div class="ntf-btns">' + (sup && perm === 'default' ? '<button type="button" class="btn pri" data-a="ntfAsk">' + ic('bell') + L('فعّل على الجهاز ده', 'Turn on for this device') + '</button>' : '') + (perm === 'granted' ? '<button type="button" class="btn" data-a="ntfTest">' + L('جرّب تنبيه', 'Send a test') + '</button>' : '') + (installEv ? '<button type="button" class="btn" data-a="install">' + ic('down') + L('نزّل تمام كتطبيق', 'Install Tamam as an app') + '</button>' : '') + '</div>' +
    '<div class="lb">' + L('نبّهني لما:', 'Alert me when:') + '</div>' +
    NTF_ROWS.map((r) => '<label class="ntf-row"><input type="checkbox" id="nf-' + r[0] + '" ' + (p[r[0]] ? 'checked' : '') + '> ' + esc(L(r[1][0], r[1][1])) + '</label>').join('') +
    '<label class="ntf-row">' + L('قبل ميعاد تاسك ليّا بـ', 'Before a task of mine is due by') + ' <input class="field mini" id="nf-due" type="number" min="0" max="1440" value="' + (p.due || 0) + '" style="width:80px"> ' + L('دقيقة (0 = لأ)', 'minutes (0 = off)') + '</label>' +
    (lead() ? '<label class="ntf-row"><input type="checkbox" id="nf-team" ' + (p.team ? 'checked' : '') + '> ' + L('أي تاسك في الفريق تخلص أو تتأخر (للّيدرز، ممكن تبقى كتير)', 'Any team task is finished or late (leads; can be a lot)') + '</label>' : '') +
    '<label class="ntf-row"><input type="checkbox" id="nf-sound" ' + (p.sound ? 'checked' : '') + '> ' + L('صوت خفيف', 'A soft sound') + '</label>' +
    '<p class="ntf-note">' + L('التنبيهات بتوصل طول ما تمام مفتوحة على الجهاز، حتى لو في تاب تاني أو الشاشة متصغرة. لو قفلت المتصفح خالص، الإيميلات بتفضل توصلك زي الأول (تاسك جديدة، تذكير، ملخص الصبح). الاختيارات دي محفوظة على الجهاز ده.', 'Alerts arrive while Tamam is open on the device, even in another tab or minimised. If the browser is fully closed, emails still reach you as before (new task, reminders, morning summary). These choices are saved on this device.') + '</p>' +
    '<div class="modal-foot"><button class="btn ghost" type="button" data-a="closeModal">' + L('إلغاء', 'Cancel') + '</button><button class="btn pri" type="submit">' + L('احفظ', 'Save') + '</button></div></form>';
};
DO.notif = () => openModal({ type: 'ntf' });
DO.ntfAsk = () => { try { Notification.requestPermission().then(() => { renderModal(); if (ntfOk()) osNotify(L('تمام', 'Tamam'), L('التنبيهات اشتغلت 👌', 'Alerts are on'), ''); }); } catch (e) {} };
DO.ntfTest = () => osNotify(L('تمام · تجربة', 'Tamam · test'), L('كده التنبيهات شغالة على الجهاز ده', 'Alerts work on this device'), '');
DO.install = () => { if (installEv) { installEv.prompt(); installEv = null; renderModal(); } };
FORMS.ntf = () => {
  const p = {}; NTF_ROWS.forEach((r) => { p[r[0]] = $('#nf-' + r[0]).checked ? 1 : 0; });
  p.due = Math.max(0, Math.min(1440, Math.round(Number(val('nf-due')) || 0))); p.team = $('#nf-team') && $('#nf-team').checked ? 1 : 0; p.sound = $('#nf-sound').checked ? 1 : 0;
  ls.set(ntfKey(), p); closeModal(); toast(L('اتحفظت', 'Saved'));
};
// a gear in the bell panel, and a clear button on Setup
const _bellModalG = EXTRA_MODALS.bell;
EXTRA_MODALS.bell = (m) => _bellModalG(m).replace('<span class="end">', '<span class="end"><button class="btn sm ghost" data-a="notif" title="' + L('إعدادات التنبيهات', 'Alert settings') + '">' + ic('setup') + '</button>');
