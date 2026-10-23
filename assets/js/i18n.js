/* =========================================================
   智慧航安官网 · 多语言引擎（9 种语言即时切换）
   基准语言：中文简体（zh-CN），其余 8 种语言即时转换
   翻译源：MyMemory（无需密钥、国内可用）优先，
           Google 公共接口兜底；结果缓存于 localStorage。
   ========================================================= */
(function () {
  'use strict';

  const DEFAULT_LANG = 'zh-CN';
  const SRC = 'zh-CN';

  // 在 https://mymemory.translated.net 免费注册后，把邮箱填入此处（de 参数），
  // 每日翻译额度可由 5000 字符提升至 5 万字符，多语言切换更稳定。留空则用匿名额度。
  const MYMEMORY_DE = '';
  const LANG_KEY = 'irsec_lang_v1';
  const CACHE_KEY = 'irsec_i18n_cache_v1';
  const SEP = '\n'; // 批内分隔符：MyMemory/Google 均会保留换行，保证段数映射

  const LANGS = [
    { code: 'zh-CN', name: '中文', rtl: false },
    { code: 'en',    name: 'English',   rtl: false },
    { code: 'es',    name: 'Español',   rtl: false },
    { code: 'fr',    name: 'Français',  rtl: false },
    { code: 'de',    name: 'Deutsch',   rtl: false },
    { code: 'ru',    name: 'Русский',   rtl: false },
    { code: 'ar',    name: 'العربية',   rtl: true },
    { code: 'pt',    name: 'Português', rtl: false },
    { code: 'ja',    name: '日本語',     rtl: false },
    { code: 'ko',    name: '한국어',     rtl: false }
  ];

  // 文本节点的 dataset 不存在（仅 Element 有），原文缓存改用 WeakMap
  const zhTextMap = new WeakMap(); // Text 节点 → 完整中文原文（含空白）
  const srcMap = new WeakMap();    // Element（input/textarea/option）→ 中文原文

  const $btn  = document.getElementById('langBtn');
  const $menu = document.getElementById('langMenu');
  const $wrap = document.getElementById('langSwitch');
  const $cur  = document.getElementById('langCurrent');

  const getCache = () => {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); }
    catch (e) { return {}; }
  };
  const cache = getCache();
  const persistCache = () => {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch (e) {}
  };

  const langName = (code) => (LANGS.find((l) => l.code === code) || LANGS[0]).name;
  const langRtl  = (code) => (LANGS.find((l) => l.code === code) || LANGS[0]).rtl;

  /* ---------------- 翻译接口 ---------------- */

  // 会话级熔断：某源连续失败达到阈值后，本会话内跳过该源，
  // 避免源不可用时每个批次都白等超时（表现为切换"卡住/没反应"）
  const providerFails = { providerMyMemory: 0, providerGoogle: 0 };
  const FAIL_LIMIT = 2;
  let quotaHit = false; // 本次会话 MyMemory 匿名配额是否已用尽

  async function providerGoogle(text, to) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    try {
      const url = 'https://translate.googleapis.com/translate_a/single?client=gtx'
        + '&sl=' + SRC + '&tl=' + to + '&dt=t&q=' + encodeURIComponent(text);
      const resp = await fetch(url, { signal: ctrl.signal });
      if (!resp.ok) throw new Error('google http ' + resp.status);
      const data = await resp.json();
      if (!data || !Array.isArray(data[0])) throw new Error('google bad payload');
      return data[0].map((seg) => (seg && seg[0]) || '').join('');
    } finally {
      clearTimeout(timer);
    }
  }

  async function providerMyMemory(text, to) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    try {
      const url = 'https://api.mymemory.translated.net/get?langpair='
        + SRC + '|' + to
        + '&q=' + encodeURIComponent(text.slice(0, 450))
        + (MYMEMORY_DE ? '&de=' + encodeURIComponent(MYMEMORY_DE) : '');
      const resp = await fetch(url, { signal: ctrl.signal });
      if (!resp.ok) {
        // 429/403 = 匿名配额已用尽（HTTP 层直接拒绝）
        if (resp.status === 429 || resp.status === 403) quotaHit = true;
        throw new Error('mymemory http ' + resp.status);
      }
      const data = await resp.json();
      const out = data && data.responseData && data.responseData.translatedText;
      if (!out) throw new Error('mymemory bad payload');
      // 匿名配额用尽（返回 WARNING 前缀文本 / quotaFinished / 429）视为不可用
      if (data.responseStatus === 429 || data.quotaFinished
        || /^MYMEMORY WARNING/i.test(out.trim())) {
        quotaHit = true;
        const e = new Error('mymemory quota');
        e.quota = true;
        throw e;
      }
      return out;
    } finally {
      clearTimeout(timer);
    }
  }

  function markFail(name) {
    providerFails[name] = (providerFails[name] || 0) + 1;
  }
  const isOff = (name) => providerFails[name] >= FAIL_LIMIT;

  async function translateRaw(text, to) {
    const providers = [['providerMyMemory', providerMyMemory], ['providerGoogle', providerGoogle]];
    let lastErr = '';
    for (const [name, fn] of providers) {
      if (isOff(name)) continue;
      try {
        const out = await fn(text, to);
        if (typeof out === 'string' && out) {
          providerFails[name] = 0; // 成功即清零
          return out;
        }
      } catch (e) {
        markFail(name);
        lastErr = (e && e.message) || '';
      }
    }
    const err = new Error(lastErr || 'all providers failed');
    err.quota = quotaHit;
    throw err;
  }

  /* ---------------- 文本收集 ---------------- */

  const isTrivial = (s) => {
    const t = s.trim();
    if (t.length < 2) return true;
    if (!/[A-Za-z\u4e00-\u9fff\u3040-\u30ff\u0400-\u04ff\u0600-\u06ff]/u.test(t)) return true;
    return false;
  };

  function collectTargets() {
    const targets = [];

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const p = node.parentNode;
          if (!p) return NodeFilter.FILTER_REJECT;
          if (p.closest('script, style, noscript, svg, textarea, select, [data-no-translate]')) {
            return NodeFilter.FILTER_REJECT;
          }
          if (isTrivial(node.nodeValue)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );
    while (walker.nextNode()) targets.push(walker.currentNode);

    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
      if (el.closest('[data-no-translate]')) return;
      const ph = el.getAttribute('placeholder');
      if (ph && !isTrivial(ph)) {
        targets.push({ el, kind: 'ph', text: ph });
      }
    });

    document.querySelectorAll('option').forEach((op) => {
      if (op.closest('[data-no-translate]')) return;
      const t = op.textContent.trim();
      if (t && !isTrivial(t)) {
        targets.push({ el: op, kind: 'opt', text: t });
      }
    });

    return targets;
  }

  // 目标元素的"基准中文原文"
  function zhTextOf(t) {
    if (t.kind === 'ph' || t.kind === 'opt') {
      const el = t.el;
      const cur = t.kind === 'ph'
        ? (el.getAttribute('placeholder') || '')
        : el.textContent.trim();
      if (srcMap.has(el)) return srcMap.get(el);
      // 页面当前已是外语：从当前语言缓存反查中文原文
      const curLangCache = cache[state.current];
      if (curLangCache) {
        for (const zh in curLangCache) {
          if (curLangCache[zh] === cur) {
            srcMap.set(el, zh);
            return zh;
          }
        }
      }
      srcMap.set(el, cur); // 首次收集（页面为中文）即当前值
      return cur;
    }
    if (zhTextMap.has(t)) return zhTextMap.get(t).trim();
    return t.nodeValue.trim();
  }

  function splitBatches(list) {
    const batches = [];
    let cur = [], len = 0;
    list.forEach((t) => {
      const s = zhTextOf(t);
      if (cur.length && len + s.length > 340) {
        batches.push(cur); cur = []; len = 0;
      }
      cur.push(t); len += s.length;
    });
    if (cur.length) batches.push(cur);
    return batches;
  }

  /* 翻译一批，返回是否整批失败 */
  async function translateBatch(batch, to) {
    const zhList = batch.map((t) => zhTextOf(t));
    const results = new Array(batch.length).fill(null);

    // 1) 整批一次请求
    const joined = zhList.map((s) => s.replace(/\s+/g, ' ').trim()).join(SEP);
    try {
      const raw = await translateRaw(joined, to);
      const parts = String(raw).split(SEP);
      if (parts.length === batch.length) {
        parts.forEach((p, i) => { results[i] = p; });
      }
    } catch (e) { /* 忽略，进入逐条 */ }

    // 2) 逐条补漏
    for (let i = 0; i < batch.length; i++) {
      if (results[i] !== null) continue;
      try {
        results[i] = await translateRaw(zhList[i], to);
      } catch (e) {
        results[i] = zhList[i];
      }
    }

    let okCount = 0;
    results.forEach((text, i) => {
      const zh = zhList[i];
      if (text && text !== zh) {
        cache[to] = cache[to] || {};
        cache[to][zh] = text;
        okCount++;
      }
    });
    return okCount > 0;
  }

  /* ---------------- 应用语言 ---------------- */

  function applyToDom(targets, to) {
    targets.forEach((t) => {
      const zh = zhTextOf(t);
      const tr = (cache[to] && cache[to][zh]) || zh;
      if (t.kind === 'ph') {
        t.el.setAttribute('placeholder', tr);
      } else if (t.kind === 'opt') {
        t.el.textContent = tr;
      } else {
        if (!zhTextMap.has(t)) zhTextMap.set(t, t.nodeValue);
        const leading = t.nodeValue.match(/^\s*/)[0];
        const trailing = t.nodeValue.match(/\s*$/)[0];
        t.nodeValue = leading + tr + trailing;
      }
    });
  }

  function restoreToZh(targets) {
    targets.forEach((t) => {
      if (t.kind === 'ph') {
        if (srcMap.has(t.el)) t.el.setAttribute('placeholder', srcMap.get(t.el));
      } else if (t.kind === 'opt') {
        if (srcMap.has(t.el)) t.el.textContent = srcMap.get(t.el);
      } else if (zhTextMap.has(t)) {
        t.nodeValue = zhTextMap.get(t);
        zhTextMap.delete(t);
      }
    });
  }

  function applyLangAttrs(code) {
    document.documentElement.lang = code;
    document.documentElement.dir = langRtl(code) ? 'rtl' : 'ltr';
    $cur.textContent = langName(code);
    $menu.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.lang === code);
    });
    try { localStorage.setItem(LANG_KEY, code); } catch (e) {}
  }

  async function switchLang(to) {
    if ($btn.classList.contains('busy')) {
      failFlash('正在翻译中，请稍候…');
      return;
    }
    if (state.current === to) return;

    const targets = collectTargets();

    $btn.classList.add('busy');
    $cur.textContent = '…';

    try {
      if (to === SRC) {
        restoreToZh(targets);
      } else {
        // 未缓存的中文原文才需要请求翻译
        const missing = [];
        targets.forEach((t) => {
          const zh = zhTextOf(t);
          cache[to] = cache[to] || {};
          if (!cache[to][zh] && zh) missing.push(t);
        });

        if (missing.length) {
          const batches = splitBatches(missing);
          let anyOk = false;
          // 小并发（3）提升速度，同时避免触发接口限流
          for (let i = 0; i < batches.length; i += 3) {
            const chunk = batches.slice(i, i + 3);
            const res = await Promise.all(chunk.map((b) => translateBatch(b, to)));
            if (res.some(Boolean)) anyOk = true;
          }
          persistCache();
          if (!anyOk) {
            failFlash(quotaHit
              ? '免费翻译额度已用尽，请明天再试，或在 i18n.js 填写 MYMEMORY_DE 邮箱提额'
              : '翻译服务暂不可用，请稍后重试');
            return; // 全部失败：不切换
          }
        }
        applyToDom(targets, to);
      }
      state.current = to;
      applyLangAttrs(to);
    } finally {
      $cur.textContent = langName(state.current);
      $btn.classList.remove('busy');
    }
  }

  function failFlash(msg) {
    $btn.title = msg;
    $btn.classList.add('fail');
    setTimeout(() => {
      $btn.classList.remove('fail');
      $btn.removeAttribute('title');
    }, 6000);
  }

  /* ---------------- 状态与 UI ---------------- */

  const state = { current: DEFAULT_LANG };
  try { state.current = localStorage.getItem(LANG_KEY) || DEFAULT_LANG; } catch (e) {}

  function openMenu(open) {
    $wrap.classList.toggle('open', open);
    $btn.setAttribute('aria-expanded', String(open));
  }

  $btn.addEventListener('click', (e) => {
    e.stopPropagation();
    openMenu(!$wrap.classList.contains('open'));
  });
  document.addEventListener('click', () => openMenu(false));
  $menu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-lang]');
    if (!b) return;
    openMenu(false);
    switchLang(b.dataset.lang);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') openMenu(false);
  });

  // 初始化 UI
  $cur.textContent = langName(state.current);
  document.querySelectorAll('#langMenu button[data-lang]').forEach((b) => {
    b.classList.toggle('active', b.dataset.lang === state.current);
  });

  // 若上次停留在外语页，加载完成后恢复
  if (state.current !== SRC) {
    window.addEventListener('load', () => switchLang(state.current), { once: true });
  }
})();
