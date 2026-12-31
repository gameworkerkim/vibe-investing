/* NuriWiki input kit · Phase 0. 외부 의존 없음.
   - 한글 IME 조합 가드
   - 네이티브 input/textarea용 디바운스 + AbortController AI 제안
   - 값 정규화·출처 추출(데모 규칙)
   - 빠른 이모지 바(최근 + 큐레이션)
*/
(function (global) {
  'use strict';

  var CURATED_EMOJI = ['👍', '👏', '🎉', '❤️', '😂', '🤔', '👀', '✅', '🙏', '🔥', '💡', '✨'];
  var RECENT_KEY = 'nw_input_emoji_recent_v1';
  var MAX_RECENT = 8;

  function toHalfWidth(value) {
    return String(value == null ? '' : value)
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xfee0); })
      .replace(/[－–—]/g, '-')
      .replace(/．/g, '.')
      .replace(/／/g, '/')
      .replace(/：/g, ':')
      .replace(/\u3000/g, ' ');
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function normalizeDate(raw) {
    var s = toHalfWidth(raw).trim().replace(/\s+/g, ' ');
    var m = s.match(/^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?$/);
    if (!m) m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (y < 1000 || y > 9999 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return y + '-' + pad2(mo) + '-' + pad2(d);
  }

  function normalizeUrl(raw) {
    var s = toHalfWidth(raw).trim();
    if (!s) return '';
    if (/^\/\//.test(s)) s = 'https:' + s;
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) return s;
    if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/i.test(s)) return 'https://' + s;
    return s;
  }

  function normalizeValue(raw, type) {
    var s = toHalfWidth(raw);
    if (type === 'date') return normalizeDate(s) || s.trim();
    if (type === 'url') return normalizeUrl(s);
    if (type === 'handle') return s.trim().replace(/\s+/g, '');
    var trimmed = s.trim().replace(/[ \t]+/g, ' ');
    return normalizeDate(trimmed) || trimmed;
  }

  function extractSource(raw) {
    var url = normalizeUrl(raw);
    if (!/^https?:\/\//i.test(url)) return null;
    var host;
    try { host = new URL(url).hostname.toLowerCase(); } catch (e) { return null; }
    var community = /(dcinside|fmkorea|cafe\.naver|theqoo|instiz|reddit|blog|community)/;
    var news = /(news|press|yna|hani|chosun|joongang|donga|khan)/;
    var today = new Date().toISOString().slice(0, 10);
    if (community.test(host)) {
      return { url: url, host: host, title: '커뮤니티 게시글', by: '익명', date: '', gr: null, dup: false };
    }
    if (news.test(host)) {
      return { url: url, host: host, title: '독립 보도', by: '언론사', date: today, gr: 'B', dup: true };
    }
    return { url: url, host: host, title: '공식 공지 (추출)', by: host, date: today, gr: 'A', dup: true };
  }

  function isComposing(event) {
    return !!(event && (event.isComposing === true || event.keyCode === 229));
  }

  function debounceAbort(fn, ms) {
    var timer;
    var controller = null;
    function run() {
      var args = arguments;
      clearTimeout(timer);
      if (controller) controller.abort();
      controller = new AbortController();
      var signal = controller.signal;
      timer = setTimeout(function () {
        if (signal.aborted) return;
        try { fn.apply(null, [signal].concat(Array.prototype.slice.call(args))); }
        catch (e) { console.error(e); }
      }, ms);
    }
    run.cancel = function () {
      clearTimeout(timer);
      if (controller) controller.abort();
      controller = null;
    };
    return run;
  }

  function attachComposition(input, handlers) {
    handlers = handlers || {};
    var composing = false;
    function onStart() {
      composing = true;
      if (handlers.onStart) handlers.onStart();
    }
    function onUpdate() {
      if (handlers.onUpdate) handlers.onUpdate();
    }
    function onEnd() {
      composing = false;
      if (handlers.onEnd) handlers.onEnd();
      setTimeout(function () {
        if (input.isConnected === false) return;
        if (handlers.onSettled) handlers.onSettled(input.value);
      }, 0);
    }
    function onInput(event) {
      if (composing || isComposing(event)) {
        if (handlers.onComposing) handlers.onComposing(event);
        return;
      }
      if (handlers.onInput) handlers.onInput(input.value, event);
    }
    input.addEventListener('compositionstart', onStart);
    input.addEventListener('compositionupdate', onUpdate);
    input.addEventListener('compositionend', onEnd);
    input.addEventListener('input', onInput);
    return {
      isComposing: function () { return composing; },
      destroy: function () {
        input.removeEventListener('compositionstart', onStart);
        input.removeEventListener('compositionupdate', onUpdate);
        input.removeEventListener('compositionend', onEnd);
        input.removeEventListener('input', onInput);
      }
    };
  }

  function attachAI(input, options) {
    options = options || {};
    var delay = options.delay == null ? 350 : options.delay;
    var seq = 0;

    var schedule = debounceAbort(function (signal, value) {
      var my = ++seq;
      if (options.onPending) options.onPending(true, value);
      Promise.resolve()
        .then(function () { return options.suggest(value, { signal: signal, input: input }); })
        .then(function (suggestion) {
          if (signal.aborted || my !== seq || input.isConnected === false) return;
          if (options.onSuggestion) options.onSuggestion(suggestion, value);
        })
        .catch(function (error) {
          if (error && error.name === 'AbortError') return;
          if (options.onError) options.onError(error);
        })
        .then(function () {
          if (my === seq && !signal.aborted && options.onPending) options.onPending(false, value);
        });
    }, delay);

    var guard = attachComposition(input, {
      onStart: function () {
        schedule.cancel();
        if (options.onComposing) options.onComposing(true);
      },
      onEnd: function () {
        if (options.onComposing) options.onComposing(false);
      },
      onComposing: function () {
        schedule.cancel();
        if (options.onComposing) options.onComposing(true);
      },
      onInput: function (value) {
        if (options.onComposing) options.onComposing(false);
        schedule(value);
      },
      onSettled: function (value) {
        schedule(value);
      }
    });

    return {
      trigger: function () { schedule(input.value); },
      cancel: schedule.cancel,
      isComposing: guard.isComposing,
      destroy: function () {
        schedule.cancel();
        guard.destroy();
      }
    };
  }

  function insertAtCaret(input, text) {
    if (!input || typeof input.value !== 'string') return false;
    var start = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
    var end = typeof input.selectionEnd === 'number' ? input.selectionEnd : start;
    input.value = input.value.slice(0, start) + text + input.value.slice(end);
    var pos = start + text.length;
    try { input.setSelectionRange(pos, pos); } catch (e) {}
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  function apiBase() {
    var base = global.NURI_API_BASE || '';
    return String(base).replace(/\/+$/, '');
  }

  async function apiJson(path, body, signal) {
    var base = apiBase();
    if (!base) return null;
    var res = await global.fetch(base + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: signal
    });
    if (!res.ok) throw new Error('api_http_' + res.status);
    return res.json();
  }

  async function apiNormalize(value, signal) {
    if (!apiBase()) return null;
    var data = await apiJson('/api/ai/normalize', { value: value, kind: 'auto' }, signal);
    return data && data.suggestion ? data.suggestion : null;
  }

  async function apiSource(url, signal) {
    if (!apiBase()) return null;
    var data = await apiJson('/api/ai/source', { url: url }, signal);
    return data && data.source ? data.source : null;
  }

  function localReason(input) {
    input = input || {};
    var field = String(input.field || '').trim().slice(0, 80) || '항목';
    var before = String(input.before || '').trim().slice(0, 120);
    var after = String(input.after || '').trim().slice(0, 120);
    var source = String(input.sourceTitle || '').trim().slice(0, 80);
    if (!before && after) return (source ? source + ' 기준으로 ' : '') + field + ' 보완';
    if (before && after && before !== after) return field + '을(를) ' + after + '(으)로 정정';
    if (source) return source + ' 기준으로 ' + field + ' 갱신';
    return field + ' 출처 기준으로 보완';
  }

  async function apiReason(input, signal) {
    if (apiBase()) {
      try {
        var data = await apiJson('/api/ai/reason', input, signal);
        if (data && data.suggestion && data.suggestion.text) return data.suggestion.text;
      } catch (e) {}
    }
    return localReason(input);
  }

  var eventLog = [];
  function track(name, detail) {
    var entry = { name: name, detail: detail || {} };
    eventLog.push(entry);
    if (eventLog.length > 100) eventLog.shift();
    try {
      if (typeof CustomEvent === 'function' && typeof global.dispatchEvent === 'function') {
        global.dispatchEvent(new CustomEvent('nuri:input-event', { detail: entry }));
      }
    } catch (e) {}
    return entry;
  }

  function readRecent() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(RECENT_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list.filter(function (x) { return typeof x === 'string' && x; }).slice(0, MAX_RECENT) : [];
    } catch (e) { return []; }
  }

  function writeRecent(list) {
    try { global.localStorage && global.localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function pushRecentEmoji(emoji) {
    var list = readRecent().filter(function (x) { return x !== emoji; });
    list.unshift(emoji);
    list = list.slice(0, MAX_RECENT);
    writeRecent(list);
    return list;
  }

  function mountEmojiBar(container, input, options) {
    if (!container || !input) return null;
    options = options || {};
    var curated = options.curated || CURATED_EMOJI;
    var composing = false;
    var onStart = function () { composing = true; };
    var onEnd = function () { composing = false; };
    input.addEventListener('compositionstart', onStart);
    input.addEventListener('compositionend', onEnd);

    function render() {
      var recent = readRecent();
      var all = recent.concat(curated.filter(function (e) { return recent.indexOf(e) < 0; }));
      /* security-ok: static demo template; dynamic values pass esc() */ container.innerHTML = '';
      container.setAttribute('role', 'group');
      container.setAttribute('aria-label', '빠른 이모지');
      all.forEach(function (emoji) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'emoji-btn';
        btn.dataset.emoji = emoji;
        btn.textContent = emoji;
        btn.setAttribute('aria-label', emoji + ' 넣기');
        container.appendChild(btn);
      });
    }

    function keepFocus(event) {
      if (event.target && event.target.closest && event.target.closest('button[data-emoji]')) event.preventDefault();
    }
    function onClick(event) {
      var btn = event.target && event.target.closest ? event.target.closest('button[data-emoji]') : null;
      if (!btn) return;
      if (composing || guard.isComposing()) return;
      insertAtCaret(input, btn.dataset.emoji);
      pushRecentEmoji(btn.dataset.emoji);
      if (options.onInsert) options.onInsert(btn.dataset.emoji, input.value);
      render();
    }

    var guard = attachComposition(input, {});
    container.addEventListener('pointerdown', keepFocus);
    container.addEventListener('mousedown', keepFocus);
    container.addEventListener('click', onClick);
    render();

    return {
      refresh: render,
      destroy: function () {
        input.removeEventListener('compositionstart', onStart);
        input.removeEventListener('compositionend', onEnd);
        container.removeEventListener('pointerdown', keepFocus);
        container.removeEventListener('mousedown', keepFocus);
        container.removeEventListener('click', onClick);
        guard.destroy();
      }
    };
  }

  var api = {
    CURATED_EMOJI: CURATED_EMOJI,
    RECENT_KEY: RECENT_KEY,
    toHalfWidth: toHalfWidth,
    normalizeDate: normalizeDate,
    normalizeUrl: normalizeUrl,
    normalizeValue: normalizeValue,
    extractSource: extractSource,
    isComposing: isComposing,
    debounceAbort: debounceAbort,
    attachComposition: attachComposition,
    attachAI: attachAI,
    attachSuggestions: attachAI,
    insertAtCaret: insertAtCaret,
    readRecent: readRecent,
    pushRecentEmoji: pushRecentEmoji,
    mountEmojiBar: mountEmojiBar,
    apiBase: apiBase,
    apiNormalize: apiNormalize,
    apiSource: apiSource,
    apiReason: apiReason,
    localReason: localReason,
    track: track,
    getEvents: function () { return eventLog.slice(); }
  };

  global.NuriInput = api;
})(typeof window !== 'undefined' ? window : globalThis);
