/* NGJC Daily Bible Word Puzzle. Vanilla JS, no tracking, no cookies. Progress is saved in localStorage only. */
(function () {
  'use strict';
  var ROWS = 6, COLS = 5;
  var EPOCH = Date.UTC(2026, 11, 24); /* Puzzle #1: December 24, 2026 */
  var SHARE_URL = 'narrowgatejc.com/daily-bible-word-puzzle/';
  var KEY_STATS = 'ngjcBibleWordPuzzle.stats.v1';
  var KEY_DAILY = 'ngjcBibleWordPuzzle.daily.v1';
  var KEY_PRAC = 'ngjcBibleWordPuzzle.practice.v1';

  function lsGet(k) { try { var v = window.localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function localKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayNumber(d) { return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 86400000); }
  function puzzleNumber(d) { return dayNumber(d) + 1; }

  /* Deterministic shuffle (mulberry32) so every visitor gets the same order and the same word each day. */
  function shuffled(n) {
    var a = [], i, j, t, s = 0x9E3779B9;
    for (i = 0; i < n; i++) a.push(i);
    function rnd() { s |= 0; s = (s + 0x6D2B79F5) | 0; var x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }
    for (i = n - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function score(guess, answer) {
    var res = ['absent', 'absent', 'absent', 'absent', 'absent'], left = {}, i, c;
    for (i = 0; i < COLS; i++) {
      if (guess[i] === answer[i]) res[i] = 'correct';
      else { c = answer[i]; left[c] = (left[c] || 0) + 1; }
    }
    for (i = 0; i < COLS; i++) {
      if (res[i] === 'correct') continue;
      c = guess[i];
      if (left[c]) { res[i] = 'present'; left[c]--; }
    }
    return res;
  }
  var LABEL = { correct: 'correct spot', present: 'in the word, wrong spot', absent: 'not in the word' };
  var RANK = { absent: 1, present: 2, correct: 3 };

  function init(root) {
    var dataEl = root.querySelector('[data-bw-data]');
    if (!dataEl) return;
    var DATA;
    try { DATA = JSON.parse(dataEl.textContent); } catch (e) { return; }
    var ANSWERS = DATA.answers || [];
    if (!ANSWERS.length) return;
    var VALID = {};
    (DATA.guesses || '').split(' ').forEach(function (w) { if (w) VALID[w.toUpperCase()] = 1; });
    ANSWERS.forEach(function (a) { VALID[a.w] = 1; });
    var ORDER = shuffled(ANSWERS.length);

    var $ = function (s) { return root.querySelector(s); };
    var board = $('[data-bw-board]'), kb = $('[data-bw-kb]'), msg = $('[data-bw-msg]');
    var metaLabel = $('[data-bw-label]'), metaCount = $('[data-bw-count]');
    var tabs = root.querySelectorAll('[data-bw-mode]');
    var modal = $('[data-bw-modal]'), dialog = $('[data-bw-dialog]');
    var btnNext = $('[data-bw-next]'), btnStats = $('[data-bw-stats]'), btnShare = $('[data-bw-share]');
    var shareStatus = $('[data-bw-share-status]');

    /* Build board */
    var tiles = [];
    for (var r = 0; r < ROWS; r++) {
      var row = document.createElement('div');
      row.className = 'bw-row'; row.setAttribute('role', 'row');
      var tr = [];
      for (var c = 0; c < COLS; c++) {
        var t = document.createElement('div');
        t.className = 'bw-tile'; t.setAttribute('role', 'gridcell');
        row.appendChild(t); tr.push(t);
      }
      board.appendChild(row); tiles.push(tr);
    }
    /* Build keyboard */
    var keyEls = {};
    [['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'], ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'], ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK']].forEach(function (keys) {
      var kr = document.createElement('div'); kr.className = 'bw-krow';
      keys.forEach(function (k) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'bw-key' + (k.length > 1 ? ' wide' : '');
        b.setAttribute('data-key', k);
        if (k === 'BACK') { b.textContent = '\u232B'; b.setAttribute('aria-label', 'Backspace'); }
        else if (k === 'ENTER') { b.textContent = 'Enter'; b.setAttribute('aria-label', 'Enter guess'); }
        else { b.textContent = k; b.setAttribute('aria-label', k); }
        kr.appendChild(b); keyEls[k] = b;
      });
      kb.appendChild(kr);
    });

    var state = { mode: 'daily', answer: null, idx: 0, guesses: [], current: '', over: false, puzzle: 0, dateKey: '' };
    var lastFocus = null;

    function todayAnswer() {
      var d = new Date();
      var n = dayNumber(d);
      var pos = ((n % ANSWERS.length) + ANSWERS.length) % ANSWERS.length;
      return { idx: ORDER[pos], puzzle: puzzleNumber(d), dateKey: localKey(d) };
    }

    function say(text) { msg.textContent = text || ''; }

    function paintTile(r, c) {
      var t = tiles[r][c], g = state.guesses[r], letter = '', label;
      if (g) {
        letter = g.word[c];
        t.textContent = letter; t.setAttribute('data-state', g.score[c]); t.setAttribute('data-filled', '1');
        label = 'Row ' + (r + 1) + ', letter ' + (c + 1) + ': ' + letter + ', ' + LABEL[g.score[c]];
      } else if (r === state.guesses.length && c < state.current.length) {
        letter = state.current[c];
        t.textContent = letter; t.removeAttribute('data-state'); t.setAttribute('data-filled', '1');
        label = 'Row ' + (r + 1) + ', letter ' + (c + 1) + ': ' + letter;
      } else {
        t.textContent = ''; t.removeAttribute('data-state'); t.removeAttribute('data-filled');
        label = 'Row ' + (r + 1) + ', letter ' + (c + 1) + ': empty';
      }
      t.setAttribute('aria-label', label);
    }
    function paintRow(r) { for (var c = 0; c < COLS; c++) paintTile(r, c); }
    function paintAll() { for (var r = 0; r < ROWS; r++) paintRow(r); }

    function paintKeys() {
      var st = {};
      state.guesses.forEach(function (g) {
        for (var i = 0; i < COLS; i++) {
          var k = g.word[i], s = g.score[i];
          if (!st[k] || RANK[s] > RANK[st[k]]) st[k] = s;
        }
      });
      Object.keys(keyEls).forEach(function (k) {
        if (k.length > 1) return;
        var b = keyEls[k];
        if (st[k]) { b.setAttribute('data-state', st[k]); b.setAttribute('aria-label', k + ', ' + LABEL[st[k]]); }
        else { b.removeAttribute('data-state'); b.setAttribute('aria-label', k); }
      });
    }

    function shake(r) {
      var row = tiles[r][0].parentNode;
      row.classList.remove('bw-shake'); void row.offsetWidth; row.classList.add('bw-shake');
    }

    function stats() {
      var s = lsGet(KEY_STATS) || {};
      s.played = s.played || 0; s.wins = s.wins || 0; s.streak = s.streak || 0; s.max = s.max || 0;
      s.dist = s.dist && s.dist.length === 6 ? s.dist : [0, 0, 0, 0, 0, 0];
      return s;
    }
    function practice() { var p = lsGet(KEY_PRAC) || {}; return { played: p.played || 0, wins: p.wins || 0 }; }

    function saveDaily() {
      if (state.mode !== 'daily') return;
      lsSet(KEY_DAILY, { date: state.dateKey, guesses: state.guesses.map(function (g) { return g.word; }), over: state.over, idx: state.idx });
    }

    function startDaily() {
      var t = todayAnswer();
      state.mode = 'daily'; state.idx = t.idx; state.answer = ANSWERS[t.idx]; state.puzzle = t.puzzle; state.dateKey = t.dateKey;
      state.guesses = []; state.current = ''; state.over = false;
      var saved = lsGet(KEY_DAILY);
      if (saved && saved.date === t.dateKey && saved.idx === t.idx && saved.guesses) {
        saved.guesses.slice(0, ROWS).forEach(function (w) {
          w = String(w).toUpperCase();
          if (w.length === COLS) state.guesses.push({ word: w, score: score(w, state.answer.w) });
        });
        var won = state.guesses.some(function (g) { return g.word === state.answer.w; });
        state.over = won || state.guesses.length >= ROWS;
      }
      updateTabs(); updateMeta(); paintAll(); paintKeys();
      btnNext.hidden = true;
      if (state.over) say(wonText());
      else say('');
    }

    function startPractice() {
      var avoid = todayAnswer().idx;
      var i = Math.floor(Math.random() * ANSWERS.length);
      if (ANSWERS.length > 1 && i === avoid) i = (i + 1) % ANSWERS.length;
      state.mode = 'practice'; state.idx = i; state.answer = ANSWERS[i];
      state.guesses = []; state.current = ''; state.over = false;
      updateTabs(); updateMeta(); paintAll(); paintKeys();
      btnNext.hidden = true;
      say('Practice word ready. You have 6 guesses.');
    }

    function updateTabs() {
      for (var i = 0; i < tabs.length; i++) tabs[i].setAttribute('aria-selected', tabs[i].getAttribute('data-bw-mode') === state.mode ? 'true' : 'false');
    }

    function fmtCountdown() {
      var now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
      var s = Math.max(0, Math.floor((mid - now) / 1000));
      return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
    }
    function updateMeta() {
      if (state.mode === 'daily') {
        var d = new Date();
        var dateStr = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
        metaLabel.innerHTML = '';
        var b = document.createElement('strong'); b.textContent = 'Daily Puzzle #' + state.puzzle;
        metaLabel.appendChild(b); metaLabel.appendChild(document.createTextNode(' \u00B7 ' + dateStr));
        metaCount.hidden = false;
        metaCount.textContent = 'Next word in ' + fmtCountdown();
      } else {
        var p = practice();
        metaLabel.innerHTML = '';
        var b2 = document.createElement('strong'); b2.textContent = 'Practice mode';
        metaLabel.appendChild(b2); metaLabel.appendChild(document.createTextNode(' \u00B7 a new Bible word every round'));
        metaCount.hidden = false;
        metaCount.textContent = 'Practice solved: ' + p.wins + ' of ' + p.played;
      }
    }

    function wonText() {
      var won = state.guesses.some(function (g) { return g.word === state.answer.w; });
      if (won) return 'Solved in ' + state.guesses.length + (state.guesses.length === 1 ? ' guess.' : ' guesses.');
      return 'The word was ' + state.answer.w + '.';
    }

    function addLetter(ch) {
      if (state.over || state.current.length >= COLS) return;
      state.current += ch;
      paintRow(state.guesses.length);
    }
    function removeLetter() {
      if (state.over || !state.current.length) return;
      state.current = state.current.slice(0, -1);
      paintRow(state.guesses.length);
    }
    function submit() {
      if (state.over) return;
      var r = state.guesses.length;
      if (state.current.length < COLS) { say('Not enough letters.'); shake(r); return; }
      var g = state.current;
      if (!VALID[g]) { say('Not in the word list.'); shake(r); return; }
      var sc = score(g, state.answer.w);
      state.guesses.push({ word: g, score: sc });
      state.current = '';
      paintRow(r); paintKeys();
      var won = g === state.answer.w;
      var lost = !won && state.guesses.length >= ROWS;
      var parts = [];
      for (var i = 0; i < COLS; i++) parts.push(g[i] + ' ' + LABEL[sc[i]]);
      if (won || lost) {
        state.over = true;
        finish(won);
      } else {
        say(parts.join(', ') + '. ' + (ROWS - state.guesses.length) + ' guesses left.');
      }
      saveDaily();
    }

    function finish(won) {
      if (state.mode === 'daily') {
        var s = stats();
        if (s.lastPlayed !== state.dateKey) {
          s.played++;
          if (won) {
            s.wins++;
            var y = new Date(); y.setDate(y.getDate() - 1);
            s.streak = (s.lastWin === localKey(y)) ? s.streak + 1 : 1;
            s.max = Math.max(s.max, s.streak);
            s.lastWin = state.dateKey;
            s.dist[state.guesses.length - 1]++;
          } else { s.streak = 0; }
          s.lastPlayed = state.dateKey;
          lsSet(KEY_STATS, s);
        }
      } else {
        var p = practice(); p.played++; if (won) p.wins++; lsSet(KEY_PRAC, p);
      }
      if (won) tiles[state.guesses.length - 1][0].parentNode.classList.add('bw-win');
      say(wonText());
      updateMeta();
      if (state.mode === 'practice') btnNext.hidden = false;
      window.setTimeout(function () { openModal(won); }, 450);
    }

    function fillStats(won) {
      var box = $('[data-bw-statbox]');
      var s = stats();
      box.innerHTML = '';
      var items = state.mode === 'daily'
        ? [[s.played, 'Played'], [s.played ? Math.round(100 * s.wins / s.played) : 0, 'Win %'], [s.streak, 'Streak'], [s.max, 'Best streak']]
        : (function () { var p = practice(); return [[p.played, 'Practice played'], [p.wins, 'Practice solved'], [s.streak, 'Daily streak'], [s.max, 'Best streak']]; })();
      items.forEach(function (it) {
        var d = document.createElement('div'), b = document.createElement('b'), sp = document.createElement('span');
        b.textContent = it[0]; sp.textContent = it[1]; d.appendChild(b); d.appendChild(sp); box.appendChild(d);
      });
      var dist = $('[data-bw-dist]');
      dist.innerHTML = '';
      var maxV = Math.max.apply(null, s.dist.concat([1]));
      for (var i = 0; i < 6; i++) {
        var li = document.createElement('li'), n = document.createElement('span'), bar = document.createElement('span');
        n.className = 'n'; n.textContent = i + 1;
        bar.className = 'bar' + (won && state.mode === 'daily' && state.guesses.length === i + 1 ? ' hl' : '');
        bar.style.width = (8 + 92 * s.dist[i] / maxV) + '%';
        bar.textContent = s.dist[i];
        li.appendChild(n); li.appendChild(bar);
        li.setAttribute('aria-label', s.dist[i] + ' daily wins in ' + (i + 1) + (i ? ' guesses' : ' guess'));
        dist.appendChild(li);
      }
    }

    function openModal(won) {
      var a = state.answer;
      if (typeof won !== 'boolean') won = state.guesses.some(function (g) { return g.word === a.w; });
      $('[data-bw-result]').textContent = state.over ? (won ? 'You solved it!' : 'Good try!') : 'Your stats';
      var ansEl = $('[data-bw-answer]');
      ansEl.innerHTML = '';
      if (state.over) {
        ansEl.appendChild(document.createTextNode(won ? (state.mode === 'daily' ? 'Today\u2019s word: ' : 'The word: ') : 'The word was '));
        var st = document.createElement('strong'); st.textContent = a.w; ansEl.appendChild(st);
        if (won) ansEl.appendChild(document.createTextNode(' in ' + state.guesses.length + (state.guesses.length === 1 ? ' guess.' : ' guesses.')));
        else ansEl.appendChild(document.createTextNode('.'));
        ansEl.hidden = false;
      } else { ansEl.hidden = true; }
      var vb = $('[data-bw-versebox]');
      if (state.over) {
        $('[data-bw-verse]').textContent = '\u201C' + a.verse + '\u201D';
        $('[data-bw-ref]').textContent = a.ref + ', Berean Standard Bible';
        $('[data-bw-note]').textContent = a.note;
        vb.hidden = false; $('[data-bw-note]').hidden = false;
      } else { vb.hidden = true; $('[data-bw-note]').hidden = true; }
      fillStats(won);
      btnShare.hidden = !state.over;
      shareStatus.textContent = '';
      var nx = $('[data-bw-modal-next]');
      nx.hidden = !(state.mode === 'practice' && state.over);
      lastFocus = document.activeElement;
      modal.hidden = false;
      dialog.focus();
    }
    function closeModal() {
      modal.hidden = true;
      if (lastFocus && lastFocus.focus && root.contains(lastFocus)) lastFocus.focus();
      else board.focus();
    }

    function shareText() {
      var won = state.guesses.some(function (g) { return g.word === state.answer.w; });
      var head = state.mode === 'daily' ? 'Daily Bible Word Puzzle #' + state.puzzle : 'Daily Bible Word Puzzle (Practice)';
      var lines = [head + ' ' + (won ? state.guesses.length : 'X') + '/6', ''];
      state.guesses.forEach(function (g) {
        lines.push(g.score.map(function (s) { return s === 'correct' ? '\uD83D\uDFE9' : s === 'present' ? '\uD83D\uDFE7' : '\u2B1B'; }).join(''));
      });
      lines.push(''); lines.push(SHARE_URL);
      return lines.join('\n');
    }
    function copyShare() {
      var text = shareText();
      function ok() { shareStatus.textContent = 'Copied! Paste your grid anywhere.'; }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var done = false;
        try { done = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        if (done) ok(); else showManual(text);
      }
      function showManual(t) {
        shareStatus.textContent = '';
        var ta = document.createElement('textarea');
        ta.value = t; ta.readOnly = true; ta.rows = 8; ta.style.width = '100%'; ta.setAttribute('aria-label', 'Share text');
        shareStatus.appendChild(document.createTextNode('Copy this text: ')); shareStatus.appendChild(ta); ta.select();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
      else fallback();
    }

    function onKey(k) {
      if (!modal.hidden) return;
      if (k === 'ENTER') submit();
      else if (k === 'BACK') removeLetter();
      else if (/^[A-Z]$/.test(k)) addLetter(k);
    }

    kb.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-key]') : null;
      if (b) onKey(b.getAttribute('data-key'));
    });
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!modal.hidden) {
        if (e.key === 'Escape') { closeModal(); }
        if (e.key === 'Tab') {
          var f = dialog.querySelectorAll('button:not([hidden]), a[href], textarea, [tabindex="0"]');
          f = Array.prototype.filter.call(f, function (el) { return el.offsetParent !== null; });
          if (!f.length) return;
          var first = f[0], last = f[f.length - 1];
          if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
        return;
      }
      var tgt = e.target;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable)) return;
      if (tgt && tgt.tagName === 'SUMMARY' && (e.key === 'Enter' || e.key === ' ')) return;
      if (tgt && (tgt.tagName === 'BUTTON' || tgt.tagName === 'A') && !root.contains(tgt) && (e.key === 'Enter' || e.key === ' ')) return;
      if (tgt && tgt.tagName === 'BUTTON' && tgt.className.indexOf('bw-tab') >= 0 && (e.key === 'Enter' || e.key === ' ')) return;
      if (tgt && tgt.tagName === 'BUTTON' && !tgt.hasAttribute('data-key') && (e.key === 'Enter' || e.key === ' ')) return;
      if (e.key === 'Enter') { e.preventDefault(); onKey('ENTER'); }
      else if (e.key === 'Backspace') { e.preventDefault(); onKey('BACK'); }
      else if (/^[a-zA-Z]$/.test(e.key)) { onKey(e.key.toUpperCase()); }
    });

    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        var m = this.getAttribute('data-bw-mode');
        if (m === 'daily') startDaily(); else startPractice();
        board.focus();
      });
    }
    btnNext.addEventListener('click', function () { startPractice(); board.focus(); });
    $('[data-bw-modal-next]').addEventListener('click', function () { closeModal(); startPractice(); board.focus(); });
    btnStats.addEventListener('click', function () { openModal(); });
    $('[data-bw-close]').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    btnShare.addEventListener('click', copyShare);
    $('[data-bw-show]').addEventListener('click', function () { if (state.over) openModal(); else say('Finish this puzzle to see the verse.'); });

    startDaily();
    /* Roll over to the new word after local midnight, and keep the countdown fresh. */
    window.setInterval(function () {
      if (state.mode === 'daily' && localKey(new Date()) !== state.dateKey) { if (!modal.hidden) closeModal(); startDaily(); }
      else updateMeta();
    }, 1000);
    root.setAttribute('data-bw-ready', '1');
  }

  function boot() {
    var roots = document.querySelectorAll('[data-ngjc-bw]');
    for (var i = 0; i < roots.length; i++) init(roots[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
