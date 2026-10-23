/* =========================================================
 *  练习（练习试卷）引擎
 *  一套练习＝一张练习试卷：由教员端「设置规则」自动组卷，题型支持
 *  判断题 / 单选题 / 多选题 / 连线题 / 配对题 五种；
 *  X 光图像题作为题目素材融入其中（单选题看图认物、判断题看可否放行），不再单列练习形式。
 *  练习结果不入库考核，可反复训练；错题可归入错题本。
 * ========================================================= */
(function (global) {
  const QT = { judge: '判断题', single: '单选题', multi: '多选题', match: '连线题', pair: '配对题' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  function mmss(s) { return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor((rnd || Math.random)() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < String(s).length; i++) { h ^= String(s).charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  let styled = false;
  function ensureStyle() {
    if (styled) return;
    styled = true;
    const s = document.createElement('style');
    s.textContent = `
      .pq-wrap{position:relative}
      .pq-img{width:100%;max-width:340px;border-radius:10px;overflow:hidden;background:#061229;line-height:0}
      .pq-imgbox{width:100%;max-width:340px}
      .pq-img img.xray-photo{width:100%;height:auto;display:block}
      .pq-img svg{width:100%;height:auto;display:block}
      .pq-opt{display:flex;gap:8px;align-items:flex-start;padding:9px 10px;border:1px solid var(--line);border-radius:10px;margin-top:8px;cursor:pointer;transition:.15s}
      .pq-opt:hover{border-color:#93b4f0}
      .pq-opt .k{width:22px;height:22px;flex:none;border-radius:6px;background:rgba(255,255,255,.06);color:#334;display:flex;align-items:center;justify-content:center;font-size:12px}
      .pq-opt.sel{border-color:#2563eb;background:rgba(37,99,235,.07)}
      .pq-opt.sel .k{background:#2563eb;color:#fff}
      .pq-opt.ok{border-color:#22c55e;background:rgba(34,197,94,.08)}
      .pq-opt.ok .k{background:#22c55e;color:#fff}
      .pq-opt.bad{border-color:#ef4444;background:rgba(239,68,68,.08)}
      .pq-opt.bad .k{background:#ef4444;color:#fff}
      .pq-opt.lock{cursor:default}
      .pq-match{position:relative}
      .pq-match>svg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1}
      .pq-mi{position:relative;z-index:2;padding:9px 10px;border:1px solid var(--line);border-radius:10px;margin-bottom:8px;cursor:pointer;background:var(--surface)}
      .pq-mi:hover{border-color:#93b4f0}
      .pq-mi.sel{border-color:#2563eb;box-shadow:0 0 0 2px rgba(37,99,235,.15)}
      .pq-mi.on{border-color:#93b4f0;background:rgba(37,99,235,.05)}
      .pq-mi .no{display:inline-flex;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#2563eb;color:#fff;font-size:12px;align-items:center;justify-content:center;margin-right:6px}
      .pq-pair{border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center;cursor:pointer;background:var(--surface)}
      .pq-pair.sel{border-color:#2563eb;box-shadow:0 0 0 2px rgba(37,99,235,.15)}
      .pq-pair .tag-no{position:absolute;margin:-18px 0 0 -6px;min-width:18px;height:18px;border-radius:9px;background:#2563eb;color:#fff;font-size:12px;line-height:18px;padding:0 5px}
      .pq-fb{margin-top:10px;padding:10px;border-radius:10px;border:1px solid;font-size:13px}
      .pq-fb.ok{border-color:#22c55e;background:rgba(34,197,94,.07);color:#15803d}
      .pq-fb.bad{border-color:#ef4444;background:rgba(239,68,68,.06);color:#b91c1c}
      /* 图像题题干：挂载公共查看组件（双视角 / 多角度同屏 / 缩放），与课件、题库、机考同一套能力
         宽度铺满答题区（宽屏模式下同样铺满），图像按可用高度尽量放大 */
      .pq-viewer{width:100%}
      .pq-viewer .xray-wrap{padding:10px}
      /* 图像直接“浮”在深色判图区上（不画整块空卡片），空余处即为观察画布 */
      .pq-viewer .xray-view{background:transparent;border-color:transparent}
      .pq-viewer .xray-view img.xray-photo{max-height:min(620px,62vh)}
      .pq-viewer .xray-grid .grid-body{grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}
      .pq-viewer .xray-tile .t-shot img.xray-photo{max-height:150px}
      @media (max-width:720px){ .pq-viewer .xray-grid .grid-body{grid-template-columns:repeat(2,1fr)} }
      .pq-body.has-img{margin-bottom:10px}
      .pq-imgcol, .pq-qcol{min-width:0}
      /* 与上方「题型 / 第 n 题 / 上一题下一题交卷」操作行拉开距离，题目不再与按钮贴在一起 */
      .pq-body{margin-top:20px}
      /* 上一题 / 下一题 / 交卷：与左侧「题型 · 第 n 题」同一行右端，不占题目位置 */
      .pq-nav{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin:0}
      .pq-nav .btn{padding:5px 11px}
      @media (max-width:520px){ .pq-nav{justify-content:flex-start} }
      /* 答题区够宽（全屏 / 宽屏模式）时：图像在左、题干与选项在右，横向空间不再留白 */
      @container (min-width:1040px){
        .pq-body.has-img{display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,420px);gap:20px;align-items:start;margin-bottom:0}
        .pq-imgcol .xray-view img.xray-photo{max-height:min(760px,82vh)}
      }`;
    document.head.appendChild(s);
  }

  /* ---------------- 组卷：按规则从题库抽题 ---------------- */
  function buildPaper(p, key) {
    const L = (typeof LMS !== 'undefined') ? LMS : global.LMS;
    const r = L.pracRule(p);
    /* 固定卷面（教员在「组卷」页选用途＝练习后下发）：题目与题序都按卷面清单走，
       每次开练完全一致，与教员预览 / 导出的卷面相同；图像 seed 由题目 id 推导，保证同一张图 */
    if (r.fixed && r.qids && r.qids.length) {
      const bank = L.qbank();
      return r.qids.map(function (id, idx) {
        const q = bank.filter(x => x.id === id)[0];
        if (!q) return null;
        const c = JSON.parse(JSON.stringify(q));
        c._fixed = true;
        c._seed = 1000 + (hash(String(id) + '|' + idx) % 8999);
        if (c.img) c.img = { caseId: c.img.caseId || '', seed: c._seed, items: (c.img.items || []).slice() };
        return c;
      }).filter(Boolean);
    }
    const bank = L.qbank();
    const total = Math.min(Math.max(+r.total || 10, 1), 200);
    const types = (r.types && r.types.length) ? r.types : ['single'];
    const okType = q => types.indexOf(q.type) >= 0;
    const okLv = q => !r.levels || !r.levels.length || r.levels.indexOf(q.lv) >= 0;
    const okImp = q => !r.imps || !r.imps.length || r.imps.indexOf(q.imp) >= 0;
    const okKn = q => !r.kns || !r.kns.length || r.kns.some(k => String(q.kn).indexOf(k) === 0);
    const okProf = q => (r.prof === true) ? !!q.prof : true;
    /* 严格命中优先；不足时逐级放宽（知识点 → 难度 → 重要性 → 题型），但严格命中的题始终排在前面 */
    const p1 = bank.filter(q => okType(q) && okLv(q) && okImp(q) && okKn(q) && okProf(q));
    const p2 = bank.filter(q => okType(q) && okLv(q) && okImp(q) && okProf(q) && p1.indexOf(q) < 0);
    const p3 = bank.filter(q => okType(q) && okLv(q) && p1.concat(p2).indexOf(q) < 0);
    const p4 = bank.filter(q => okType(q) && p1.concat(p2, p3).indexOf(q) < 0);
    let pool = p1.concat(p2, p3, p4);

    const rnd = mulberry32(hash((p && p.gid || '') + '|' + (key || Date.now()) + '|' + Math.floor(Math.random() * 9999)));
    /* 「X 光图像题优先」：同题型内图像题排在文字题之前 */
    const order = list => {
      const im = list.filter(q => !!q.img), tx = list.filter(q => !q.img);
      return r.img ? shuffle(im, rnd).concat(shuffle(tx, rnd)) : shuffle(tx, rnd).concat(shuffle(im, rnd));
    };
    /* 保证每种勾选题型至少出到一题，余量再按规则补足 */
    const byT = {};
    pool.forEach(q => { (byT[q.type] = byT[q.type] || []).push(q); });
    const picked = [];
    types.forEach(t => {
      const g = order((byT[t] || []).slice());
      if (g.length && picked.length < total) picked.push(g.shift());
    });
    if (picked.length < total) picked.push(...order(pool.filter(q => picked.indexOf(q) < 0)).slice(0, total - picked.length));
    const arr = shuffle(picked, rnd);
    const qs = arr.slice(0, total).map(q => {
      const c = JSON.parse(JSON.stringify(q));
      c._seed = Math.floor(rnd() * 99999) + 100;
      /* 单选题每次重排选项并同步答案下标；图像题每轮换图 */
      if (c.opts && c.ans != null && !Array.isArray(c.ans)) {
        const right = c.opts[c.ans];
        shuffle(c.opts, rnd);
        c.ans = c.opts.indexOf(right);
      }
      if (c.img) c.img = { caseId: c.img.caseId || '', seed: c._seed, items: (c.img.items || []).slice() };
      return c;
    });
    return qs;
  }

  /* ---------------- 判题 ---------------- */
  function sameSet(a, b) {
    if (!a || !b) return false;
    if (a.length !== b.length) return false;
    return a.every(x => b.indexOf(x) >= 0);
  }
  function isRight(q, a) {
    if (a == null) return false;
    if (q.type === 'judge') return !!a === !!q.ans;
    if (q.type === 'single') return a === q.ans;
    if (q.type === 'multi') return sameSet((a || []).slice().sort(), (q.ans || []).slice().sort());
    if (q.type === 'match' || q.type === 'pair') {
      const m = q.map || {};
      const ks = Object.keys(m);
      return ks.length === Object.keys(a || {}).length && ks.every(k => a[k] === m[k]);
    }
    return false;
  }
  function blankAns(q) {
    if (q.type === 'judge') return null;
    if (q.type === 'single') return -1;
    if (q.type === 'multi') return [];
    return {};
  }
  function answered(q, a) {
    if (a == null) return false;
    if (q.type === 'single') return a >= 0;
    if (q.type === 'multi') return (a || []).length > 0;
    if (q.type === 'match' || q.type === 'pair') return Object.keys(a || {}).length === Object.keys(q.map || {}).length;
    return true;
  }
  /* 判断题选项文案：题干是「陈述句」→ 正确 / 错误；
     题干为疑问式（是否 / 有没有 / 能否）→ 是 / 否，
     避免题干问「是否存在…？」而选项却写「正确 / 错误」的错配。题目可用 tf:['是','否'] 显式覆盖 */
  function judgeLabels(q) {
    if (q && Array.isArray(q.tf) && q.tf.length === 2) return q.tf;
    const s = String((q && q.stem) || '');
    if (/是否|有无|能否|可否|对不对|对吗|应否|需不需要/.test(s)) return ['是', '否'];
    return ['正确', '错误'];
  }
  /* 答案文本（用于回顾） */
  function ansText(q, a) {
    if (a == null) return '未作答';
    if (q.type === 'judge') return judgeLabels(q)[a ? 0 : 1];
    if (q.type === 'single') return (a >= 0 && q.opts[a]) ? ('ABCD'[a] + '. ' + q.opts[a]) : '未作答';
    if (q.type === 'multi') return (a || []).length ? (a.slice().sort().map(i => 'ABCD'[i]).join('、') + '｜' + a.slice().sort().map(i => q.opts[i]).join('、')) : '未作答';
    if (q.type === 'match' || q.type === 'pair') {
      const src = q.type === 'match' ? q.left : q.terms;
      const dst = q.type === 'match' ? q.right : q.cards;
      const nm = (arr, k) => { const x = arr.find(o => o.k === k); return x ? x.t : k; };
      const ks = Object.keys(a || {});
      if (!ks.length) return '未作答';
      return ks.map(k => nm(src, k) + ' — ' + (q.type === 'match' ? nm(dst, a[k]) : '图 ' + (dst.findIndex(o => o.k === a[k]) + 1))).join('；');
    }
    return '';
  }
  function rightText(q) {
    if (q.type === 'judge') return judgeLabels(q)[q.ans ? 0 : 1];
    if (q.type === 'single') return 'ABCD'[q.ans] + '. ' + q.opts[q.ans];
    if (q.type === 'multi') return (q.ans || []).slice().sort().map(i => 'ABCD'[i]).join('、') + '｜' + (q.ans || []).slice().sort().map(i => q.opts[i]).join('、');
    if (q.type === 'match' || q.type === 'pair') {
      const src = q.type === 'match' ? q.left : q.terms;
      const dst = q.type === 'match' ? q.right : q.cards;
      const nm = (arr, k) => { const x = arr.find(o => o.k === k); return x ? x.t : k; };
      return Object.keys(q.map || {}).map(k => nm(src, k) + ' — ' + (q.type === 'match' ? nm(dst, q.map[k]) : '图 ' + (dst.findIndex(o => o.k === q.map[k]) + 1))).join('；');
    }
    return '';
  }
  /* 图像题：真实素材优先；带 mode 时切该包裹的处理版本（伪彩 / 黑白 / 高亮增强 / 有机物剔除） */
  const IMG_MODES = [['color', '伪彩'], ['gray', '黑白'], ['enhance', '高亮增强'], ['organic-off', '有机物剔除']];
  function imgPic(q, mode) {
    return global.XRay.build({ caseId: q.img.caseId || '', seed: q.img.seed, items: q.img.items, view: 'main', mode: mode || 'color' });
  }
  function imgHTML(q, maxW, withModes) {
    if (!q.img || !global.XRay) return '';
    const w = maxW ? 'max-width:' + maxW + 'px;' : '';
    /* 小图（配对题词条等）保持静态单图 */
    if (!withModes) return `<div class="pq-img" style="${w}">${imgPic(q, 'color')}</div>`;
    /* 题干大图：挂载公共查看组件，图像题在练习中同样可用
       双视角（镜像过机 / 侧视 / 俯视）、本包裹多角度同屏、同元素多角度同屏、缩放拖拽 */
    if (global.XRay.viewer) return `<div class="pq-viewer" style="${w}" data-pview></div>`;
    /* 无公共查看组件时降级：只保留处理预设按钮 */
    return `<div class="pq-imgbox" style="${w}">
      <div class="pq-img" data-pimg style="max-width:none">${imgPic(q, 'color')}</div>
      <div class="row mt8 wrap" style="gap:6px" data-pmodes>
        ${IMG_MODES.map((m, i) => `<button class="btn btn-sm ${i === 0 ? 'btn-primary' : 'btn-outline'}" data-im="${m[0]}">${m[1]}</button>`).join('')}
      </div>
    </div>`;
  }
  /* 绑定图像题的看图能力：有 XRay.viewer 时用整套能力，否则降级为处理预设按钮（与题库 / 机考 / 专项训练同源） */
  function bindImgModes(box, q) {
    const host = box.querySelector('[data-pview]');
    if (host && global.XRay && global.XRay.viewer) {
      /* dual 默认关：答题时先看清单图，需要复核再开第二视角；练习场景开放「同元素多角度」 */
      global.XRay.viewer(host, { caseId: q.img.caseId || '', seed: q.img.seed, items: q.img.items, dual: false });
      return;
    }
    box.querySelectorAll('[data-im]').forEach(b => b.addEventListener('click', () => {
      box.querySelectorAll('[data-im]').forEach(x => { x.className = 'btn btn-sm btn-outline'; });
      b.className = 'btn btn-sm btn-primary';
      const t = box.querySelector('[data-pimg]');
      if (t) t.innerHTML = imgPic(q, b.dataset.im);
    }));
  }

  /* ---------------- 练习小结：结果落本地，由「练习小结」页读取 ----------------
     交卷后不再把小结堆在答题页里，而是跳转独立小结页；此处按 key 存一份，同时记住该练习最近一次结果。 */
  const RES_KEY = 'demo_prac_result_';
  const RES_LAST = 'demo_prac_last_';
  function saveResult(res) {
    try {
      localStorage.setItem(RES_KEY + res.key, JSON.stringify(res));
      localStorage.setItem(RES_LAST + res.gid, res.key);
    } catch (e) { }
  }
  function readResult(raw) { try { return JSON.parse(raw || 'null'); } catch (e) { return null; } }
  function resultOf(key, gid) {
    try {
      if (key) { const r = readResult(localStorage.getItem(RES_KEY + key)); if (r) return r; }
      if (!gid) return null;
      return readResult(localStorage.getItem(RES_KEY + (localStorage.getItem(RES_LAST + gid) || '')));
    } catch (e) { return null; }
  }

  /* ---------------- 答题界面 ----------------
   * mount(el, { prac, onFinish(result), onClose(), resultUrl(result) })
   * resultUrl 为空时回退到本页内联小结（组件被内嵌、跳转被拦截的场景）
   */
  function mount(el, opt) {
    ensureStyle();
    const L = (typeof LMS !== 'undefined') ? LMS : global.LMS;
    const p = opt.prac;
    const rule = L.pracRule(p);
    const limit = +rule.limitSec || 0;
    let qs = buildPaper(p, p.gid);
    let ans = qs.map(blankAns);
    let locked = qs.map(() => false);
    let i = 0, done = false, extra = 0, t0 = Date.now();
    let tick = null, cd = null;
    const maxExtra = Math.max(1, Math.round(qs.length * 0.3));

    const typeTags = (rule.types || []).map(t => QT[t] || t).join('、') || (rule.fixed ? '固定卷面' : '不限题型');
    el.innerHTML = `
      <div class="row between center mb8">
        <div><span class="strong">${esc(p.title)}</span>
          <span class="small muted">　题型 ${esc(typeTags)} · ${qs.length} 题 · 难度 ${(rule.levels || [1, 2, 3]).join('/')}${rule.ai ? ' · AI 自适应' : ''}${rule.prof === true ? ' · 职业技能鉴定' : ''}${limit ? ' · 限时 ' + limit + 's / 题' : ' · 不限时'}</span></div>
        <div class="row center" style="gap:8px">
          <span class="small muted">用时 <b data-elapsed>00:00</b>${limit ? '　本题 <b data-cd>' + limit + '</b>s' : ''}</span>
          <button class="btn btn-sm btn-outline" data-close>${opt.closeText || '收起 ✕'}</button>
        </div>
      </div>
      <div class="bar mb8"><i data-bar style="width:0%"></i></div>
      <div data-body></div>
      <div class="mt16 hide" data-summary></div>`;

    const q = s => el.querySelector(s);
    const body = q('[data-body]');
    q('[data-close]').addEventListener('click', () => { stop(); if (opt.onClose) opt.onClose(); });

    /* 上一题 / 下一题 / 交卷：随题目渲染移动进题干栏右上角（见 paint 的 [data-navslot]） */
    const nav = document.createElement('div');
    nav.className = 'pq-nav';
    nav.innerHTML = `
      <button class="btn btn-sm btn-outline" data-prev>← 上一题</button>
      <button class="btn btn-sm btn-primary" data-next>下一题 →</button>
      <button class="btn btn-sm btn-outline" data-submit>交卷</button>`;
    nav.querySelector('[data-prev]').addEventListener('click', () => { clearTimeout(autoT); if (i > 0) { i--; paint(); } });
    nav.querySelector('[data-next]').addEventListener('click', () => {
      clearTimeout(autoT);
      if (i < qs.length - 1) { i++; paint(); return; }
      finish(true);
    });
    nav.querySelector('[data-submit]').addEventListener('click', () => finish(false));
    let autoT = null;

    function startTick() {
      clearInterval(tick); clearInterval(cd);
      tick = setInterval(() => {
        const e = Math.floor((Date.now() - t0) / 1000);
        if (q('[data-elapsed]')) q('[data-elapsed]').textContent = mmss(e);
      }, 1000);
      if (limit) {
        cd = setInterval(() => {
          if (done || locked[i]) { clearInterval(cd); return; }
          const left = limit - Math.floor((Date.now() - t0q) / 1000);
          if (q('[data-cd]')) q('[data-cd]').textContent = Math.max(0, left);
          if (left <= 0) {
            clearInterval(cd);
            if (global.App && App.toast) App.toast('本题超时，已自动跳过');
            if (i < qs.length - 1) { i++; paint(); }
          }
        }, 1000);
      }
    }
    function stop() { clearInterval(tick); clearInterval(cd); clearTimeout(autoT); }
    let t0q = Date.now();

    /* ---------- 单题渲染 ---------- */
    function paint() {
      const c = qs[i];
      t0q = Date.now();
      clearTimeout(autoT);
      body.innerHTML = `
        <div class="row between center wrap mb8">
          <div class="row center" style="gap:8px">
            <span class="tag tag-blue">${QT[c.type]}</span>
            <span class="small muted">第 ${i + 1} / ${qs.length} 题</span>
            <span class="small muted" data-prog></span>
          </div>
          <div data-navslot></div>
        </div>
        <div class="pq-body${c.img ? ' has-img' : ''}">
          ${c.img ? '<div class="pq-imgcol" data-imgq>' + imgHTML(c, 0, true) + '</div>' : ''}
          <div class="pq-qcol">
            <div class="strong">${esc(c.stem)}</div>
            <div class="mt8" data-ans></div>
            <div data-fb></div>
          </div>
        </div>`;
      const slot = body.querySelector('[data-navslot]');
      if (slot) slot.replaceWith(nav);   /* 题干栏右上角：上一题 / 下一题 / 交卷 */
      state.pendingL = null; state.pendingT = null; state.autoDone = false;
      const iw = body.querySelector('[data-imgq]');
      if (iw) bindImgModes(iw, c);
      answerArea();
      paintProg();
      startTick();
    }

    function answerArea() {
      const c = qs[i], a = ans[i], box = body.querySelector('[data-ans]');
      const fb = body.querySelector('[data-fb]');
      const lock = locked[i];
      if (c.type === 'judge') {
        /* 选项文案随题干走：陈述句→正确 / 错误；「是否存在…？」→存在 / 不存在；「是否…？」→是 / 否 */
        const jl = judgeLabels(c);
        box.innerHTML = `<div class="row" style="gap:8px">
          ${[true, false].map((v, k) => `<div class="pq-opt ${lock ? 'lock' : ''} ${a === v ? 'sel' : ''} ${lock ? (isRight(c, a) && a === v ? 'ok' : (a === v ? 'bad' : '')) : ''}" style="flex:1" data-j="${k === 0 ? 1 : 0}"><span class="k">${k === 0 ? '✔' : '✘'}</span><span>${esc(jl[k])}</span></div>`).join('')}
        </div>`;
        if (!lock) box.querySelectorAll('[data-j]').forEach(x => x.addEventListener('click', () => {
          ans[i] = x.dataset.j === '1'; commit();
        }));
      } else if (c.type === 'single' || c.type === 'multi') {
        box.innerHTML = c.opts.map((o, k) => {
          const sel = c.type === 'single' ? a === k : (a || []).indexOf(k) >= 0;
          let cls = sel ? 'sel' : '';
          if (lock) {
            const truth = c.type === 'single' ? (c.ans === k) : (c.ans || []).indexOf(k) >= 0;
            if (truth) cls = 'ok';
            else if (sel) cls = 'bad';
          }
          return `<div class="pq-opt ${lock ? 'lock' : ''} ${cls}" data-o="${k}"><span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></div>`;
        }).join('') + (c.type === 'multi' && !lock
          ? `<div class="row mt8" style="gap:8px"><button class="btn btn-sm btn-primary" data-ok>提交本题${i === qs.length - 1 ? '' : ' →'}</button>
             <span class="small muted" style="align-self:center">多选：选完后点提交进入下一题</span></div>`
          : '');
        if (!lock) box.querySelectorAll('[data-o]').forEach(x => x.addEventListener('click', () => {
          const k = +x.dataset.o;
          if (c.type === 'single') ans[i] = k;
          else {
            const cur = (ans[i] || []).slice();
            const at = cur.indexOf(k);
            at >= 0 ? cur.splice(at, 1) : cur.push(k);
            ans[i] = cur;
            answerArea(); paintProg();
            return;
          }
          commit();
        }));
        if (!lock && c.type === 'multi') {
          const okb = box.querySelector('[data-ok]');
          if (okb) okb.addEventListener('click', () => {
            if (!answered(c, ans[i])) { if (global.App && App.toast) App.toast('请先选择你要提交的选项'); return; }
            commit();
          });
        }
      } else if (c.type === 'match') {
        box.innerHTML = `<div class="pq-match" data-mw>
            <svg data-lines></svg>
            <div class="row" style="gap:76px;align-items:flex-start">
              <div style="flex:1;min-width:0" data-col="l">${c.left.map(o => itemHTML('l', o, a)).join('')}</div>
              <div style="flex:1;min-width:0" data-col="r">${c.right.map(o => itemHTML('r', o, a)).join('')}</div>
            </div>
          </div>
          <div class="small muted mt8">${lock ? '本卷已交卷，正确答案见下方解析' : '点左侧一项，再点右侧一项完成一根连线；全部连完自动进入下一题'}</div>`;
        if (!lock) {
          box.querySelectorAll('.pq-mi').forEach(x => x.addEventListener('click', () => {
            const m = Object.assign({}, ans[i] || {});
            const side = x.dataset.side, k = x.dataset.k;
            if (side === 'l') {
              state.pendingL = (state.pendingL === k) ? null : k;
              if (m[k]) { delete m[k]; }
            } else {
              if (state.pendingL) { removeValue(m, k); m[state.pendingL] = k; state.pendingL = null; }
              else { const owner = keyOf(m, k); if (owner) delete m[owner]; }
            }
            ans[i] = m;
            answerArea(); paintProg();
            if (Object.keys(m).length === Object.keys(c.map || {}).length && !state.autoDone) { state.autoDone = true; setTimeout(commit, 120); }
          }));
          requestAnimationFrame(() => drawLines(body.querySelector('[data-mw]'), ans[i]));
        } else {
          requestAnimationFrame(() => drawLines(body.querySelector('[data-mw]'), Object.assign({}, c.map), true));
        }
      } else if (c.type === 'pair') {
        box.innerHTML = `<div class="grid mb8" style="grid-template-columns:repeat(4,1fr);gap:8px" data-terms>
            ${c.terms.map(o => `<div class="pq-pair ${state.pendingT === o.k ? 'sel' : ''}" data-t="${o.k}"><span class="strong small">${esc(o.t)}</span></div>`).join('')}
          </div>
          <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:8px" data-cards>
            ${c.cards.map((o, n) => {
              const owner = keyOf(ans[i] || {}, o.k);
              return `<div class="pq-pair" data-c="${o.k}">
                ${owner ? `<span class="tag-no">${esc(termNo(c, owner))}</span>` : ''}
                <div class="small muted mb8">图 ${n + 1}</div>
                ${imgHTML({ img: { caseId: o.caseId || '', seed: (c._seed || 1) + n * 31, items: o.items } }, 160)}
              </div>`;
            }).join('')}
          </div>
          <div class="small muted mt8">${lock ? '本卷已交卷，正确答案见下方解析' : '点上方名称，再点下方图像完成配对；全部配对完成后自动进入下一题'}</div>`;
        if (!lock) {
          box.querySelectorAll('[data-t]').forEach(x => x.addEventListener('click', () => {
            const m = Object.assign({}, ans[i] || {});
            const t = x.dataset.t;
            if (m[t]) delete m[t];
            ans[i] = m;
            state.pendingT = (state.pendingT === t) ? null : t;
            answerArea();
          }));
          box.querySelectorAll('[data-c]').forEach(x => x.addEventListener('click', () => {
            const m = Object.assign({}, ans[i] || {});
            const ck = x.dataset.c;
            const owner = keyOf(m, ck);
            if (owner) { delete m[owner]; ans[i] = m; answerArea(); return; }
            if (state.pendingT) { removeValue(m, ck); m[state.pendingT] = ck; state.pendingT = null; }
            ans[i] = m;
            answerArea(); paintProg();
            if (Object.keys(m).length === Object.keys(c.map || {}).length && !state.autoDone) { state.autoDone = true; setTimeout(commit, 120); }
          }));
        } else {
          box.querySelectorAll('[data-c]').forEach(x => {
            const truth = c.map[keyOf(c.map, x.dataset.c)];
            if (truth === x.dataset.c) x.style.borderColor = '#22c55e';
          });
        }
      }
      if (lock) {
        const ok = isRight(c, a);
        fb.innerHTML = `<div class="pq-fb ${ok ? 'ok' : 'bad'}">
          <b>${ok ? '✔ 回答正确' : '✘ 回答错误'}</b>
          <div class="mt8">你的答案：${esc(ansText(c, a))}</div>
          <div>正确答案：${esc(rightText(c))}</div>
          <div class="mt8">${esc(c.tip || '')}</div>
        </div>`;
      } else fb.innerHTML = '';
    }

    function itemHTML(side, o, a) {
      const used = keyOf(a || {}, o.k);
      const owner = side === 'l' ? (a || {})[o.k] : null;
      const cls = side === 'l'
        ? ((state.pendingL === o.k ? 'sel ' : '') + (owner ? 'on' : ''))
        : (used ? 'on' : '');
      return `<div class="pq-mi ${cls}" data-side="${side}" data-k="${o.k}">${side === 'l' && owner ? '<span class="no">→</span>' : ''}${side === 'r' && used ? '<span class="no">←</span>' : ''}${esc(o.t)}</div>`;
    }
    function termNo(c, k) { const t = c.terms.find(o => o.k === k); return t ? t.t : k; }
    function keyOf(m, v) { const ks = Object.keys(m || {}); for (let x = 0; x < ks.length; x++) if (m[ks[x]] === v) return ks[x]; return null; }
    function removeValue(m, v) { const k = keyOf(m, v); if (k) delete m[k]; }

    function drawLines(wrap, map, force) {
      if (!wrap) return;
      const svg = wrap.querySelector('[data-lines]');
      if (!svg) return;
      const R = wrap.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${Math.round(R.width)} ${Math.round(R.height)}`);
      const items = wrap.querySelectorAll('.pq-mi');
      const pos = {};
      items.forEach(it => {
        const r = it.getBoundingClientRect();
        pos[it.dataset.side + it.dataset.k] = {
          x1: it.dataset.side === 'l' ? r.right - R.left : r.left - R.left,
          y: r.top - R.top + r.height / 2,
          x2: it.dataset.side === 'l' ? r.right - R.left : r.left - R.left
        };
      });
      let paths = '';
      Object.keys(map || {}).forEach(lk => {
        const a = pos['l' + lk], b = pos['r' + map[lk]];
        if (!a || !b) return;
        const x1 = a.x1, y1 = a.y, x2 = b.x1, y2 = b.y;
        const mx = (x1 + x2) / 2;
        paths += `<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" stroke="${force ? '#22c55e' : '#2563eb'}" stroke-width="2" fill="none"/>`;
      });
      svg.innerHTML = paths;
    }

    const state = { pendingL: null, pendingT: null, autoDone: false };

    function commit() {
      const c = qs[i];
      if (done || !answered(c, ans[i])) return;
      clearInterval(cd);
      const ok = isRight(c, ans[i]);
      answerArea(); paintProg();
      /* AI 自适应：答错后追加同知识点题目（不超过原题量 30%） */
      if (!ok && rule.ai && extra < maxExtra) {
        const more = L.qbank().filter(x => x.kn === c.kn && x.id !== c.id && qs.every(y => y.id !== x.id));
        if (more.length) {
          const add = JSON.parse(JSON.stringify(more[Math.floor(Math.random() * more.length)]));
          add._seed = Math.floor(Math.random() * 99999) + 100;
          if (add.img) add.img = { caseId: add.img.caseId || '', seed: add._seed, items: add.img.items };
          qs.splice(i + 1, 0, add);
          ans.splice(i + 1, 0, blankAns(add));
          locked.splice(i + 1, 0, false);
          extra++;
          if (global.App && App.toast) App.toast('AI 自适应：已追加 1 道同知识点题目');
        }
      }
      if (i === qs.length - 1) return; /* 最后一题不自动结束，等学员点「交卷」 */
      /* 本题答案已记录：稍作停顿让学员确认选择，随后直接进入下一题（解析统一在交卷后给出） */
      autoT = setTimeout(() => { if (!done && i < qs.length - 1) { i++; paint(); } }, 480);
    }

    function paintProg() {
      const n = qs.filter((c, k) => answered(c, ans[k])).length;
      if (q('[data-prog]')) q('[data-prog]').textContent = `已作答 ${n} / ${qs.length} 题`;
      if (q('[data-bar]')) q('[data-bar]').style.width = Math.round(n / qs.length * 100) + '%';
      const last = i === qs.length - 1;
      const nx = q('[data-next]');
      if (nx) nx.textContent = last ? '交卷 →' : '下一题 →';
      const sb = q('[data-submit]');
      if (sb) sb.classList.toggle('hide', last);   /* 最后一题由「交卷 →」承担，避免两个交卷按钮 */
    }

    function finish(fromLast) {
      if (done) return;
      const un = qs.filter((c, k) => !answered(c, ans[k])).length;
      if (un) {
        const ok = window.confirm('还有 ' + un + ' 题未作答，未作答按错误处理，确认交卷？');
        if (!ok) return;
      }
      done = true; stop();
      /* 交卷 = 本卷定格：逐题解析从此处开始给出（答题过程中不给答案与解析） */
      for (let k = 0; k < qs.length; k++) locked[k] = true;
      if (q('[data-submit]')) q('[data-submit]').classList.add('hide');
      let right = 0; const per = [];
      qs.forEach((c, k) => {
        const r = isRight(c, ans[k]);
        if (r) right++;
        per.push({ q: c, mine: ans[k], ok: r });
      });
      const total = qs.length;
      const acc = Math.round(right / total * 100);
      const sec = Math.round((Date.now() - t0) / 1000);
      /* 题型维度得分 */
      const byType = {};
      qs.forEach((c, k) => {
        byType[c.type] = byType[c.type] || { n: 0, r: 0 };
        byType[c.type].n++;
        if (isRight(c, ans[k])) byType[c.type].r++;
      });
      /* 小结数据：独立小结页需要按题库 / 教员规则重建不了「本次作答」，这里一次性序列化存下 */
      const res = {
        key: 'PR' + Date.now().toString(36) + Math.floor(Math.random() * 900 + 100),
        gid: p.gid, title: p.title, cls: p.cls || '', at: new Date().toISOString(),
        total: total, right: right, acc: acc, sec: sec, extra: extra, byType: byType,
        per: per.map((x, k) => ({
          n: k + 1, type: x.q.type, stem: x.q.stem, kn: x.q.kn || '', knName: x.q.kn ? L.knName(x.q.kn) : '',
          img: x.q.img ? { caseId: x.q.img.caseId || '', seed: x.q.img.seed, items: x.q.img.items } : null,
          /* 错题集按原题选项重练：判断题取随题干走的「是 / 否」文案，连线 / 配对无选项置空 */
          opts: x.q.type === 'judge' ? judgeLabels(x.q) : (x.q.opts || null),
          mine: ansText(x.q, x.mine), right: rightText(x.q), tip: x.q.tip || '', ok: x.ok
        }))
      };
      res.key && saveResult(res);
      const box = q('[data-summary]');
      box.classList.remove('hide');
      box.innerHTML = `
        <div class="card-pad" style="border:1px solid var(--line);border-radius:12px">
          <div class="row between wrap">
            <b>练习小结 · ${esc(p.title)}</b>
            <span class="tag ${acc >= 80 ? 'tag-green' : acc >= 60 ? 'tag-blue' : 'tag-red'}">正确率 ${acc}%</span>
          </div>
          <div class="stat-grid mt8" style="grid-template-columns:repeat(4,1fr);gap:10px">
            <div class="stat" style="box-shadow:none"><div class="lbl">题量</div><div class="val">${total}</div>${rule.ai && extra ? '<div class="delta">AI 追加 ' + extra + ' 题</div>' : ''}</div>
            <div class="stat" style="box-shadow:none"><div class="lbl">答对</div><div class="val">${right}</div></div>
            <div class="stat" style="box-shadow:none"><div class="lbl">用时</div><div class="val">${mmss(sec)}</div><div class="delta muted">平均 ${Math.round(sec / total)}s / 题</div></div>
            <div class="stat" style="box-shadow:none"><div class="lbl">错题</div><div class="val">${total - right}</div></div>
          </div>
          <div class="row wrap mt8" style="gap:8px">
            ${Object.keys(byType).map(t => {
              const b = byType[t]; const r = Math.round(b.r / b.n * 100);
              return `<span class="tag ${r >= 80 ? 'tag-green' : r >= 60 ? 'tag-blue' : 'tag-red'}">${QT[t]} ${r}%（${b.r}/${b.n}）</span>`;
            }).join('')}
          </div>
          <div class="row wrap mt16" style="gap:8px">
            <button class="btn btn-primary btn-sm" data-again>再来一轮</button>
            ${opt.homeText ? '<button class="btn btn-outline btn-sm" data-home>' + esc(opt.homeText) + '</button>' : ''}
            <button class="btn btn-outline btn-sm" data-wrong>把 ${total - right} 道错题加入错题本</button>
          </div>
        </div>
        <div class="mt16">
          <div class="strong mb8">逐题解析</div>
          ${per.map((x, k) => `<div class="mb8" style="padding:10px;border:1px solid ${x.ok ? '#bbf7d0' : '#fecaca'};border-radius:10px;background:${x.ok ? 'rgba(34,197,94,.05)' : 'rgba(239,68,68,.05)'}">
            <div class="row between wrap">
              <span class="strong small">第 ${k + 1} 题 · ${QT[x.q.type]} ${x.ok ? '✔' : '✘'}</span>
              <span class="small muted">${esc(x.q.kn ? L.knName(x.q.kn) : '')}</span>
            </div>
            <div class="small mt8">${esc(x.q.stem)}</div>
            <div class="small mt8">你的答案：<b>${esc(ansText(x.q, x.mine))}</b>　｜　正确答案：<b>${esc(rightText(x.q))}</b></div>
            <div class="small muted mt8">${esc(x.q.tip || '')}</div>
          </div>`).join('')}
        </div>`;
      box.querySelector('[data-again]').addEventListener('click', () => restart());
      if (opt.homeText) box.querySelector('[data-home]').addEventListener('click', () => { if (opt.onHome) opt.onHome(); });
      box.querySelector('[data-wrong]').addEventListener('click', () => {
        let n = 0;
        per.forEach(x => {
          if (x.ok) return;
          L.addWrong({ gid: p.gid, lesson: p.title, q: x.q.stem, mine: ansText(x.q, x.mine), right: rightText(x.q), tip: x.q.tip || '' });
          n++;
        });
        if (global.App && App.toast) App.toast(n ? `已把 ${n} 道错题加入错题本` : '本次没有错题');
      });
      const resObj = { right: right, total: total, acc: acc, sec: sec, extra: extra, byType: byType, key: res.key };
      if (opt.onFinish) opt.onFinish(resObj);
      /* 交卷后进入独立「练习小结」页：学时记录 / 错题本等回调已在上方完成 */
      const url = (typeof opt.resultUrl === 'function') ? opt.resultUrl(resObj) : opt.resultUrl;
      if (url) location.href = url;
      else box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function restart() {
      stop();
      qs = buildPaper(p, p.gid + '-r' + Date.now());
      ans = qs.map(blankAns);
      locked = qs.map(() => false);
      i = 0; done = false; extra = 0; t0 = Date.now();
      state.pendingL = null; state.pendingT = null; state.autoDone = false;
      q('[data-summary]').classList.add('hide');
      el.querySelector('[data-summary]').innerHTML = '';
      paint();
    }

    paint();
    return { destroy: stop, restart: restart };
  }

  global.Practice = {
    buildPaper: buildPaper, mount: mount, QT: QT, isRight: isRight,
    ansText: ansText, rightText: rightText, resultOf: resultOf
  };
})(window);
