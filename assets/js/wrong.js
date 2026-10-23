/* =========================================================
 *  错题集（练习 / 考核各一页共用）
 *  数据来源全部是本地「已发生」的记录，不做任何虚构：
 *    练习：每次练习交卷落一份 demo_prac_result_<key>（practice.js），逐题明细 per[].ok=false 即错题
 *    考核：每次机考交卷落一份 demo_exam_result_<key>（exam.html），逐题明细 per[].ok=false 即错题
 *    补充：手动「加入错题本」demo_lms_wrong；demo_wrong_extra 为旧版工作台「今日一图」写入的历史数据，仅做兼容读取
 *  掌握状态按「来源 + 题干」唯一键留存，重练答对即写入 demo_wrong_mastered
 * ========================================================= */
(function (global) {
  const QT = { judge: '判断题', single: '单选题', multi: '多选题', match: '连线题', pair: '配对题' };
  const MASTER_KEY = 'demo_wrong_mastered';   /* { [题唯一键]: { n: 连续答对次数, t: 日期 } } */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  function readJSON(k, fb) { try { return JSON.parse(localStorage.getItem(k)) || fb; } catch (e) { return fb; } }
  function ts(v) { const d = new Date(v); return isNaN(d.getTime()) ? 0 : d.getTime(); }
  function fmtAt(v) {
    const t = ts(v);
    if (!t) return String(v || '');
    const d = new Date(t), p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  /* 扫描某个前缀的全部结果记录 */
  function scan(prefix) {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k.indexOf(prefix) !== 0) continue;
        const r = readJSON(k, null);
        if (r && r.per) out.push(r);
      }
    } catch (e) { }
    return out;
  }
  function loadState() { return readJSON(MASTER_KEY, {}); }
  function saveState(m) { try { localStorage.setItem(MASTER_KEY, JSON.stringify(m)); } catch (e) { } }
  function isMastered(it) { const m = loadState(); return !!(m[it.key] && m[it.key].n > 0); }
  function setMastered(it, on) {
    const m = loadState();
    if (on) {
      const cur = m[it.key] || { n: 0, t: '' };
      m[it.key] = { n: cur.n + 1, t: new Date().toLocaleDateString('zh-CN') };
    } else delete m[it.key];
    saveState(m);
  }

  /* data.js / lms.js 用顶层 const 声明，不挂在 window 上，只能按标识符取（兼容 window 挂载的写法） */
  function mod(name, fallback) {
    if (name === 'DB') return (typeof DB !== 'undefined' && DB) ? DB : (global.DB || fallback);
    if (name === 'LMS') return (typeof LMS !== 'undefined' && LMS) ? LMS : (global.LMS || fallback);
    return global[name] || fallback;
  }

  function normImg(img) {
    if (!img || img.seed == null) return null;
    return { caseId: img.caseId || '', seed: img.seed, items: img.items || null };
  }
  function kindOf(it) {
    if (it.img) return '图像判读题';
    return QT[it.rawType] || '理论题';
  }

  /* 汇总：同来源 + 同题干只保留一条，累计错误次数，保留最近一次时间 */
  function merge(map, it) {
    const key = it.src + '|' + it.from + '|' + it.q;
    Object.assign(it, { key: key, kind: kindOf(it), times: 1 });
    const cur = map.get(key);
    if (cur) { cur.times++; if (ts(it.at) > ts(cur.at)) cur.at = it.at; if (!cur.img && it.img) cur.img = it.img; return; }
    map.set(key, it);
  }

  function collect(mode) {
    const map = new Map();
    if (mode === 'prac') {
      /* ① 练习交卷结果：逐题明细里答错的 */
      scan('demo_prac_result_').forEach(r => {
        (r.per || []).forEach(x => {
          if (x.ok) return;
          const it = {
            id: 'P:' + r.key + ':' + x.n, src: 'prac', from: r.title || '图像判读练习',
            at: r.at, rawType: x.type, img: normImg(x.img), q: x.stem || '', opts: x.opts || null,
            mine: x.mine, right: x.right, tip: x.tip || '', kn: x.knName || '', cls: r.cls || ''
          };
          merge(map, it);
        });
      });
      /* ② 旧版工作台「今日一图」判错的历史包裹（功能已下线，仅兼容已有数据） */
      (readJSON('demo_wrong_extra', [])).forEach((w, i) => {
        merge(map, {
          id: 'D:' + w.seed + ':' + i, src: 'daily', from: w.from || '工作台 · 今日一图',
          at: w.t, rawType: 'judge', img: normImg({ caseId: w.caseId, seed: w.seed }),
          q: w.q || '', opts: null, mine: w.mine, right: w.right, tip: w.tip || '', cat: w.cat || ''
        });
      });
      /* ③ 系统内置样例错题（DB.wrongBook，真实素材 seed，作为演示初始数据） */
      const builtin = (mod('DB', null) || {}).wrongBook || [];
      builtin.forEach(w => {
        merge(map, {
          id: 'B:' + w.seed, src: 'builtin', from: '历史错题（示例）', at: '', rawType: 'judge',
          img: normImg({ caseId: w.caseId, seed: w.seed }), q: w.q || '', opts: null,
          mine: w.mine, right: w.right, tip: w.tip || '', cat: w.cat || ''
        });
      });
      /* ④ 手动「加入错题本」（练习侧） */
      const LMS = mod('LMS', null);
      (LMS && LMS.wrongList ? LMS.wrongList() : []).forEach((w, i) => {
        if (w.src === 'exam') return;
        merge(map, {
          id: 'L:' + (w.t || i) + ':' + i, src: 'prac', from: w.lesson || w.gid || '手加入库',
          at: w.t, rawType: w.type || '', img: normImg(w.img), q: w.q || '', opts: w.opts || null,
          mine: w.mine, right: w.right, tip: w.tip || ''
        });
      });
    } else {
      /* 考核侧：每次交卷的成绩明细 + 手动加入的考核错题 */
      scan('demo_exam_result_').forEach(r => {
        (r.per || []).forEach(x => {
          if (x.ok) return;
          merge(map, {
            id: 'E:' + r.key + ':' + x.n, src: 'exam', from: r.title || '在线考核',
            at: r.at, rawType: x.kind === '图像判读题' ? 'judge' : '', kindFix: x.kind,
            img: normImg(x.img), q: x.q || '', opts: x.opts || null,
            mine: x.mine, right: x.right, tip: x.tip || ''
          });
        });
      });
      const LMS = mod('LMS', null);
      (LMS && LMS.wrongList ? LMS.wrongList() : []).forEach((w, i) => {
        if (w.src !== 'exam') return;
        merge(map, {
          id: 'L:' + (w.t || i) + ':' + i, src: 'exam', from: w.lesson || '在线考核',
          at: w.t, rawType: '', kindFix: w.kind, img: normImg(w.img), q: w.q || '',
          opts: w.opts || null, mine: w.mine, right: w.right, tip: w.tip || ''
        });
      });
    }
    const list = Array.from(map.values());
    list.forEach(it => { if (it.kindFix) it.kind = it.kindFix; });
    /* 最近错的排前面 */
    list.sort((a, b) => ts(b.at) - ts(a.at));
    return list;
  }

  /* 重练选项：优先用原题选项；没有原题选项时退化为「存在 / 无违禁品」二选一 */
  function retryOpts(it) {
    if (it.opts && it.opts.length) {
      const txt = String(it.right || '').replace(/^[A-Da-d][.、]\s*/, '').trim();
      let a = it.opts.findIndex(o => String(o).trim() === txt);
      if (a < 0) a = 0;
      return { opts: it.opts.slice(), a: a };
    }
    const yes = /存在|违禁/.test(it.right || '');
    return { opts: yes ? ['存在违禁品（需开包复检）', '无违禁品（可正常放行）'] : ['无违禁品（可正常放行）', '存在违禁品（需开包复检）'], a: 0 };
  }
  function canRetry(it) {
    return (it.opts && it.opts.length) || !!(it.img) || /存在|无违禁|违禁/.test(String(it.right || ''));
  }

  function imgHTML(img, maxWidth) {
    if (!img || !global.XRay || !XRay.build) return '';
    return '<div class="wrong-img" style="max-width:' + (maxWidth || 300) + 'px">' +
      XRay.build({ caseId: img.caseId || '', seed: img.seed, view: 'main', mode: 'color' }) + '</div>';
  }

  /* 看图复核（全屏）：双视角 / 多角度同屏，并给出本题答案与要点 */
  function reviewSheet(it) {
    const App = global.App;
    App.sheet({
      title: '看图复核 · ' + (it.from || '错题'),
      tag: isMastered(it) ? '已掌握' : '待掌握', tagCls: isMastered(it) ? 'tag-green' : 'tag-red',
      width: '94vw',
      sections: [
        { t: 'xray', seed: it.img.seed, caseId: it.img.caseId || '', items: it.img.items, title: '双视角 / 多角度同屏（可切换）', viewer: true, dual: false, grid: 'pkg' },
        { t: 'html', html: `<div class="sheet-sec"><h4>题干</h4><div style="font-size:14px;line-height:1.8">${esc(it.q || '—')}</div></div>` },
        { t: 'html', html: `<div class="small"><div style="color:#f87171">我的答案：${esc(it.mine || '—')}</div><div style="color:#4ade80">正确答案：${esc(it.right || '—')}</div><div class="muted mt8">要点：${esc(it.tip || '—')}</div></div>` }
      ],
      actions: [
        canRetry(it) ? { text: '重练本题', cls: 'btn-primary', on: a => { a.close(); goTake(page.mode, it); } } : null,
        it.img ? { text: '相似题训练', cls: 'btn-outline', on: a => { a.close(); similarSheet(it); } } : null,
        { text: isMastered(it) ? '取消掌握' : '标记已掌握', cls: 'btn-outline', on: a => {
          const on = !isMastered(it);
          setMastered(it, on);
          App.toast(on ? '已标记为掌握' : '已取消掌握，题目回到待重练列表');
          a.close(); if (page.refresh) page.refresh(); } },
        { text: '关闭', cls: 'btn-outline', on: a => a.close() }
      ].filter(Boolean)
    });
  }

  function similarSheet(it) {
    const seed = it.img && it.img.seed >= 0 ? it.img.seed : 0;
    App.sheet({
      title: '相似题训练 · ' + it.kind, tag: 'AI 生成', width: '94vw',
      sections: [
        { t: 'xray', seed: seed + 500, title: '对照样本 A' },
        { t: 'xray', seed: seed + 900, title: '对照样本 B' },
        { t: 'list', title: '辨析要点', items: [
          { no: 1, title: '先看颜色：橙色＝有机物、绿色＝混合物、蓝色＝金属', state: 'done' },
          { no: 2, title: '再看轮廓：刀刃、枪管、雷管等特征形', state: 'done' },
          { no: 3, title: '后看位置：夹层、底部、电器腔', state: 'done' },
          { no: 4, title: '易错提醒：' + (it.tip || '—'), state: 'cur' }] }
      ],
      actions: [
        { text: '关闭', cls: 'btn-outline', on: a => a.close() },
        { text: '去判图练习 →', cls: 'btn-primary', on: a => { a.close(); App.go('class.html'); } }
      ]
    });
  }

  /* 单题重练（全屏）：先只看题干与图像并作答，选完才判定并给出答案与要点，答对写入掌握状态 */
  function retryOne(it, after) {
    const o = retryOpts(it);
    const state = { picked: -1 };
    const cfg = () => ({
      title: '错题重练 · ' + it.kind,
      tag: isMastered(it) ? '已掌握' : '待掌握', tagCls: isMastered(it) ? 'tag-green' : 'tag-red',
      width: '94vw',
      sections: [
        it.img ? { t: 'xray', seed: it.img.seed, caseId: it.img.caseId || '', items: it.img.items, title: '题目图像', viewer: true } : null,
        { t: 'html', html: `<div class="sheet-sec"><h4>题干</h4><div style="font-size:14px;line-height:1.8">${esc(it.q || '—')}</div></div>` },
        { t: 'list', title: '选项', items: o.opts.map((t, j) => ({
            no: 'ABCD'[j], title: t,
            state: state.picked >= 0 ? (j === o.a ? 'done' : (j === state.picked ? 'cur' : '')) : '',
            st: state.picked >= 0 ? (j === o.a ? '正确答案' : (j === state.picked ? '你的选择' : '')) : '',
            on: () => pick(j) })) },
        state.picked >= 0 ? { t: 'html', html: `<div class="role-note${state.picked === o.a ? '' : ' warn'}" style="margin:0">${
          state.picked === o.a ? '回答正确，本题已标记为<b>已掌握</b>。' : '回答有误，本题仍留在错题集，建议先「看图复核」再重练。'}</div>` } : null,
        state.picked >= 0 ? { t: 'kv', title: '判读要点', items: [
          ['我的答案', it.mine || '—'],
          ['正确答案', 'ABCD'[o.a] + ' · ' + o.opts[o.a]],
          ['易错点', it.tip || '—'],
          ['重练记录', (loadState()[it.key] ? loadState()[it.key].n + ' 次正确' : '暂无')]] } : null
      ].filter(Boolean),
      actions: [
        { text: isMastered(it) ? '取消掌握' : '标记已掌握', cls: 'btn-outline', on: a => {
          const on = !isMastered(it);
          setMastered(it, on);
          App.toast(on ? '已标记为掌握' : '已取消掌握，题目回到待重练列表');
          a.close(); if (after) after(); } },
        it.img ? { text: '看图复核', cls: 'btn-outline', on: a => { a.close(); reviewSheet(it); } } : null,
        it.img ? { text: '相似题训练', cls: 'btn-outline', on: a => { a.close(); similarSheet(it); } } : null,
        { text: '关闭', cls: 'btn-primary', on: a => a.close() }
      ].filter(Boolean)
    });
    const api = App.sheet(cfg());
    function pick(j) {
      if (state.picked >= 0) return;
      state.picked = j;
      const okNow = j === o.a;
      if (okNow) setMastered(it, true); else setMastered(it, false);
      api.update(cfg());
      App.toast(okNow ? '回答正确，已标记为掌握' : '回答有误，请看判读要点');
      if (after) after();
    }
    return api;
  }

  /* 重练页地址：直接打开独立页 wrong-take.html 时用（一键重练 &all=1，单题 &k=题键） */
  function takeURL(mode, it) {
    const q = ['mode=' + encodeURIComponent(mode || 'prac')];
    if (it && it.key) q.push('k=' + encodeURIComponent(it.key)); else q.push('all=1');
    return 'wrong-take.html?' + q.join('&');
  }

  /* 本轮要练的题：一键重练 = 全部待掌握；单题 = 先做这一题，后面接上其余待掌握 */
  function takeItems(mode, key, all) {
    const list = collect(mode);
    const todo = list.filter(x => !isMastered(x));
    if (all) return todo.slice();
    const one = key ? list.filter(x => x.key === key)[0] : null;
    return one ? [one].concat(todo.filter(x => x.key !== one.key)) : todo.slice();
  }

  /* 从错题集页点「一键重练 / 重练」→ 就在这一次点击的手势里开全屏重练层 */
  function goTake(mode, it) {
    openTake({
      mode: mode, key: it && it.key, all: !it,
      onExit: () => { if (page.refresh) page.refresh(); }
    });
  }

  /* =========================================================
   *  错题重练独立页引擎（wrong-take.html 使用）
   *  逐题作答 → 即时判定 → 判读要点；「一键重练」进来的自动进下一题，单题进来的手动点下一题
   *  答对即写入掌握状态（demo_wrong_mastered），答错保留在错题集
   * ========================================================= */
  function mountTake(opt) {
    const host = typeof opt.host === 'string' ? document.getElementById(opt.host) : opt.host;
    if (!host) return null;
    const items = (opt.items || []).slice();
    const auto = !!opt.auto;              /* 一键重练：答完倒计时自动进下一题 */
    let i = 0, right = 0, picked = -1, tick = null;

    function stopTick() { if (tick) { clearInterval(tick); tick = null; } }
    function cur() { return items[i]; }
    /* 退出本轮：嵌入在错题集页的全屏层里就是「关层回列表」，独立页里才是跳回 wrong.html */
    function back() {
      if (typeof opt.onExit === 'function') return opt.onExit();
      location.href = 'wrong.html?tab=' + encodeURIComponent(opt.mode || 'prac');
    }

    /* 题头右上角的操作区：与练习答题页同一位置、同一排布 */
    function navBar() {
      const last = i === items.length - 1;
      const nav = document.createElement('div');
      nav.className = 'wt-nav';
      nav.innerHTML = `
        <button class="btn btn-sm btn-outline" data-prev${i > 0 ? '' : ' disabled'}>← 上一题</button>
        <button class="btn btn-sm btn-primary" data-next>${last ? '完成 →' : '下一题 →'}</button>
        <button class="btn btn-sm btn-outline" data-end>结束本轮</button>`;
      nav.querySelector('[data-prev]').addEventListener('click', () => { if (i > 0) { i--; paint(); } });
      nav.querySelector('[data-next]').addEventListener('click', () => {
        if (!last) { i++; paint(); } else summary();
      });
      nav.querySelector('[data-end]').addEventListener('click', back);
      return nav;
    }

    /* 单题渲染：与练习答题页同一套布局 —— 宽屏下判图在左、题干与选项在右上，操作在题头右上角 */
    function paint() {
      stopTick();
      const it = cur();
      const o = retryOpts(it);
      picked = -1;
      host.innerHTML = `
        <div class="row between center wrap mb8">
          <div class="row center" style="gap:8px">
            <span class="tag tag-blue">${esc(it.kind)}</span>
            <span class="tag ${isMastered(it) ? 'tag-green' : 'tag-red'}">${isMastered(it) ? '已掌握' : '待掌握'}</span>
            <span class="small muted" data-idx>第 ${i + 1} / ${items.length} 题</span>
            <span class="small muted" data-prog>${esc(it.from)}${it.at ? ' · ' + esc(fmtAt(it.at)) : ''}　已答对 ${right}</span>
          </div>
          <div data-navslot></div>
        </div>
        <div class="bar mb8"><i data-bar style="width:${Math.round(i / items.length * 100)}%"></i></div>
        <div class="wt-body${it.img ? ' has-img' : ''}">
          ${it.img ? '<div class="wt-imgcol"><div class="wt-viewer" data-viewer></div></div>' : ''}
          <div class="wt-qcol">
            <div class="strong">${esc(it.q || '—')}</div>
            <div class="mt8">${o.opts.map((t, j) =>
              `<div class="wt-opt" data-j="${j}"><b>${'ABCD'[j] || (j + 1)}</b><span>${esc(t)}</span></div>`).join('')}
            </div>
            <div data-fb></div>
          </div>
        </div>
        <div class="mt16 hide" data-summary></div>`;
      const slot = host.querySelector('[data-navslot]');
      if (slot) slot.replaceWith(navBar());
      if (it.img && global.XRay && XRay.viewer) {
        /* 与练习答题页一致：默认单视角，需要复核再开第二视角 / 多角度 */
        global.XRay.viewer(host.querySelector('[data-viewer]'), {
          seed: it.img.seed, caseId: it.img.caseId || '', items: it.img.items, dual: false
        });
      }
      host.querySelectorAll('.wt-opt').forEach(b => b.addEventListener('click', () => pick(parseInt(b.dataset.j, 10))));
      if (opt.onStep) opt.onStep({ i: i, n: items.length, right: right });
    }

    function pick(j) {
      if (picked >= 0) return;
      const it = cur(), o = retryOpts(it);
      picked = j;
      const ok = j === o.a;
      setMastered(it, ok);
      if (ok) right++;
      host.querySelectorAll('.wt-opt').forEach(b => {
        const k = parseInt(b.dataset.j, 10);
        b.classList.add('lock');
        if (k === o.a) b.classList.add('ok'); else if (k === j) b.classList.add('bad');
      });
      const last = i + 1 >= items.length;
      const fb = host.querySelector('[data-fb]');
      if (fb) fb.innerHTML = `
        <div class="wt-fb ${ok ? 'ok' : 'bad'}">
          <div class="row between wrap" style="gap:8px">
            <b>${ok ? '✔ 回答正确，本题已标记为已掌握' : '✘ 回答有误，本题保留在错题集'}</b>
            ${auto && !last ? '<span class="small muted" data-tip></span>' : ''}
          </div>
          <div class="mt8">你的答案：${esc(('ABCD'[j] || '') + '. ' + o.opts[j])}　｜　正确答案：${esc(('ABCD'[o.a] || '') + '. ' + o.opts[o.a])}</div>
          ${it.mine ? `<div class="muted">上次错答：${esc(it.mine)}</div>` : ''}
          <div class="mt8">判读要点：${esc(it.tip || '—')}</div>
        </div>`;
      const prog = host.querySelector('[data-prog]');
      if (prog) prog.textContent = esc(it.from) + (it.at ? ' · ' + fmtAt(it.at) : '') + '　已答对 ' + right;
      const bar = host.querySelector('[data-bar]');
      if (bar) bar.style.width = Math.round((i + 1) / items.length * 100) + '%';
      if (opt.onStep) opt.onStep({ i: i, n: items.length, right: right });
      if (last) { summary(); return; }
      if (auto) {
        let s = 3;
        const tip = host.querySelector('[data-tip]');
        if (tip) tip.textContent = s + 's 后自动进入下一题';
        tick = setInterval(() => {
          s--;
          if (s <= 0) { stopTick(); i++; paint(); return; }
          if (tip) tip.textContent = s + 's 后自动进入下一题';
        }, 1000);
      }
    }

    /* 一轮结束小结：答对 / 总题数 + 再练一轮 / 返回错题集 */
    function summary() {
      const box = host.querySelector('[data-summary]');
      if (!box) return;
      const n = items.length;
      box.classList.remove('hide');
      box.innerHTML = `
        <div class="card-pad" style="border:1px solid var(--line);border-radius:12px">
          <div class="row between wrap" style="gap:8px">
            <b>本轮重练小结</b>
            <span class="tag ${right === n ? 'tag-green' : right * 2 >= n ? 'tag-blue' : 'tag-red'}">答对 ${right} / ${n}</span>
          </div>
          <div class="small muted mt8">答错的题目保留在错题集，可继续重练。</div>
          <div class="row wrap mt16" style="gap:8px">
            <button class="btn btn-sm btn-primary" data-again>再练一轮</button>
            <button class="btn btn-sm btn-outline" data-back2>返回错题集</button>
          </div>
        </div>`;
      box.querySelector('[data-again]').addEventListener('click', () => { i = 0; right = 0; paint(); });
      box.querySelector('[data-back2]').addEventListener('click', back);
    }

    paint();
    return { back: back };
  }

  /* =========================================================
   *  全屏重练层：错题集页内直接铺满屏幕重练（不再跳转新页面）
   *  浏览器只允许用户手势里调用 requestFullscreen，新开页面没有手势、一定进不了全屏；
   *  所以「一键重练 / 重练」就在本次点击手势内对重练层发起全屏 —— 这是唯一能真正自动全屏的时机。
   *  万一被拒（站点设置 / 内核差异），层仍铺满视口（视觉等同全屏），点层内任意处补一次请求。
   *  退出全屏（Esc 或「⤢ 退出全屏」）即关闭本层、回到错题集列表。
   * ========================================================= */
  function openTake(opt) {
    const App = global.App || {};
    const mode = opt.mode || 'prac';
    const items = opt.items || takeItems(mode, opt.key || '', !!opt.all);
    if (!items.length) {
      App.toast && App.toast(opt.all ? '当前没有待掌握的错题' : '这道题已不在错题集');
      return null;
    }

    const layer = document.createElement('div');
    layer.className = 'wt-layer';
    layer.innerHTML = `
      <div class="wt-layer-top">
        <button class="btn btn-sm btn-outline" data-exit>← 返回错题集</button>
        <span class="strong small">${mode === 'exam' ? '考核错题重练' : '练习错题重练'}</span>
        <span class="tag tag-purple" data-prog></span>
        <span class="sp"></span>
        <button class="btn btn-sm btn-outline" data-fs>⤢ 退出全屏</button>
      </div>
      <div class="wt-layer-main"><div class="wt-layer-wrap"><div data-host></div></div></div>`;
    document.body.appendChild(layer);
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let closed = false, wasFs = false;
    const prog = layer.querySelector('[data-prog]');
    const fsBtn = layer.querySelector('[data-fs]');

    function syncFsBtn() {
      const on = document.fullscreenElement === layer;
      fsBtn.textContent = on ? '⤢ 退出全屏' : '⛶ 进入全屏';
    }
    function enter() {
      try {
        const r = layer.requestFullscreen && layer.requestFullscreen();
        if (r && r.catch) r.catch(() => { });
      } catch (e) { }
    }
    function close() {
      if (closed) return;
      closed = true;
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('keydown', onKey, true);
      try { if (document.fullscreenElement === layer && document.exitFullscreen) document.exitFullscreen(); } catch (e) { }
      layer.remove();
      document.body.style.overflow = bodyOverflow;
      if (typeof opt.onExit === 'function') opt.onExit();
    }
    function onFs() {
      if (document.fullscreenElement === layer) { wasFs = true; syncFsBtn(); return; }
      syncFsBtn();
      /* 退出全屏（Esc / 点按钮）= 结束本轮，直接回错题集列表 */
      if (wasFs) close();
    }
    function onKey(e) { if (e.key === 'Escape' && !document.fullscreenElement) close(); }

    /* 关键：这次调用就在用户点击「一键重练 / 重练」的手势里，浏览器会放行 */
    enter();
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('keydown', onKey, true);
    /* 兜底：被拒时层已铺满视口，点层内任意处再补一次全屏 */
    layer.addEventListener('pointerdown', () => { if (!document.fullscreenElement) enter(); }, true);

    layer.querySelector('[data-exit]').addEventListener('click', close);
    fsBtn.addEventListener('click', () => {
      /* 正在全屏 → 先退出全屏，fullscreenchange 里自动关层回列表；没全屏就直接关 */
      if (document.fullscreenElement === layer) {
        try { document.exitFullscreen(); } catch (e) { }
        return;
      }
      close();
    });

    mountTake({
      host: layer.querySelector('[data-host]'), items: items, auto: !!opt.all, mode: mode,
      onStep: p => { prog.textContent = `第 ${p.i + 1} / ${p.n} 题 · 已答对 ${p.right}`; },
      onExit: close
    });
    syncFsBtn();
    return { close: close };
  }

  /* 页面主体：统计 + 筛选 + 列表 */
  const page = { mode: 'prac', refresh: null };

  function stats(list) {
    const img = list.filter(x => x.kind === '图像判读题').length;
    const todo = list.filter(x => !isMastered(x)).length;
    return [
      { l: '错题总数', v: list.length },
      { l: '图像判读题', v: img },
      { l: '理论题', v: list.length - img },
      { l: '待掌握', v: todo }
    ];
  }
  function chips(list, cur) {
    const f = [
      { k: 'all', n: '全部 ' + list.length },
      { k: 'todo', n: '待掌握 ' + list.filter(x => !isMastered(x)).length },
      { k: 'done', n: '已掌握 ' + list.filter(x => isMastered(x)).length },
      { k: 'img', n: '图像题 ' + list.filter(x => x.kind === '图像判读题').length },
      { k: 'txt', n: '理论题 ' + list.filter(x => x.kind !== '图像判读题').length }
    ];
    return f.map(x => `<button class="btn btn-sm ${cur === x.k ? 'btn-primary' : 'btn-outline'}" data-f="${x.k}">${x.n}</button>`).join('');
  }
  function filterList(list, f) {
    if (f === 'todo') return list.filter(x => !isMastered(x));
    if (f === 'done') return list.filter(x => isMastered(x));
    if (f === 'img') return list.filter(x => x.kind === '图像判读题');
    if (f === 'txt') return list.filter(x => x.kind !== '图像判读题');
    return list;
  }
  /* 列表只做常规清单：题干摘要 + 题型 / 状态 / 错误次数 + 时间与来源。
     判图图像、选项、我的答案与正确答案、判读要点等完整题目内容，一律点开全屏页再看 */
  function brief(s, n) {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n) + '…' : (t || '（无题干）');
  }
  function rowHTML(it) {
    const ok = isMastered(it);
    return `<div class="row between wrap" style="padding:10px 0;border-bottom:1px dashed var(--line);cursor:pointer" data-open="${esc(it.key)}">
      <div style="flex:1;min-width:0">
        <div class="row wrap center" style="gap:6px">
          <span class="strong">${esc(brief(it.q, 34))}</span>
          <span class="tag tag-gray">${esc(it.kind)}</span>
          ${ok ? '<span class="tag tag-green">已掌握</span>' : '<span class="tag tag-red">待掌握</span>'}
          ${it.times > 1 ? `<span class="tag tag-amber">错 ${it.times} 次</span>` : ''}
        </div>
        <div class="small muted">${esc(it.from)}${it.at ? ' · 最近错误 ' + esc(fmtAt(it.at)) : ''}</div>
      </div>
      <button class="btn btn-sm ${ok ? 'btn-outline' : 'btn-primary'}" data-open="${esc(it.key)}">${ok ? '再看一次' : '重练 →'}</button>
    </div>`;
  }
  /* 点开 = 独立重练页（全屏作答，答对即标记掌握）；无法作答的题目仍走看图复核 */
  function openDetail(it) {
    if (canRetry(it)) goTake(page.mode, it); else reviewSheet(it);
  }

  function mount(opt) {
    const host = document.getElementById((opt && opt.host) || 'host');
    const mode = (opt && opt.mode) || 'prac';
    page.mode = mode;
    let filter = 'all';
    let list = collect(mode);

    function refresh() {
      list = collect(mode);
      render();
    }
    page.refresh = refresh;

    const pg = { page: 1, size: 10 };

    function render() {
      const all = list;
      const shown = filterList(all, filter);
      const st = stats(all);
      host.innerHTML = `
        <div class="stat-grid" style="grid-template-columns:repeat(4,1fr);gap:10px">
          ${st.map(s => `<div class="stat" style="box-shadow:none"><div class="lbl">${s.l}</div><div class="val">${s.v}</div></div>`).join('')}
        </div>
        <div class="card mt16">
          <div class="card-head"><h3>${esc(opt.title || '错题列表')}</h3>
            <div class="row wrap" style="gap:6px">
              <button class="btn btn-sm btn-primary" id="wrRetryAll">一键重练（${all.filter(x => !isMastered(x)).length}）</button>
            </div>
          </div>
          <div class="card-pad">
            <div class="row wrap" style="gap:6px">${chips(all, filter)}</div>
            <div class="mt16" id="wrList"></div>
            <div class="pager" id="wrPager"></div>
          </div>
        </div>`;
      const box = host.querySelector('#wrList');
      /* 分页只切当前展示的那一段；[data-open] 是按 key 在 shown 里找对象，所以 whatever 页都能定位到 */
      box.innerHTML = App.pageSlice(shown, pg).length ? App.pageSlice(shown, pg).map(rowHTML).join('')
        : `<div class="small muted" style="padding:14px;border:1px dashed var(--line);border-radius:10px">${esc(opt.emptyText || '暂无错题')}</div>`;
      App.pageBar(host.querySelector('#wrPager'), pg, shown.length, render);
      host.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { filter = b.dataset.f; pg.page = 1; render(); }));
      /* 点整行或右侧按钮都进独立重练页（全屏作答，题干 / 图像 / 选项都在重练页里） */
      host.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        const it = byKey(shown, b.dataset.open);
        if (it) openDetail(it);
      }));
      host.querySelector('#wrRetryAll').addEventListener('click', () => {
        if (!all.some(x => !isMastered(x))) return App.toast('当前没有待掌握的错题');
        goTake(mode, null);   /* 一键重练：全部待掌握错题，答完自动进下一题 */
      });
    }
    function byKey(list_, k) { return list_.filter(x => x.key === k)[0]; }
    render();
  }

  global.Wrong = {
    collect: collect, mount: mount, mountTake: mountTake, retryOne: retryOne, imgHTML: imgHTML,
    esc: esc, fmtAt: fmtAt, isMastered: isMastered, setMastered: setMastered, canRetry: canRetry,
    retryOpts: retryOpts, takeURL: takeURL, takeItems: takeItems, openTake: openTake
  };
})(window);
