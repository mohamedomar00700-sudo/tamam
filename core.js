// Tamam core: every rule of the tool lives here. The same file runs in the browser (instant updates and the
// demo) and inside the Google Apps Script (the copy that counts). Times are always stamped by whoever runs it;
// on the real tool that is the server, so nobody can type or change a time.
var TM = (function () {
  'use strict';
  var MIN = 6e4, HOUR = 36e5;
  var DEFAULT_CFG = {
    cats: ['Operations', 'Quality', 'Client', 'Reports', 'System / IT', 'Training', 'Admin'],
    groups: ['Agents', 'Team Leaders', 'Quality', 'RTM', 'Operations', 'Management'],
    maxRunHours: 8,      // a timer left running longer than this is stopped and flagged
    nudgeMin: 30,        // email a reminder when something is not acknowledged after this many minutes
    mailAssign: 'all',   // 'all' | 'high' | 'none': email the person when a task is given to them
    mailDigest: true,    // morning email per person + end of day report for leads
    workFrom: '09:00', workTo: '22:00',
    gamify: true, boardMode: 'all', weekStart: 6, teamGoal: 90, buddy: true, // league: on/off, 'all' or 'top' (top 3 + you), week starts Saturday
  };
  var OPEN = { todo: 1, doing: 1, waiting: 1, review: 1 };
  var PRI = { low: 1, normal: 1, high: 1, urgent: 1 };
  var CHANNELS = { verbal: 1, whatsapp: 1, call: 1, email: 1, meeting: 1 };

  function str(v, max) { return String(v == null ? '' : v).replace(/\s+$/g, '').replace(/^\s+/g, '').slice(0, max || 500); }
  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? Math.round(v) : 0; }
  function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
  function weekday(day) { return new Date(day + 'T00:00:00Z').getUTCDay(); }
  function isLead(m) { return !!m && (m.role === 'owner' || m.role === 'lead'); }
  function isOpen(t) { return !!OPEN[t.status]; }
  function overdue(t, now) { return !!t.due && isOpen(t) && t.status !== 'review' && now > t.due; }

  // Where the task's time went, in ms: before it was acknowledged, real work, waiting on someone, and idle.
  function breakdown(t, now) {
    var end = t.status === 'done' || t.status === 'review' ? (t.doneAt || now) : t.status === 'cancelled' ? t.updated : now;
    var total = Math.max(0, end - t.created);
    var toAck = Math.max(0, Math.min(end, t.ackAt || end) - t.created);
    var work = (t.work || 0) + (t.runSince ? Math.max(0, now - t.runSince) : 0);
    var wait = (t.waitMs || 0) + (t.waitSince ? Math.max(0, now - t.waitSince) : 0);
    var idle = Math.max(0, total - toAck - work - wait);
    return { total: total, toAck: toAck, work: work, wait: wait, idle: idle };
  }

  // Which daily routine items apply to this person on this day.
  function routinesFor(m, day, routines) {
    var wd = weekday(day);
    return routines.filter(function (r) {
      if (r.fromDay && day < r.fromDay) return false;
      if (r.endDay && day >= r.endDay) return false;
      if (!r.active && !r.endDay) return false;
      if ((r.days || []).indexOf(wd) < 0) return false;
      return (r.people || []).indexOf(m.name) >= 0 || (r.groups || []).indexOf(m.group) >= 0;
    }).sort(function (a, b) { return (a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 : (a.created - b.created); });
  }

  // ---------- repeating tasks ----------
  // rep = { f: 'wd' } every working day | { f: 'week', days: [0..6], n: 1|2 } | { f: 'month', md: 1..31 or -1 (last day) }
  //     | { f: 'mnth', k: 1..4 or -1 (last), wd: 0..6 } e.g. the first Sunday of the month.
  function cleanRep(r) {
    if (!r || typeof r !== 'object') return null;
    var wd = function (x) { x = Number(x); return x >= 0 && x <= 6 && Math.round(x) === x; };
    if (r.f === 'wd') return { f: 'wd' };
    if (r.f === 'week') { var days = uniq([].concat(r.days || []).map(Number).filter(wd).map(function (x) { return x + 1; })).map(function (x) { return x - 1; }).sort(); var wn = Math.round(Number(r.n)); return days.length ? { f: 'week', days: days, n: wn >= 2 && wn <= 8 ? wn : 1 } : null; }
    if (r.f === 'nd') { var nd = Math.round(Number(r.n)); return nd >= 1 && nd <= 365 ? { f: 'nd', n: nd } : null; }
    if (r.f === 'month') { var md = Number(r.md); return (md >= 1 && md <= 31) || md === -1 ? { f: 'month', md: Math.round(md) } : null; }
    if (r.f === 'mnth') { var k = Number(r.k); return ((k >= 1 && k <= 4) || k === -1) && wd(r.wd) ? { f: 'mnth', k: Math.round(k), wd: Number(r.wd) } : null; }
    return null;
  }
  function dim(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }
  function repHit(rep, day, weekend, from) {
    var d = new Date(day + 'T00:00:00Z'), w = d.getUTCDay(), y = d.getUTCFullYear(), m = d.getUTCMonth(), dd = d.getUTCDate(), last = dim(y, m);
    if (rep.f === 'wd') return (weekend || [5, 6]).indexOf(w) < 0;
    if (rep.f === 'week') {
      if (rep.days.indexOf(w) < 0) return false;
      if (!(rep.n > 1) || !from) return true;
      var wk = function (x) { return Math.floor((Date.parse(x + 'T00:00:00Z') / 864e5 + 4) / 7); }; // weeks since 1970 (Thursday based)
      return (((wk(day) - wk(from)) % rep.n) + rep.n) % rep.n === 0;
    }
    if (rep.f === 'nd') { if (!from) return true; var gap = Math.round((Date.parse(day + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 864e5); return gap >= 0 && gap % rep.n === 0; }
    if (rep.f === 'month') return rep.md === -1 ? dd === last : dd === Math.min(rep.md, last);
    if (rep.f === 'mnth') { if (w !== rep.wd) return false; return rep.k === -1 ? dd + 7 > last : Math.ceil(dd / 7) === rep.k; }
    return false;
  }
  // The next day the task falls on: after the last one and never before today (missed ones are not piled up).
  function repNext(rep, lastDay, today, weekend, from) {
    var d = lastDay && lastDay >= today ? lastDay : addDays(today, -1);
    for (var i = 0; i < 800; i++) { d = addDays(d, 1); if (repHit(rep, d, weekend, from)) return d; }
    return '';
  }

  // A plain in-memory database (the browser's copy, the demo, and the tests).
  function memdb(d) {
    d = d || {};
    d.team = d.team || []; d.tasks = d.tasks || {}; d.notices = d.notices || {}; d.routines = d.routines || {};
    d.checks = d.checks || {}; d.config = d.config || {}; d.seq = d.seq || 1000; d.logRows = d.logRows || [];
    d.accounts = d.accounts || {}; d.batches = d.batches || {}; d.kudos = d.kudos || {};
    return {
      data: d,
      team: function () { return d.team; },
      saveMember: function (m) { var i = d.team.findIndex(function (x) { return x.name === m.name; }); if (i < 0) d.team.push(m); else d.team[i] = m; },
      tasks: function () { return Object.keys(d.tasks).map(function (k) { return d.tasks[k]; }).filter(function (t) { return t.status !== 'deleted'; }); },
      allTasks: function () { return Object.keys(d.tasks).map(function (k) { return d.tasks[k]; }); },
      task: function (id) { return d.tasks[id]; },
      putTask: function (t) { d.tasks[t.id] = t; },
      notices: function () { return Object.keys(d.notices).map(function (k) { return d.notices[k]; }); },
      notice: function (id) { return d.notices[id]; },
      putNotice: function (n) { d.notices[n.id] = n; },
      routines: function () { return Object.keys(d.routines).map(function (k) { return d.routines[k]; }); },
      putRoutine: function (r) { d.routines[r.id] = r; },
      checks: function (from, to) { return Object.keys(d.checks).map(function (k) { return d.checks[k]; }).filter(function (c) { return c.day >= from && c.day <= to; }); },
      putCheck: function (c) { d.checks[c.day + '|' + c.name] = c; },
      config: function () { return d.config; },
      setConfig: function (c) { d.config = c; },
      nextId: function (p) { d.seq++; return p + '-' + d.seq; },
      log: function (row) { if (d.keepLog) d.logRows.push(row); },
      accounts: function () { return Object.keys(d.accounts).map(function (k) { return d.accounts[k]; }); },
      putAccount: function (a) { d.accounts[a.id] = a; },
      batches: function () { return Object.keys(d.batches).map(function (k) { return d.batches[k]; }); },
      batch: function (id) { return d.batches[id]; },
      putBatch: function (b) { d.batches[b.id] = b; },
      kudos: function () { return Object.keys(d.kudos).map(function (k) { return d.kudos[k]; }); },
      putKudos: function (k) { d.kudos[k.id] = k; },
    };
  }

  // env: { now(): ms, day(ms): 'yyyy-mm-dd', hm(ms): 'HH:mm', notify(kind, item, extra) }
  function make(db, env) {
    function cfg() { var c = {}, k, s = db.config() || {}; for (k in DEFAULT_CFG) c[k] = DEFAULT_CFG[k]; for (k in s) c[k] = s[k]; return c; }
    function fail(code) { throw { tm: code }; }
    function member(name) { return db.team().filter(function (m) { return m.name === name; })[0]; }
    function activeMember(name) { var m = member(name); if (!m || !m.active) fail('bad_person'); return m; }
    function sees(me, t) { return isLead(me) || t.by === me.name || t.to === me.name || (t.ppl || []).indexOf(me.name) >= 0; }
    function seesN(me, n) { return isLead(me) || n.by === me.name || n.to.indexOf(me.name) >= 0; }
    function notify(kind, item, extra) { if (env.notify) try { env.notify(kind, item, extra); } catch (e) {} }

    function ev(t, who, a, d) {
      var e = { at: env.now(), by: who, a: a };
      if (d) e.d = d;
      t.log.push(e); t.updated = e.at;
      db.log({ at: e.at, who: who, kind: 'task', id: t.id, title: t.title, action: a, details: d || '' });
    }
    function stopRun(t, at) { if (t.runSince) { t.work = (t.work || 0) + Math.max(0, at - t.runSince); t.runSince = 0; } }
    function stopWait(t, at) { if (t.waitSince) { t.waitMs = (t.waitMs || 0) + Math.max(0, at - t.waitSince); t.waitSince = 0; } }

    function run(me, action, b) {
      var out = { ok: true, now: env.now() };
      function touchT(t) { db.putTask(t); (out.tasks = out.tasks || []).push(t); }
      function touchN(n) { db.putNotice(n); (out.notices = out.notices || []).push(n); }
      try {
        if (!me || !me.active) fail('signed_out');
        b = b || {};
        var now = env.now(), L = isLead(me), t, n, r, i;

        if (action === 'sync') {
          var since = Number(b.since) || 0, today = env.day(now), c = cfg();
          // a timer that was forgotten: stop it at the cap and flag it, so reports never show a 14 hour task
          db.tasks().forEach(function (x) {
            if (x.runSince && now - x.runSince > c.maxRunHours * HOUR) {
              x.work = (x.work || 0) + c.maxRunHours * HOUR; x.runSince = 0; x.timeFlag = true;
              ev(x, 'system', 'autostop', { hours: c.maxRunHours }); db.putTask(x);
            }
          });
          var oldest = now - 45 * 864e5;
          out.tasks = (db.allTasks ? db.allTasks() : db.tasks()).filter(function (x) {
            if (!sees(me, x)) return false;
            if (since) return x.updated > since;
            if (x.status === 'deleted') return false;
            return isOpen(x) || x.status === 'inbox' || x.updated > oldest;
          });
          out.notices = db.notices().filter(function (x) { return seesN(me, x) && (since ? x.updated > since : x.updated > oldest || pendingAck(x)); });
          out.routines = db.routines();
          out.checks = db.checks(today, today).filter(function (x) { return L || x.name === me.name; });
          out.team = db.team().map(function (m) { return me.role === 'owner' || m.name === me.name ? m : { name: m.name, ar: m.ar, role: m.role, group: m.group, active: m.active }; });
          if (L && db.accounts) { out.accounts = db.accounts(); out.batches = db.batches(); }
          if (db.kudos) out.kudos = db.kudos().filter(function (k) { return since ? k.at > since : k.at > oldest; });
          var acc0 = db.accounts ? db.accounts().filter(function (a) { return a.active !== false; })[0] : null;
          out.accName = c.account || (acc0 ? acc0.name : '');
          out.config = c; out.me = me.name; out.day = today; out.full = !since;
          return out;
        }

        if (action === 'history') { // routine checks of earlier days, for the overview
          out.history = db.checks(str(b.from, 10), str(b.to, 10)).filter(function (x) { return L || x.name === me.name; });
          return out;
        }

        if (action === 'league') { if (cfg().gamify === false && !L) fail('not_allowed'); out.league = league(db, env, cfg(), me); return out; }

        if (action === 'taskNew') {
          var title = str(b.title, 200); if (!title) fail('need_title');
          var tos = uniq([].concat(b.to || me.name)); if (!tos.length) tos = [me.name];
          tos.forEach(activeMember);
          var grp = tos.length > 1 ? 'G' + now : '';
          var rep = cleanRep(b.rep), inbox = !!b.inbox;
          if (inbox) tos = [me.name];
          tos.forEach(function (to) {
            var x = {
              id: db.nextId('T'), title: title, details: str(b.details, 4000), by: me.name, to: to,
              cat: str(b.cat, 40), pri: PRI[b.pri] ? b.pri : 'normal', due: num(b.due), est: num(b.est),
              status: 'todo', needReview: !!b.needReview && to !== me.name, created: now, updated: now,
              seenAt: 0, ackAt: 0, startedAt: 0, doneAt: 0, work: 0, runSince: 0, waitMs: 0, waitSince: 0, waitOn: '',
              subs: [], log: [], ppl: uniq([me.name, to]),
            };
            if (grp) x.grp = grp;
            if (rep) { x.rep = rep; x.series = x.id; if (!x.due) x.due = atTime(repNext(rep, '', env.day(now), cfg().weekend, env.day(now)), '17:00'); x.repFrom = env.day(x.due); }
            if (to === me.name) x.seenAt = x.ackAt = now;
            if (inbox) { x.status = 'inbox'; x.inbox = true; }
            [].concat(b.subs || []).slice(0, 30).forEach(function (s, k) { s = str(s, 200); if (s) x.subs.push({ id: 's' + (k + 1), t: s, done: false }); });
            ev(x, me.name, 'create', { to: to, due: x.due || undefined, est: x.est || undefined });
            if (b.noticeId) { n = db.notice(b.noticeId); if (n && seesN(me, n)) { x.noticeId = n.id; n.taskId = x.id; n.updated = now; touchN(n); } }
            touchT(x);
            if (to !== me.name) notify('assign', x);
          });
          return out;
        }

        if (action === 'taskAct' || action === 'taskEdit') {
          t = db.task(b.id); if (!t || !sees(me, t)) fail('not_found');
          var isTo = t.to === me.name, isBy = t.by === me.name;

          if (action === 'taskEdit') {
            if (!(isBy || L)) fail('not_allowed');
            if (!isOpen(t)) fail('closed');
            var p = b.patch || {}, ch = {};
            var set = function (k, v) { if (p[k] !== undefined && v !== t[k]) { ch[k] = { from: t[k], to: v }; t[k] = v; } };
            if (p.title !== undefined && !str(p.title, 200)) fail('need_title');
            set('title', str(p.title, 200)); set('details', str(p.details, 4000)); set('cat', str(p.cat, 40));
            set('pri', PRI[p.pri] ? p.pri : t.pri); set('due', num(p.due)); set('est', num(p.est));
            set('needReview', !!p.needReview);
            if (p.rep !== undefined) { var nr = cleanRep(p.rep); if (JSON.stringify(nr) !== JSON.stringify(t.rep || null)) { ch.rep = { from: t.rep || null, to: nr }; if (nr) { t.rep = nr; t.series = t.series || t.id; t.repFrom = t.repFrom || env.day(t.due || now); } else delete t.rep; } }
            if (ch.details) ch.details = { changed: true };
            if (Object.keys(ch).length) { ev(t, me.name, 'edit', ch); touchT(t); if (ch.due && !isTo) notify('due', t); }
            return out;
          }

          var act = b.act, note = str(b.note, 1000);
          if (act === 'comment') {
            if (!note) fail('need_note');
            var low = note.toLowerCase(), tagged = db.team().filter(function (m) {
              if (!m.active || m.name === me.name) return false;
              return [m.name, m.ar].some(function (k) { return k && low.indexOf('@' + String(k).toLowerCase()) >= 0; });
            }).map(function (m) { return m.name; });
            var cd = { text: note }; if (tagged.length) { cd.at = tagged; t.ppl = uniq((t.ppl || []).concat(tagged)); }
            ev(t, me.name, 'comment', cd); touchT(t); notify('comment', t, { by: me.name });
            if (tagged.length) notify('mention', t, { by: me.name, to: tagged, text: note });
            return out;
          }
          if (act === 'seen') { if (isTo && !t.seenAt) { t.seenAt = now; ev(t, me.name, 'seen'); touchT(t); } return out; }
          if (act === 'reopen') {
            if (isOpen(t) && t.status !== 'review') fail('bad_state');
            if (!(isBy || L || (isTo && t.status !== 'cancelled'))) fail('not_allowed');
            t.status = 'todo'; t.doneAt = 0; ev(t, me.name, 'reopen', note ? { note: note } : null); touchT(t); return out;
          }
          if (act === 'triage' || act === 'clear') { // the inbox: a quick note becomes a real task, or is thrown away
            if (t.status !== 'inbox' || !isBy) fail('bad_state');
            if (act === 'clear') { t.status = 'cancelled'; ev(t, me.name, 'clear'); touchT(t); return out; }
            var tp = b.patch || {}, nt2 = str(b.to, 120) ? activeMember(str(b.to, 120)) : me;
            if (tp.title !== undefined) { if (!str(tp.title, 200)) fail('need_title'); t.title = str(tp.title, 200); }
            if (tp.details !== undefined) t.details = str(tp.details, 4000);
            if (tp.cat !== undefined) t.cat = str(tp.cat, 40);
            if (PRI[tp.pri]) t.pri = tp.pri;
            if (tp.due !== undefined) t.due = num(tp.due);
            if (tp.est !== undefined) t.est = num(tp.est);
            var rp = cleanRep(tp.rep); if (rp) { t.rep = rp; t.series = t.id; t.repFrom = env.day(t.due || now); if (!t.due) t.due = atTime(repNext(rp, '', env.day(now), cfg().weekend, env.day(now)), '17:00'); }
            t.status = 'todo'; t.created = now; delete t.inbox;
            if (nt2.name !== me.name) { t.to = nt2.name; t.ppl = uniq([me.name, nt2.name]); t.seenAt = t.ackAt = 0; t.needReview = !!tp.needReview; }
            ev(t, me.name, 'triage', { to: t.to, due: t.due || undefined }); touchT(t);
            if (t.to !== me.name) notify('assign', t); return out;
          }
          if (act === 'plan') { // my own plan for the day: when I mean to work on it (a private note, not on the record)
            if (!isTo) fail('not_allowed');
            var pa = num(b.at); t.plan = pa ? { at: pa, day: env.day(pa) } : null; if (!pa) delete t.plan;
            t.updated = now; touchT(t); return out;
          }
          if (!isOpen(t)) fail('closed');

          if (act === 'ack') {
            if (!isTo) fail('not_allowed');
            if (!t.ackAt) { t.ackAt = now; if (!t.seenAt) t.seenAt = now; ev(t, me.name, 'ack', note ? { note: note } : null); touchT(t); }
            return out;
          }
          if (act === 'start') {
            if (!isTo) fail('not_allowed');
            if (t.status === 'review') fail('bad_state');
            if (t.runSince) return out;
            db.tasks().forEach(function (x) { // one running timer per person
              if (x.id !== t.id && x.to === me.name && x.runSince) { stopRun(x, now); ev(x, me.name, 'autopause', { for: t.id }); touchT(x); }
            });
            if (!t.ackAt) { t.ackAt = now; if (!t.seenAt) t.seenAt = now; ev(t, me.name, 'ack'); }
            stopWait(t, now);
            var first = !t.startedAt; if (first) t.startedAt = now;
            t.status = 'doing'; t.runSince = now; t.waitOn = '';
            ev(t, me.name, first ? 'start' : 'resume'); touchT(t); return out;
          }
          if (act === 'pause') {
            if (!isTo) fail('not_allowed');
            if (t.runSince) { stopRun(t, now); ev(t, me.name, 'pause', note ? { note: note } : null); touchT(t); }
            return out;
          }
          if (act === 'wait') {
            if (!(isTo || L)) fail('not_allowed');
            if (t.status === 'review') fail('bad_state');
            var on = str(b.on, 120); if (!on && !note) fail('need_note');
            stopRun(t, now); stopWait(t, now);
            t.status = 'waiting'; t.waitSince = now; t.waitOn = on;
            ev(t, me.name, 'wait', { on: on, note: note }); touchT(t); notify('wait', t, { on: on }); return out;
          }
          if (act === 'done') {
            if (!(isTo || L)) fail('not_allowed');
            if (t.status === 'review') fail('bad_state');
            stopRun(t, now); stopWait(t, now);
            if (!t.ackAt && isTo) { t.ackAt = now; if (!t.seenAt) t.seenAt = now; }
            t.doneAt = now; t.waitOn = '';
            t.status = t.needReview && !isBy ? 'review' : 'done';
            ev(t, me.name, 'done', { note: note || undefined, late: t.due && now > t.due ? true : undefined });
            touchT(t); if (!isBy) notify('done', t); repeatNext(t, me, touchT); return out;
          }
          if (act === 'approve' || act === 'return') {
            if (t.status !== 'review') fail('bad_state');
            if (!(isBy || L)) fail('not_allowed');
            if (act === 'approve') { t.status = 'done'; ev(t, me.name, 'approve', note ? { note: note } : null); }
            else { if (!note) fail('need_note'); t.status = 'doing'; t.doneAt = 0; t.returns = (t.returns || 0) + 1; ev(t, me.name, 'return', { note: note }); notify('return', t); }
            touchT(t); return out;
          }
          if (act === 'skip') { // a repeating task that will not happen this time: close it with a reason, the next one is made
            if (!(isTo || isBy || L)) fail('not_allowed');
            if (!t.rep) fail('bad_state');
            if (!note) fail('need_note');
            stopRun(t, now); stopWait(t, now); t.status = 'cancelled'; t.skipped = true;
            ev(t, me.name, 'skip', { note: note }); touchT(t); repeatNext(t, me, touchT); return out;
          }
          if (act === 'todo') { // dragged back to "To do": the timer and the waiting stop, nothing else changes
            if (!(isTo || L)) fail('not_allowed');
            if (t.status === 'review' || t.status === 'todo') fail('bad_state');
            stopRun(t, now); stopWait(t, now); t.status = 'todo'; t.waitOn = '';
            ev(t, me.name, 'backTodo'); touchT(t); return out;
          }
          if (act === 'delete') { // a task sent by mistake: the sender (or the owner) removes it; the record keeps who and why
            if (!(isBy || me.role === 'owner')) fail('not_allowed');
            stopRun(t, now); stopWait(t, now); t.status = 'deleted'; t.deletedBy = me.name; t.deletedAt = now;
            ev(t, me.name, 'delete', note ? { note: note } : null); touchT(t); return out;
          }
          if (act === 'subDel' || act === 'subEdit') {
            if (!(isTo || isBy || L)) fail('not_allowed');
            var sx = (t.subs || []).filter(function (x) { return x.id === b.sid; })[0]; if (!sx) fail('not_found');
            if (act === 'subDel') { t.subs = t.subs.filter(function (x) { return x.id !== b.sid; }); ev(t, me.name, 'subDel', { text: sx.t }); }
            else { if (!note) fail('need_note'); var was = sx.t; sx.t = note.slice(0, 200); ev(t, me.name, 'subEdit', { text: sx.t, from: was }); }
            touchT(t); return out;
          }
          if (act === 'cancel') {
            if (!(isBy || L)) fail('not_allowed');
            if (!note) fail('need_note');
            stopRun(t, now); stopWait(t, now); t.status = 'cancelled';
            ev(t, me.name, 'cancel', { note: note }); touchT(t); return out;
          }
          if (act === 'handoff') {
            if (!(isTo || isBy || L)) fail('not_allowed');
            var nt = activeMember(str(b.to, 120)); if (nt.name === t.to) fail('same_person');
            if (!note) fail('need_note');
            stopRun(t, now); stopWait(t, now);
            var from = t.to; t.to = nt.name; t.ppl = uniq((t.ppl || []).concat(nt.name));
            t.seenAt = t.ackAt = nt.name === me.name ? now : 0; t.waitOn = '';
            if (t.status !== 'review') t.status = 'todo';
            ev(t, me.name, 'handoff', { from: from, to: nt.name, note: note }); touchT(t);
            if (nt.name !== me.name) notify('assign', t, { handoff: from }); return out;
          }
          if (act === 'sub') {
            if (!(isTo || isBy || L)) fail('not_allowed');
            var s = (t.subs || []).filter(function (x) { return x.id === b.sid; })[0]; if (!s) fail('not_found');
            s.done = !!b.done; s.at = now; s.by = me.name;
            ev(t, me.name, s.done ? 'subDone' : 'subUndo', { text: s.t }); touchT(t); return out;
          }
          if (act === 'subAdd') {
            if (!(isTo || isBy || L)) fail('not_allowed');
            if (!note) fail('need_note');
            t.subs = t.subs || []; t.subs.push({ id: 's' + now.toString(36), t: note.slice(0, 200), done: false });
            ev(t, me.name, 'subAdd', { text: note.slice(0, 200) }); touchT(t); return out;
          }
          if (act === 'time') { // manual correction of the worked time: always with a reason, always on the record
            if (!(isTo || L)) fail('not_allowed');
            if (!note) fail('need_note');
            stopRun(t, now);
            var mins = Math.max(0, Math.round(Number(b.min) || 0)), was = Math.round((t.work || 0) / MIN);
            t.work = mins * MIN; t.timeEdited = true;
            ev(t, me.name, 'time', { from: was, to: mins, note: note }); touchT(t); return out;
          }
          fail('bad_action');
        }

        if (action === 'noticeNew') {
          var subject = str(b.subject, 300); if (!subject) fail('need_title');
          var to = uniq([].concat(b.to || [])).filter(function (x) { return x !== me.name; });
          if (!to.length) fail('bad_person'); to.forEach(activeMember);
          var said = num(b.saidAt); if (!said || said > now) said = now;
          n = { id: db.nextId('N'), at: now, saidAt: said, by: me.name, to: to, subject: subject, details: str(b.details, 3000),
            channel: CHANNELS[b.channel] ? b.channel : 'verbal', acks: {}, seen: {}, updated: now };
          db.log({ at: now, who: me.name, kind: 'notice', id: n.id, title: subject, action: 'told', details: { to: to, channel: n.channel, saidAt: said !== now ? said : undefined } });
          touchN(n); notify('notice', n); return out;
        }
        if (action === 'noticeAck' || action === 'noticeSeen') {
          [].concat(b.id || b.ids || []).forEach(function (id) {
            n = db.notice(id); if (!n || n.to.indexOf(me.name) < 0) return;
            if (action === 'noticeSeen') { if (!n.seen[me.name]) { n.seen[me.name] = now; n.updated = now; touchN(n); } return; }
            if (n.acks[me.name]) return;
            n.acks[me.name] = { at: now, note: str(b.note, 500) }; if (!n.seen[me.name]) n.seen[me.name] = now; n.updated = now;
            db.log({ at: now, who: me.name, kind: 'notice', id: n.id, title: n.subject, action: 'ack', details: str(b.note, 500) });
            touchN(n); notify('noticeAck', n, { by: me.name });
          });
          return out;
        }

        if (action === 'check') {
          var day = env.day(now), rid = str(b.rid, 40);
          r = db.routines().filter(function (x) { return x.id === rid; })[0];
          if (!r || routinesFor(me, day, [r]).length === 0) fail('not_found');
          var doc = db.checks(day, day).filter(function (x) { return x.name === me.name; })[0] || { day: day, name: me.name, items: {}, off: false };
          var st = b.st === 'done' || b.st === 'skip' ? b.st : '';
          if (st === 'skip' && !str(b.note, 300)) fail('need_note');
          if (st) { doc.items[rid] = { st: st, at: now, note: str(b.note, 300) }; if (r.time && env.hm(now) > r.time) doc.items[rid].late = true; }
          else delete doc.items[rid];
          doc.updated = now; db.putCheck(doc); out.checks = [doc];
          db.log({ at: now, who: me.name, kind: 'routine', id: rid, title: r.title, action: st || 'untick', details: str(b.note, 300) });
          return out;
        }
        if (action === 'dayOff') {
          var who = str(b.name, 120) || me.name; if (who !== me.name && !L) fail('not_allowed');
          var d2 = env.day(now);
          var doc2 = db.checks(d2, d2).filter(function (x) { return x.name === who; })[0] || { day: d2, name: who, items: {}, off: false };
          doc2.off = !!b.off; doc2.updated = now; db.putCheck(doc2); out.checks = [doc2];
          db.log({ at: now, who: me.name, kind: 'routine', id: '', title: who, action: doc2.off ? 'dayOff' : 'dayOn', details: '' });
          return out;
        }
        if (action === 'routineSave') {
          if (!L) fail('not_allowed');
          var rt = str(b.title, 200); if (!rt) fail('need_title');
          var old = b.id ? db.routines().filter(function (x) { return x.id === b.id; })[0] : null;
          r = old || { id: db.nextId('R'), by: me.name, created: now, fromDay: env.day(now) };
          r.title = rt; r.details = str(b.details, 1000);
          r.time = /^\d\d:\d\d$/.test(b.time || '') ? b.time : '';
          r.days = uniq([].concat(b.days || []).map(Number).filter(function (x) { return x >= 0 && x <= 6; }).map(function (x) { return x + 1; })).map(function (x) { return x - 1; });
          r.people = uniq([].concat(b.people || []).map(function (x) { return str(x, 120); }));
          r.groups = uniq([].concat(b.groups || []).map(function (x) { return str(x, 60); }));
          var active = b.active !== false;
          if (!active && r.active !== false) r.endDay = env.day(now);
          if (active) r.endDay = '';
          r.active = active; r.updated = now;
          db.putRoutine(r); out.routines = db.routines();
          db.log({ at: now, who: me.name, kind: 'routine', id: r.id, title: r.title, action: old ? (active ? 'edit' : 'stop') : 'create', details: '' });
          return out;
        }

        if (action.indexOf('lc') === 0) return lifecycle(me, action, b, out, touchT);

        if (action === 'kudos') { // "thank you, colleague": public, a few a week, never to yourself
          if (!db.kudos) fail('bad_action');
          var kt = activeMember(str(b.to, 120)); if (kt.name === me.name) fail('same_person');
          var why = str(b.note, 200); if (!why) fail('need_note');
          var wk = weekOf(env.day(now), cfg().weekStart), mineK = db.kudos().filter(function (k) { return k.by === me.name; });
          if (mineK.filter(function (k) { var d = env.day(k.at); return d >= wk.from && d < wk.to; }).length >= KUDOS_WEEK) fail('kudos_week');
          if (mineK.some(function (k) { return k.to === kt.name && env.day(k.at) === env.day(now); })) fail('kudos_today');
          var kx = { id: db.nextId('K'), at: now, by: me.name, to: kt.name, note: why };
          if (b.taskId) { t = db.task(str(b.taskId, 40)); if (t && sees(me, t)) kx.taskId = t.id; }
          db.putKudos(kx); out.kudos = [kx];
          db.log({ at: now, who: me.name, kind: 'kudos', id: kx.id, title: kt.name, action: 'thanks', details: why });
          notify('kudos', kx); return out;
        }
        if (action === 'memberSave') {
          if (me.role !== 'owner') fail('not_allowed');
          var nm = str(b.name, 120), em = str(b.email, 200).toLowerCase(); if (!nm) fail('need_title');
          if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) fail('bad_email');
          if (em && db.team().some(function (x) { return x.name !== nm && x.email === em; })) fail('email_used');
          var role = b.role === 'owner' || b.role === 'lead' ? b.role : 'member';
          var act2 = b.active !== false;
          if (nm === me.name && (role !== 'owner' || !act2)) fail('keep_owner');
          db.saveMember({ name: nm, ar: str(b.ar, 120), email: em, role: role, group: str(b.group, 60), active: act2 });
          out.team = db.team();
          db.log({ at: now, who: me.name, kind: 'team', id: '', title: nm, action: 'save', details: { role: role, group: str(b.group, 60), active: act2 } });
          return out;
        }
        if (action === 'configSave') {
          if (me.role !== 'owner') fail('not_allowed');
          var c2 = cfg(), q = b.config || {};
          if (Array.isArray(q.cats)) c2.cats = uniq(q.cats.map(function (x) { return str(x, 40); })).slice(0, 30);
          if (Array.isArray(q.groups)) c2.groups = uniq(q.groups.map(function (x) { return str(x, 60); })).slice(0, 30);
          if (num(q.maxRunHours)) c2.maxRunHours = Math.min(24, num(q.maxRunHours));
          if (num(q.nudgeMin)) c2.nudgeMin = Math.max(10, num(q.nudgeMin));
          if (q.mailAssign === 'all' || q.mailAssign === 'high' || q.mailAssign === 'none') c2.mailAssign = q.mailAssign;
          if (q.mailDigest !== undefined) c2.mailDigest = !!q.mailDigest;
          if (q.appUrl !== undefined) c2.appUrl = str(q.appUrl, 300);
          if (q.account !== undefined) c2.account = str(q.account, 60);
          if (q.gamify !== undefined) c2.gamify = !!q.gamify;
          if (q.boardMode === 'all' || q.boardMode === 'top') c2.boardMode = q.boardMode;
          if (num(q.teamGoal)) c2.teamGoal = Math.min(100, num(q.teamGoal));
          if (q.buddy !== undefined) c2.buddy = !!q.buddy;
          db.setConfig(c2); out.config = c2; return out;
        }
        fail('bad_action');
      } catch (e) {
        if (e && e.tm) return { ok: false, error: e.tm };
        throw e;
      }
    }

    // ---------- repeating tasks: when one is done (or skipped) the next copy is made once ----------
    function repeatNext(t, me, touchT) {
      if (!t.rep || t.repNext) return;
      var to = member(t.to) && member(t.to).active ? t.to : t.by;
      if (!member(to) || !member(to).active) return;
      var now = env.now(), lastDay = t.due ? env.day(t.due) : env.day(now), hm = t.due ? env.hm(t.due) : '17:00';
      var day = repNext(t.rep, lastDay, env.day(now), cfg().weekend, t.repFrom || lastDay); if (!day) return;
      var x = {
        id: db.nextId('T'), title: t.title, details: t.details, by: t.by, to: to, cat: t.cat, pri: t.pri, due: atTime(day, hm), est: t.est,
        status: 'todo', needReview: t.needReview && to !== t.by, created: now, updated: now,
        seenAt: 0, ackAt: 0, startedAt: 0, doneAt: 0, work: 0, runSince: 0, waitMs: 0, waitSince: 0, waitOn: '',
        subs: (t.subs || []).map(function (s, k) { return { id: 's' + (k + 1), t: s.t, done: false }; }), log: [], ppl: uniq([t.by, to]),
        rep: t.rep, series: t.series || t.id, repFrom: t.repFrom || lastDay, prev: t.id,
      };
      if (to === t.by) x.seenAt = x.ackAt = now;
      ev(x, 'system', 'repeat', { from: t.id, to: to, due: x.due });
      t.repNext = x.id; ev(t, 'system', 'repeatNext', { id: x.id, due: x.due });
      touchT(x); touchT(t);
      if (to !== t.by) notify('assign', x, { repeat: true });
    }

    // ---------- agent lifecycle (accounts, batches, and the SOP steps they generate) ----------
    function workDays(day, n) { // move n working days (the weekend is skipped), n may be negative
      var we = cfg().weekend || [5, 6], d = day, step = n < 0 ? -1 : 1, left = Math.abs(n);
      while (left > 0) { d = addDays(d, step); if (we.indexOf(weekday(d)) < 0) left--; }
      return d;
    }
    function atTime(day, hm) {
      if (env.at) return env.at(day, hm);
      return Date.parse(day + 'T' + hm + ':00+02:00');
    }
    function roleHolder(acc, role, fallback) {
      var n = acc && acc.roles ? acc.roles[role] : '';
      var m = n && member(n);
      return m && m.active ? m.name : fallback;
    }
    function lcTask(me, acc, bt, step, extra) {
      var to = roleHolder(acc, step.r, bt.by), now = env.now();
      if (!member(to) || !member(to).active) to = me.name;
      var anchor = extra && extra.day ? extra.day : bt.dates[step.a];
      var due = anchor ? atTime(workDays(anchor, step.o || 0), step.hm || '17:00') : 0;
      // an agent event never starts out late: a step that would fall before today is due today
      if (extra && extra.agent && due && due < now) due = Math.max(due, atTime(env.day(now), step.hm || '17:00'));
      var title = (extra && extra.title ? extra.title : step.t) + ' · ' + bt.name + ' · ' + acc.name;
      var x = {
        id: db.nextId('T'), title: title.slice(0, 200), details: (step.d || '') + (to !== roleHolder(acc, step.r, '') && step.r !== 'LD' ? (step.d ? '\n' : '') + '(' + LC_ROLE[step.r] + ' step: no ' + LC_ROLE[step.r] + ' person set for this account, so it came to you.)' : ''),
        by: bt.by, to: to, cat: 'Lifecycle', pri: step.pri || 'normal', due: due, est: step.est || 0,
        status: 'todo', needReview: false, created: now, updated: now,
        seenAt: 0, ackAt: 0, startedAt: 0, doneAt: 0, work: 0, runSince: 0, waitMs: 0, waitSince: 0, waitOn: '',
        subs: [], log: [], ppl: uniq([bt.by, to]),
        lc: { batch: bt.id, acc: acc.id, k: step.k, st: step.st, a: step.a, o: step.o || 0, mail: step.mail || '', agent: extra && extra.agent || '' },
      };
      if (to === me.name) x.seenAt = x.ackAt = now;
      (step.subs || []).forEach(function (s2, k) { x.subs.push({ id: 's' + (k + 1), t: s2, done: false }); });
      ev(x, me.name, 'create', { to: to, due: x.due || undefined });
      bt.tasks.push(x.id);
      return x;
    }
    function lcAgentEvent(me, acc, bt, ag, ev2, day, touchT) {
      (LC_EVENTS[ev2] || []).forEach(function (step) {
        var t = lcTask(me, acc, bt, step, { agent: ag.name, title: step.t.replace('{agent}', ag.name), day: day });
        touchT(t); if (t.to !== me.name) notify('assign', t);
      });
    }
    function lifecycle(me, action, b, out, touchT) {
      if (!isLead(me)) fail('not_allowed');
      var now = env.now(), acc, bt;
      function done() { out.accounts = db.accounts(); out.batches = db.batches(); return out; }
      function lcLog(id, title, a, d) { db.log({ at: now, who: me.name, kind: 'lifecycle', id: id, title: title, action: a, details: d || '' }); }

      if (action === 'lcAccountSave') {
        var name = str(b.name, 80); if (!name) fail('need_title');
        acc = b.id ? db.accounts().filter(function (x) { return x.id === b.id; })[0] : null;
        if (b.id && !acc) fail('not_found');
        acc = acc || { id: db.nextId('A'), created: now, by: me.name, pack: {}, active: true };
        acc.name = name;
        var roles = {}; Object.keys(LC_ROLE).forEach(function (r) { var n = str((b.roles || {})[r], 120); if (n && member(n)) roles[r] = n; });
        acc.roles = roles;
        var em = {}; ['it', 'rtm', 'hr', 'qa', 'tl', 'am'].forEach(function (k) { em[k] = str((b.emails || {})[k], 300).toLowerCase(); });
        acc.emails = em;
        acc.accessOwner = b.accessOwner === 'WFM' ? 'WFM' : 'IT';
        acc.sys1 = str(b.sys1, 300); acc.sys2 = str(b.sys2, 300);
        acc.active = b.active !== false; acc.updated = now;
        db.putAccount(acc); lcLog(acc.id, acc.name, b.id ? 'accountEdit' : 'accountNew');
        out.account = acc.id; return done();
      }
      if (action === 'lcPack') {
        acc = db.accounts().filter(function (x) { return x.id === b.id; })[0]; if (!acc) fail('not_found');
        var key = str(b.key, 4); if (!/^A[1-9]$/.test(key)) fail('bad_action');
        acc.pack = acc.pack || {};
        if (b.done) acc.pack[key] = { at: now, by: me.name, note: str(b.note, 300) }; else delete acc.pack[key];
        acc.updated = now; db.putAccount(acc); lcLog(acc.id, acc.name, b.done ? 'packTick' : 'packUntick', key);
        return done();
      }
      if (action === 'lcBatchNew') {
        acc = db.accounts().filter(function (x) { return x.id === b.acc; })[0]; if (!acc) fail('not_found');
        var bn = str(b.name, 80); if (!bn) fail('need_title');
        var dates = lcDates(b.dates); if (!dates.train) fail('need_date');
        bt = { id: db.nextId('B'), acc: acc.id, name: bn, by: me.name, created: now, updated: now, dates: dates, hire: !!b.hire,
          agents: [], gates: {}, tasks: [], log: [{ at: now, by: me.name, a: 'create' }] };
        [].concat(b.agents || []).slice(0, 60).forEach(function (a) { var ag = lcAgentFrom(a, now, me); if (ag) bt.agents.push(ag); });
        LC_STEPS.forEach(function (step) {
          if (step.hire && !bt.hire) return;
          var t = lcTask(me, acc, bt, step); touchT(t); if (t.to !== me.name) notify('assign', t);
        });
        db.putBatch(bt); lcLog(bt.id, bt.name + ' · ' + acc.name, 'batchNew', { agents: bt.agents.length, tasks: bt.tasks.length });
        out.batch = bt.id; return done();
      }
      bt = db.batch(str(b.batch || b.id, 40)); if (!bt) fail('not_found');
      acc = db.accounts().filter(function (x) { return x.id === bt.acc; })[0]; if (!acc) fail('not_found');

      if (action === 'lcBatchEdit') {
        var nb = str(b.name, 80); if (nb) bt.name = nb;
        var nd = lcDates(b.dates), changed = {};
        Object.keys(nd).forEach(function (k) { if (nd[k] && nd[k] !== bt.dates[k]) { changed[k] = { from: bt.dates[k] || '', to: nd[k] }; bt.dates[k] = nd[k]; } });
        if (Object.keys(changed).length) {
          // open steps follow the new dates; finished ones keep their record
          bt.tasks.forEach(function (id) {
            var t = db.task(id); if (!t || !t.lc || t.lc.agent || !isOpen(t) || !changed[t.lc.a]) return;
            var due = atTime(workDays(bt.dates[t.lc.a], t.lc.o || 0), '17:00');
            if (due !== t.due) { ev(t, me.name, 'edit', { due: { from: t.due, to: due } }); t.due = due; touchT(t); }
          });
          bt.log.push({ at: now, by: me.name, a: 'dates', d: changed });
        }
        bt.updated = now; db.putBatch(bt); lcLog(bt.id, bt.name, 'batchEdit', changed);
        return done();
      }
      if (action === 'lcAgent') {
        var i = Number(b.i), ag;
        if (b.add) { ag = lcAgentFrom(b.agent || {}, now, me); if (!ag) fail('need_title'); if (bt.agents.some(function (x) { return x.name === ag.name; })) fail('same_person'); bt.agents.push(ag); bt.log.push({ at: now, by: me.name, a: 'agentAdd', d: { name: ag.name } }); }
        else {
          ag = bt.agents[i]; if (!ag) fail('not_found');
          var p2 = b.patch || {};
          ['hrId', 'shift', 'mentor', 'email'].forEach(function (k) { if (p2[k] !== undefined) ag[k] = str(p2[k], 120); });
          var st = str(p2.status, 20);
          if (st && st !== ag.status) {
            if (!LC_STATUS[st]) fail('bad_action');
            if ((st === 'dropped' || st === 'left') && !str(p2.note, 300)) fail('need_note');
            var day = /^\d{4}-\d\d-\d\d$/.test(p2.day || '') ? p2.day : env.day(now);
            ag.log = ag.log || []; ag.log.push({ at: now, by: me.name, from: ag.status, to: st, day: day, note: str(p2.note, 300) });
            ag.status = st; ag.statusAt = now; if (st === 'left') ag.lastDay = day;
            if (LC_EVENTS[st]) lcAgentEvent(me, acc, bt, ag, st, day, touchT);
          }
        }
        bt.updated = now; db.putBatch(bt); lcLog(bt.id, bt.name, 'agent', { name: ag.name, status: ag.status });
        return done();
      }
      if (action === 'lcAgentsBulk') {
        var to2 = str(b.status, 20); if (!LC_STATUS[to2] || LC_EVENTS[to2] || to2 === 'dropped' || to2 === 'left') fail('bad_action');
        var from2 = [].concat(b.from || []);
        bt.agents.forEach(function (ag2) {
          if (from2.indexOf(ag2.status) < 0) return;
          ag2.log = ag2.log || []; ag2.log.push({ at: now, by: me.name, from: ag2.status, to: to2, day: env.day(now) }); ag2.status = to2; ag2.statusAt = now;
        });
        bt.updated = now; db.putBatch(bt); lcLog(bt.id, bt.name, 'agentsBulk', to2);
        return done();
      }
      if (action === 'lcGate') {
        var stg = Number(b.st); if (!(stg >= 1 && stg <= 6)) fail('bad_action');
        if (b.open) { delete bt.gates[stg]; bt.log.push({ at: now, by: me.name, a: 'gateOpen', d: { st: stg } }); }
        else {
          var left = bt.tasks.map(function (id) { return db.task(id); }).filter(function (t) { return t && t.lc && t.lc.st === stg && !t.lc.agent && isOpen(t); });
          var note = str(b.note, 500);
          if (left.length && !note) fail('gate_open_tasks');
          bt.gates[stg] = { at: now, by: me.name, note: note, exception: left.length ? left.map(function (t) { return t.id; }) : undefined };
          bt.log.push({ at: now, by: me.name, a: 'gate', d: { st: stg, exception: left.length || undefined, note: note || undefined } });
        }
        bt.updated = now; db.putBatch(bt); lcLog(bt.id, bt.name, b.open ? 'gateOpen' : 'gate', { st: stg, note: str(b.note, 500) });
        return done();
      }
      fail('bad_action');
    }
    function lcDates(d) {
      d = d || {}; var o = {};
      ['train', 'shadow', 'nest', 'cert'].forEach(function (k) { if (/^\d{4}-\d\d-\d\d$/.test(d[k] || '')) o[k] = d[k]; });
      return o;
    }
    function lcAgentFrom(a, now, me) {
      var nm = str(a.name, 120); if (!nm) return null;
      return { name: nm, hrId: str(a.hrId, 40), email: str(a.email, 200).toLowerCase(), shift: str(a.shift, 60), mentor: str(a.mentor, 120), status: 'training', statusAt: now, log: [{ at: now, by: me.name, to: 'training' }] };
    }
    function pendingAck(n) { return n.to.some(function (x) { return !n.acks[x]; }); }
    return { run: run, cfg: cfg };
  }



  // ---------- the agent lifecycle SOP (TS-LD-SOP-001): the steps every batch goes through ----------
  // r = who does it (the account names a person per role), a = the date it hangs on, o = working days from that date,
  // mail = the ready email that goes with it. hire = only when the batch starts from hiring.
  var LC_ROLE = { HR: 'HR', LD: 'L&D', QA: 'Quality', OPS: 'Operations / TL', WFM: 'WFM / RTM' };
  var LC_STAGES = ['Account readiness', 'Sourcing', 'Selection', 'Onboarding', 'Training', 'Nesting', 'Certification', 'Production', 'Performance', 'Development', 'Exit'];
  var LC_STATUS = { training: 1, shadowing: 1, nesting: 1, certified: 1, dropped: 1, left: 1 };
  var LC_STEPS = [
    { k: 'pool', st: 1, r: 'HR', a: 'train', o: -20, est: 60, hire: 1, t: 'Check the internal pool and plan sourcing (1.2 to 1.5x the seats)' },
    { k: 'ad', st: 1, r: 'HR', a: 'train', o: -18, est: 45, hire: 1, t: "Publish the job ad from the account's hiring profile" },
    { k: 'assess', st: 2, r: 'LD', a: 'train', o: -10, est: 240, hire: 1, t: "Assess candidates against the account's minimum skills to hire", subs: ['Tests scored against the hiring profile thresholds', 'One role play scored with the rubric', 'Results shared with HR'] },
    { k: 'offers', st: 2, r: 'HR', a: 'train', o: -6, est: 120, hire: 1, t: 'Send offers and collect signed contracts (plus a reserve list)' },
    { k: 'w1', st: 3, r: 'HR', a: 'train', o: -3, est: 20, mail: 'w1', t: 'Request training access (wave 1) from IT' },
    { k: 'file', st: 3, r: 'HR', a: 'train', o: 0, est: 120, hm: '12:00', t: 'Complete employee files and run company induction', subs: ['Contracts and documents', 'Code of conduct, confidentiality and data protection signed', 'Payroll set-up', 'Induction: policies, attendance, leave, penalties, grievance'] },
    { k: 'handover', st: 3, r: 'HR', a: 'train', o: 0, est: 20, hm: '12:00', mail: 'handover', t: 'Hand the batch over to L&D (names, IDs, assessment scores, needs)' },
    { k: 'logins', st: 3, r: 'LD', a: 'train', o: 0, est: 30, hm: '13:00', t: 'Test every training login on day 1' },
    { k: 'buddy', st: 3, r: 'OPS', a: 'train', o: 0, est: 20, t: 'Assign a buddy from the tenured agents to each new agent' },
    { k: 'quiz', st: 4, r: 'LD', a: 'shadow', o: -1, est: 0, t: 'Track attendance and daily quizzes (remediation after two days below 70%)' },
    { k: 'w2', st: 4, r: 'LD', a: 'shadow', o: -3, est: 20, mail: 'w2', t: 'Send the go-live access list (wave 2), continuing agents only' },
    { k: 'seats', st: 4, r: 'OPS', a: 'shadow', o: -2, est: 30, t: 'Arrange shadowing seats with certified agents' },
    { k: 'exam', st: 4, r: 'LD', a: 'shadow', o: -1, est: 180, t: 'Run the end-of-training exam and role play', subs: ['Written exam (pass mark from the Account Pack)', 'Price and compliance questions all correct', 'One scored role play', 'Retake within 48 hours for anyone who failed'] },
    { k: 'w2test', st: 4, r: 'LD', a: 'shadow', o: -1, est: 30, hm: '16:00', t: 'Test live logins for every continuing agent' },
    { k: 'nestprep', st: 5, r: 'OPS', a: 'nest', o: -1, est: 30, t: 'Assign nesting coach and mentors, and set the nesting ramp targets' },
    { k: 'nestmail', st: 5, r: 'LD', a: 'nest', o: 0, est: 15, hm: '11:00', mail: 'nest', t: 'Send the nesting notification to WFM / RTM' },
    { k: 'nestflag', st: 5, r: 'WFM', a: 'nest', o: 0, est: 10, hm: '13:00', t: 'Mark the agents as Nesting in schedules and reports' },
    { k: 'nestqa', st: 5, r: 'QA', a: 'cert', o: -2, est: 60, t: 'Evaluate every nesting agent at least once before nomination (weekly if nesting is longer than a week)' },
    { k: 'nominate', st: 5, r: 'OPS', a: 'cert', o: -1, est: 15, mail: 'nominate', t: 'Nominate the agents who met the nesting exit criteria for certification' },
    { k: 'certify', st: 6, r: 'QA', a: 'cert', o: 0, est: 240, t: 'Run certification: random eligible live calls plus one role play', subs: ['Only eligible calls, picked at random', 'Each call at or above the pass mark, no critical error', 'Certificate signed by Quality and the Account Manager'] },
  ];
  var LC_EVENTS = {
    certified: [
      { k: 'certmail', st: 6, r: 'LD', o: 0, est: 10, mail: 'cert', t: 'Tell WFM / RTM that {agent} is certified (switch to Production)' },
      { k: 'firstmonth', st: 7, r: 'QA', o: 5, est: 30, t: 'Weekly evaluations for {agent} in the first month of production' },
    ],
    dropped: [
      { k: 'dropmail', st: 4, r: 'LD', o: 0, est: 10, pri: 'high', mail: 'drop', t: "Close {agent}'s access today (left training)" },
    ],
    left: [
      { k: 'exitmail', st: 10, r: 'HR', o: -1, est: 10, pri: 'high', mail: 'exit', t: "Ask IT to revoke {agent}'s access on the last working day" },
      { k: 'exitint', st: 10, r: 'HR', o: 0, est: 30, t: 'Exit interview for {agent} (reason coded)' },
      { k: 'handfu', st: 10, r: 'OPS', o: 0, est: 20, t: "Hand over {agent}'s open follow-ups and customer promises" },
      { k: 'clear', st: 10, r: 'HR', o: 2, est: 30, t: 'Clearance, final settlement and rehire flag for {agent}', subs: ['Equipment, badge and client data returned', 'Final settlement', 'Rehire flag recorded'] },
    ],
  };

  // ---------- the league: points, streaks and badges, worked out only from stamped facts ----------
  // Fair by design: tasks you give yourself earn nothing, nothing is ever taken away, it resets every week,
  // and people are ranked against their own group (agents with agents, leads with leads).
  var PTS = { ack: 2, done: 5, ontime: 5, clean: 3, rtOn: 2, rtLate: 1, rtFull: 5, told: 1, kudos: 3 };
  var KUDOS_WEEK = 3, KUDOS_PAID = 5; // each person gives up to 3 thanks a week; up to 5 received ones earn points
  function addDays(day, n) { var d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function weekOf(day, start) { var k = (weekday(day) - start + 7) % 7; var a = addDays(day, -k); return { from: a, to: addDays(a, 7) }; }
  function scoreRange(db, env, cfg, from, to) {
    var team = db.team().filter(function (m) { return m.active; }), P = {}, nudge = cfg.nudgeMin * MIN;
    team.forEach(function (m) { P[m.name] = { name: m.name, group: m.group, pts: 0, why: {}, done: 0, ontime: 0, late: 0, acks: 0, ackMs: 0, clean: 0, returned: 0, rtDays: 0, rtFull: 0 }; });
    function give(n, k, v) { var p = P[n]; if (!p) return; p.pts += v; p.why[k] = (p.why[k] || 0) + v; }
    function inR(at) { var d = env.day(at); return d >= from && d < to; }
    db.tasks().forEach(function (t) {
      var holder = '', since = 0, returnedCycle = false, paid = {};
      t.log.forEach(function (e) {
        var d = e.d || {};
        if (e.a === 'create') { holder = d.to || t.to; since = e.at; }
        if (e.a === 'handoff') { holder = d.to; since = e.at; }
        if (holder === t.by && e.a !== 'approve') return; // own tasks earn nothing
        if (e.a === 'ack' && e.by === holder && inR(e.at)) { var w = e.at - since; P[holder] && (P[holder].acks++, P[holder].ackMs += w); if (w <= nudge) give(holder, 'ack', PTS.ack); }
        if (e.a === 'done' && e.by === holder && inR(e.at) && !paid[holder]) {
          paid[holder] = 1;
          give(holder, 'done', PTS.done); P[holder] && P[holder].done++;
          if (t.due) { if (!d.late) { give(holder, 'ontime', PTS.ontime); P[holder] && P[holder].ontime++; } else if (P[holder]) P[holder].late++; }
        }
        if (e.a === 'return') { returnedCycle = true; if (inR(e.at) && P[holder]) P[holder].returned++; }
        if (e.a === 'approve' && inR(e.at) && holder !== t.by) { if (!returnedCycle) { give(holder, 'clean', PTS.clean); P[holder] && P[holder].clean++; } returnedCycle = false; }
      });
    });
    db.notices().forEach(function (n) {
      if (!inR(n.at)) return;
      n.to.forEach(function (p) { var a = n.acks[p]; if (a && a.at - n.at <= nudge) give(p, 'told', PTS.told); });
    });
    if (db.kudos) { var got = {}; db.kudos().filter(function (k) { return inR(k.at); }).sort(function (a, b) { return a.at - b.at; }).forEach(function (k) { got[k.to] = (got[k.to] || 0) + 1; if (got[k.to] <= KUDOS_PAID) give(k.to, 'kudos', PTS.kudos); }); }
    var routines = db.routines();
    db.checks(from, addDays(to, -1)).forEach(function (c) {
      var m = team.filter(function (x) { return x.name === c.name; })[0]; if (!m || c.off) return;
      var list = routinesFor(m, c.day, routines); if (!list.length) return;
      var handled = 0;
      list.forEach(function (r) { var it = c.items[r.id]; if (!it) return; handled++; if (it.st === 'done') give(c.name, it.late ? 'rtLate' : 'rtOn', it.late ? PTS.rtLate : PTS.rtOn); });
      P[c.name].rtDays++;
      if (handled === list.length) { P[c.name].rtFull++; give(c.name, 'rtFull', PTS.rtFull); }
    });
    return P;
  }
  // Days in a row with the whole routine handled. Days with no routine, days off and today (while it is still going) never break it.
  function streakOf(db, env, m, today) {
    var routines = db.routines(), docs = db.checks(addDays(today, -60), today), n = 0;
    for (var k = 0; k <= 60; k++) {
      var day = addDays(today, -k), list = routinesFor(m, day, routines);
      if (!list.length) continue;
      var c = docs.filter(function (x) { return x.day === day && x.name === m.name; })[0];
      if (c && c.off) continue;
      var full = !!c && list.every(function (r) { return c.items[r.id]; });
      if (full) n++; else if (k > 0) break;
    }
    return n;
  }
  function league(db, env, cfg, me) {
    var today = env.day(env.now()), wk = weekOf(today, cfg.weekStart), prev = { from: addDays(wk.from, -7), to: wk.from };
    var cur = scoreRange(db, env, cfg, wk.from, wk.to), last = scoreRange(db, env, cfg, prev.from, prev.to);
    var rows = Object.keys(cur).map(function (k) {
      var p = cur[k], m = db.team().filter(function (x) { return x.name === k; })[0], b = [];
      p.streak = streakOf(db, env, m, today);
      if (p.acks >= 3 && p.ackMs / p.acks <= 10 * MIN) b.push('fast');
      if (p.ontime >= 5 && !p.late) b.push('ontime');
      if (p.rtDays >= 3 && p.rtFull === p.rtDays) b.push('routine');
      if (p.streak >= 5) b.push('streak');
      if (p.clean >= 2 && !p.returned) b.push('clean');
      p.badges = b; p.lastPts = last[k] ? last[k].pts : 0;
      return p;
    });
    var champs = {};
    Object.keys(last).forEach(function (k) { var p = last[k], g = p.group || '-'; if (p.pts > 0 && (!champs[g] || p.pts > champs[g].pts)) champs[g] = { name: k, pts: p.pts }; });
    // the team's goal: share of tasks finished on time this week
    var withDue = rows.reduce(function (s, r) { return s + r.ontime + r.late; }, 0), onT = rows.reduce(function (s, r) { return s + r.ontime; }, 0);
    var team = { goal: cfg.teamGoal, onTime: withDue ? Math.round(onT / withDue * 100) : null, done: rows.reduce(function (s, r) { return s + r.done; }, 0), pts: rows.reduce(function (s, r) { return s + r.pts; }, 0) };
    var L = isLead(me), mine = rows.filter(function (r) { return r.name === me.name; })[0];
    if (!L) { // members: their own breakdown, everyone's points only if the owner allows it
      rows = rows.map(function (r) { return r.name === me.name ? r : { name: r.name, group: r.group, pts: r.pts, badges: r.badges, streak: r.streak, lastPts: r.lastPts }; });
      if (cfg.boardMode === 'top') {
        var mineG = rows.filter(function (r) { return r.group === (mine && mine.group); }).sort(function (a, b) { return b.pts - a.pts; });
        rows = mineG.filter(function (r, i) { return i < 3 || r.name === me.name; }).map(function (r) { r.rank = mineG.indexOf(r) + 1; return r; });
      }
    }
    return { week: wk, rows: rows, champs: champs, team: team, pts: PTS, on: cfg.gamify !== false, mode: cfg.boardMode };
  }

  return { KUDOS_WEEK: KUDOS_WEEK, cleanRep: cleanRep, repNext: repNext, repHit: repHit, LC_ROLE: LC_ROLE, LC_STAGES: LC_STAGES, LC_STEPS: LC_STEPS, LC_EVENTS: LC_EVENTS, LC_STATUS: LC_STATUS, league: league, weekOf: weekOf, addDays: addDays, PTS: PTS, make: make, memdb: memdb, breakdown: breakdown, routinesFor: routinesFor, overdue: overdue, isOpen: isOpen, isLead: isLead, weekday: weekday, DEFAULT_CFG: DEFAULT_CFG };
})();
if (typeof module !== 'undefined') module.exports = TM;
