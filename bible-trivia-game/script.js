/* NGJC "Who Said It?" Bible Trivia 1.0.1. Vanilla JS, no external requests, no cookies, no tracking.
   localStorage only keeps the Endless best streak and the last Daily result on this device. */
(function () {
  'use strict';
  var root = document.querySelector('[data-ngjc-bt]');
  if (!root) return;
  var dataEl = document.getElementById('ngjc-bt-data');
  var DATA;
  try { DATA = JSON.parse(dataEl.textContent).questions; } catch (e) { return; }
  if (!DATA || !DATA.length) return;

  var PAGE_URL = 'https://narrowgatejc.com/bible-trivia-game/';
  var TYPE_LABEL = { who: 'Who Said It?', book: 'Guess the Book', mixed: 'Bible Trivia' };
  var DIFF_LABEL = { easy: 'Easy', medium: 'Medium', challenge: 'Challenge' };
  var TOPIC_LABEL = { who: 'Who Said It?', book: 'Guess the Book', ot: 'Old Testament', gospels: 'Four Gospels', acts: 'Acts & Epistles', people: 'People & Places' };
  var LETTERS = ['A', 'B', 'C', 'D'];

  function $(sel, el) { return (el || root).querySelector(sel); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }

  /* Seeded random (mulberry32) so the Daily Challenge is the same for everyone on the same date. */
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(arr, rnd) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function prettyDate(d) { try { return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); } catch (e) { return todayKey(d); } }

  function dailySet() {
    var rnd = mulberry32(hashStr('ngjc-trivia-' + todayKey()));
    var pick = [];
    [['who', 4], ['book', 3], ['mixed', 3]].forEach(function (p) {
      var pool = shuffle(DATA.filter(function (q) { return q.type === p[0]; }), rnd);
      /* Spread difficulty: at least one easy and one challenge where possible. */
      var chosen = [];
      ['easy', 'medium', 'challenge'].forEach(function (d) { var f = pool.filter(function (q) { return q.difficulty === d && chosen.indexOf(q) < 0; })[0]; if (f && chosen.length < p[1]) chosen.push(f); });
      pool.forEach(function (q) { if (chosen.length < p[1] && chosen.indexOf(q) < 0) chosen.push(q); });
      pick = pick.concat(chosen);
    });
    return shuffle(pick, rnd).map(function (q) { return { q: q, choices: shuffle(q.choices, rnd) }; });
  }

  var stage = $('#bt-stage');
  var modeBtns = root.querySelectorAll('.bt-mode');
  var state = { mode: 'daily', handoff: false };

  function setMode(m) {
    state.mode = m;
    state.handoff = false;
    Array.prototype.forEach.call(modeBtns, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === m ? 'true' : 'false'); });
    if (m === 'daily') startDaily();
    else if (m === 'endless') startEndless();
    else startGroup();
  }
  Array.prototype.forEach.call(modeBtns, function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); }); });

  function questionHTML(item, n, total, extra) {
    var q = item.q;
    var h = '<div class="bt-qhead"><span class="bt-tag">' + esc(TYPE_LABEL[q.type]) + '</span><span class="bt-tag dawn">' + esc(DIFF_LABEL[q.difficulty]) + '</span>' + (extra || '') + '<span class="bt-note">' + (total ? 'Question ' + n + ' of ' + total : 'Question ' + n) + '</span></div>';
    if (q.type === 'who') {
      h += '<blockquote class="bt-quote">&#8220;' + esc(q.quote) + '&#8221;</blockquote><p class="bt-prompt" id="bt-prompt">Who said it?</p>';
    } else if (q.type === 'book') {
      if (q.quote) h += '<blockquote class="bt-quote">' + esc(q.quote) + '</blockquote><p class="bt-prompt" id="bt-prompt">Which book of the Bible is this verse from?</p>';
      else h += '<p class="bt-prompt" id="bt-prompt">' + esc(q.question) + '</p><p class="bt-note">Which book of the Bible tells this?</p>';
    } else {
      h += '<p class="bt-prompt" id="bt-prompt">' + esc(q.question) + '</p>';
    }
    h += '<div class="bt-choices" role="group" aria-labelledby="bt-prompt">';
    item.choices.forEach(function (c, i) {
      h += '<button type="button" class="bt-choice" data-choice="' + esc(c) + '"><span class="bt-letter" aria-hidden="true">' + LETTERS[i] + '</span><span>' + esc(c) + '</span></button>';
    });
    h += '</div><div class="bt-feedback" id="bt-feedback" role="status" aria-live="polite" hidden></div>';
    return h;
  }

  function bindChoices(item, onAnswer) {
    var btns = stage.querySelectorAll('.bt-choice');
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener('click', function () {
        var picked = b.getAttribute('data-choice');
        var ok = picked === item.q.answer;
        Array.prototype.forEach.call(btns, function (x) {
          x.disabled = true;
          var c = x.getAttribute('data-choice');
          if (c === item.q.answer) { x.classList.add('correct'); x.insertAdjacentHTML('beforeend', '<span class="bt-sr"> (correct answer)</span>'); }
          else if (x === b) { x.classList.add('wrong'); x.insertAdjacentHTML('beforeend', '<span class="bt-sr"> (your answer, incorrect)</span>'); }
        });
        var fb = $('#bt-feedback');
        fb.hidden = false;
        fb.className = 'bt-feedback ' + (ok ? 'ok' : 'bad');
        fb.innerHTML = '<p><b>' + (ok ? 'Correct!' : 'Not quite. The answer is ' + esc(item.q.answer) + '.') + '</b></p><p>' + esc(item.q.explain) + ' <span class="bt-ref">(' + esc(item.q.ref) + ', BSB)</span></p>';
        onAnswer(ok, picked);
      });
    });
    if (state.handoff) {
      state.handoff = false;
      var pr = $('#bt-prompt');
      if (pr) { pr.setAttribute('tabindex', '-1'); pr.focus({ preventScroll: true }); }
    }
  }

  function nextButton(label, fn) {
    var fb = $('#bt-feedback');
    var row = document.createElement('div');
    row.className = 'bt-row';
    row.innerHTML = '<button type="button" class="bt-btn pri" id="bt-next">' + esc(label) + '</button>';
    fb.appendChild(row);
    var nb = $('#bt-next');
    nb.addEventListener('click', function () { state.handoff = true; fn(); });
    nb.focus({ preventScroll: true });
  }

  /* ---------- Daily 10 ---------- */
  function startDaily() {
    var items = dailySet();
    var key = todayKey();
    var saved = null;
    try { saved = JSON.parse(lsGet('ngjc-bt-daily') || 'null'); } catch (e) {}
    if (saved && saved.date === key && saved.results && saved.results.length === items.length) { showDailyResult(items, saved.results, true); return; }
    playDaily(items, 0, []);
  }
  function playDaily(items, i, results) {
    stage.innerHTML = '<div class="bt-card"><div class="bt-stats"><span>Daily Challenge for <b>' + esc(prettyDate(new Date())) + '</b></span><span>Score: <b id="bt-score">' + results.filter(Boolean).length + '</b></span></div>' + questionHTML(items[i], i + 1, items.length) + '</div>';
    bindChoices(items[i], function (ok) {
      results.push(ok);
      nextButton(i + 1 < items.length ? 'Next question' : 'See my score', function () {
        if (i + 1 < items.length) playDaily(items, i + 1, results);
        else { lsSet('ngjc-bt-daily', JSON.stringify({ date: todayKey(), results: results })); showDailyResult(items, results, false); }
      });
    });
  }
  function dailyShareText(results) {
    var score = results.filter(Boolean).length;
    var grid = results.map(function (r) { return r ? '\u2705' : '\u274C'; }).join('');
    return 'Narrow Gate JC Daily Bible Trivia, ' + prettyDate(new Date()) + '\nScore: ' + score + '/' + results.length + '\n' + grid + '\nPlay: ' + PAGE_URL;
  }
  function showDailyResult(items, results, already) {
    var score = results.filter(Boolean).length;
    var text = dailyShareText(results);
    var review = items.map(function (it, k) {
      return '<li>' + esc(it.q.type === 'who' ? '\u201C' + it.q.quote + '\u201D' : (it.q.type === 'book' && it.q.quote ? it.q.quote : it.q.question)) + '<br><b>' + (results[k] ? 'Correct: ' : 'Answer: ') + esc(it.q.answer) + '</b>. ' + esc(it.q.explain) + ' <span class="bt-ref">(' + esc(it.q.ref) + ', BSB)</span></li>';
    }).join('');
    stage.innerHTML = '<div class="bt-card bt-result"><h3 class="bt-h">Daily Challenge complete</h3>' + (already ? '<p class="bt-note">You already played today\u2019s challenge. A new set of 10 questions arrives tomorrow.</p>' : '') +
      '<p class="bt-score">' + score + ' / ' + results.length + '</p><p class="bt-grid" aria-label="' + score + ' correct out of ' + results.length + '">' + results.map(function (r) { return r ? '\u2705' : '\u274C'; }).join('') + '</p>' +
      '<label class="bt-lab" for="bt-share">Share your score</label><textarea class="bt-share" id="bt-share" readonly></textarea>' +
      '<div class="bt-row" style="justify-content:center"><button type="button" class="bt-btn pri" id="bt-copy">Copy score summary</button><button type="button" class="bt-btn" id="bt-to-endless">Try Endless Streak</button></div><p class="bt-status" id="bt-copy-status" role="status" aria-live="polite"></p></div>' +
      '<details class="bt-card"><summary><b>Review today\u2019s answers</b></summary><ol>' + review + '</ol></details>';
    $('#bt-share').value = text;
    $('#bt-copy').addEventListener('click', function () {
      var ta = $('#bt-share'); var st = $('#bt-copy-status');
      function done() { st.textContent = 'Score summary copied.'; }
      function fallback() { ta.focus(); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { st.textContent = 'Select the text above and copy it.'; } }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    });
    $('#bt-to-endless').addEventListener('click', function () { setMode('endless'); });
  }

  /* ---------- Endless Streak ---------- */
  function startEndless() {
    var rnd = Math.random;
    state.endless = { deck: shuffle(DATA, rnd), idx: 0, streak: 0, misses: 0, n: 0, rnd: rnd, best: parseInt(lsGet('ngjc-bt-best') || '0', 10) || 0 };
    playEndless();
  }
  function playEndless() {
    var E = state.endless;
    if (E.idx >= E.deck.length) { E.deck = shuffle(DATA, E.rnd); E.idx = 0; }
    var q = E.deck[E.idx++];
    var item = { q: q, choices: shuffle(q.choices, E.rnd) };
    var lives = '';
    for (var k = 0; k < 3; k++) lives += k < 3 - E.misses ? '\u2665' : '\u2661';
    stage.innerHTML = '<div class="bt-card"><div class="bt-stats"><span>Streak: <b>' + E.streak + '</b></span><span>Best: <b>' + E.best + '</b></span><span>Misses left: <span class="bt-lives" aria-label="' + (3 - E.misses) + ' of 3">' + lives + '</span></span></div>' + questionHTML(item, E.n + 1, 0) + '</div>';
    bindChoices(item, function (ok) {
      E.n++;
      if (ok) E.streak++; else E.misses++;
      var over = E.misses >= 3;
      var newBest = false;
      if (E.streak > E.best) { E.best = E.streak; lsSet('ngjc-bt-best', String(E.best)); newBest = true; }
      var stats = stage.querySelector('.bt-stats');
      if (stats) { var lv = ''; for (var k = 0; k < 3; k++) lv += k < 3 - E.misses ? '\u2665' : '\u2661'; stats.innerHTML = '<span>Streak: <b>' + E.streak + '</b></span><span>Best: <b>' + E.best + '</b>' + (newBest && ok ? ' (new best!)' : '') + '</span><span>Misses left: <span class="bt-lives" aria-label="' + (3 - E.misses) + ' of 3">' + lv + '</span></span>'; }
      nextButton(over ? 'See results' : 'Next question', function () { if (over) showEndlessResult(); else playEndless(); });
    });
  }
  function showEndlessResult() {
    var E = state.endless;
    stage.innerHTML = '<div class="bt-card bt-result"><h3 class="bt-h">Three misses. Streak over!</h3><p>Your streak</p><p class="bt-score">' + E.streak + '</p><p>You answered ' + E.n + ' questions. Personal best: <b>' + E.best + '</b>' + (E.streak === E.best && E.streak > 0 ? ' (that is your best!)' : '') + '.</p><p class="bt-note">Your best streak is saved only in this browser.</p><div class="bt-row" style="justify-content:center"><button type="button" class="bt-btn pri" id="bt-again">Play again</button><button type="button" class="bt-btn" id="bt-to-daily">Daily Challenge</button></div></div>';
    $('#bt-again').addEventListener('click', startEndless);
    $('#bt-to-daily').addEventListener('click', function () { setMode('daily'); });
  }

  /* ---------- Small-Group / Printable ---------- */
  function startGroup() {
    stage.innerHTML = '<div class="bt-card"><h3 class="bt-h">Small-Group and Youth-Group Printable</h3><p>Make a question sheet for your group, then print it with a separate answer key for the leader.</p>' +
      '<div class="bt-form"><div class="bt-field"><label for="bt-g-topic">Topic</label><select id="bt-g-topic"><option value="all">All topics (mixed)</option><option value="who">Who Said It?</option><option value="book">Guess the Book</option><option value="ot">Old Testament</option><option value="gospels">Four Gospels</option><option value="acts">Acts &amp; Epistles</option><option value="people">People &amp; Places</option></select></div>' +
      '<div class="bt-field"><label for="bt-g-diff">Difficulty</label><select id="bt-g-diff"><option value="all">Any difficulty</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="challenge">Challenge</option></select></div>' +
      '<div class="bt-field"><label for="bt-g-count">Number of questions</label><select id="bt-g-count"><option value="10">10 questions</option><option value="20">20 questions</option></select></div></div>' +
      '<div class="bt-row"><button type="button" class="bt-btn pri" id="bt-g-make">Make question sheet</button></div><p class="bt-status" id="bt-g-status" role="status" aria-live="polite"></p></div><div id="bt-g-out"></div>';
    $('#bt-g-make').addEventListener('click', makeSheet);
  }
  function makeSheet() {
    var topic = $('#bt-g-topic').value, diff = $('#bt-g-diff').value, count = parseInt($('#bt-g-count').value, 10);
    var pool = DATA.filter(function (q) { return (topic === 'all' || q.topic === topic) && (diff === 'all' || q.difficulty === diff); });
    var st = $('#bt-g-status');
    if (!pool.length) { st.textContent = 'No questions match that topic and difficulty. Try another choice.'; $('#bt-g-out').innerHTML = ''; return; }
    var picked = shuffle(pool, Math.random).slice(0, count);
    st.textContent = picked.length < count ? 'Only ' + picked.length + ' questions match, so the sheet has ' + picked.length + '.' : 'Your sheet with ' + picked.length + ' questions is ready.';
    var title = (topic === 'all' ? 'Mixed Bible Trivia' : TOPIC_LABEL[topic]) + (diff === 'all' ? '' : ', ' + DIFF_LABEL[diff]);
    var qs = picked.map(function (q, i) {
      var body = '';
      if (q.type === 'who') body = '<span class="bt-sq">&#8220;' + esc(q.quote) + '&#8221;</span> <i>Who said it?</i>';
      else if (q.type === 'book') body = (q.quote ? '<span class="bt-sq">' + esc(q.quote) + '</span> <i>Which book is this verse from?</i>' : esc(q.question) + ' <i>Which book?</i>');
      else body = esc(q.question);
      var ch = shuffle(q.choices, Math.random);
      q._sheetChoices = ch;
      return '<li>' + body + '<div class="bt-opts">' + ch.map(function (c, k) { return '<span>' + LETTERS[k] + '. ' + esc(c) + '</span>'; }).join('') + '</div><div>Answer: <span class="bt-line"></span></div></li>';
    }).join('');
    var key = picked.map(function (q) {
      var k = q._sheetChoices.indexOf(q.answer);
      var prompt = q.type === 'who' ? '\u201C' + q.quote + '\u201D' : (q.type === 'book' && q.quote ? q.quote : q.question);
      return '<li><b>' + LETTERS[k] + '. ' + esc(q.answer) + '</b>. ' + esc(q.explain) + ' <span class="bt-ref">(' + esc(q.ref) + ', BSB)</span><br><span class="bt-note">' + esc(prompt) + '</span></li>';
    }).join('');
    $('#bt-g-out').innerHTML =
      '<div class="bt-row bt-noprint" style="margin:0 0 12px"><button type="button" class="bt-btn dawn" id="bt-print-q">Print Question Sheet</button><button type="button" class="bt-btn" id="bt-print-k">Print Answer Key</button><button type="button" class="bt-btn" id="bt-g-new">New sheet</button></div>' +
      '<section class="bt-sheet" id="bt-sheet-q" aria-labelledby="bt-sheet-qh"><h3 id="bt-sheet-qh">Bible Trivia: ' + esc(title) + '</h3><p class="bt-note">Name: <span class="bt-line"></span> &nbsp; Score: <span class="bt-line" style="min-width:70px"></span> &nbsp; Questions: ' + picked.length + '</p><p class="bt-note">All Scripture quotations are from the Berean Standard Bible (BSB).</p><ol>' + qs + '</ol><p class="bt-note">narrowgatejc.com</p></section>' +
      '<section class="bt-sheet bt-key" id="bt-sheet-k" aria-labelledby="bt-sheet-kh"><h3 id="bt-sheet-kh">Answer Key (leader): ' + esc(title) + '</h3><p class="bt-note">Letters match the choices on the question sheet.</p><ol>' + key + '</ol></section>';
    $('#bt-print-q').addEventListener('click', function () { printPart('bt-sheet-q'); });
    $('#bt-print-k').addEventListener('click', function () { printPart('bt-sheet-k'); });
    $('#bt-g-new').addEventListener('click', makeSheet);
  }
  function printPart(id) {
    var el = document.getElementById(id);
    if (!el) return;
    Array.prototype.forEach.call(document.querySelectorAll('.bt-print-target'), function (x) { x.classList.remove('bt-print-target'); });
    el.classList.add('bt-print-target');
    var clean = function () { el.classList.remove('bt-print-target'); window.removeEventListener('afterprint', clean); };
    window.addEventListener('afterprint', clean);
    window.print();
    setTimeout(clean, 1500);
  }

  setMode('daily');
})();
