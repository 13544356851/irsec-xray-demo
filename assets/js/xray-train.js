/* 场景判图训练引擎（需求「场景化的专项训练（集中判图等、考试场景）」）
 * 需求口径：图像学习升级（双视角 / 多角度实物对照 / 教学模式升级 / 场景化专项训练）
 * 是融入学习、练习、考核各环节的能力，不单独成立模块；本引擎只提供能力，不提供独立页面。
 * 落地形态：作为「培训班练习」的一种形式（LMS 练习的 mode='scene'），由教员在培训班「练习配置」里
 * 创建（场景 / 判图张数 / 限时），学员端在班级页「本班练习」就地开练；成绩不入库考核，
 * 判错的包裹可一键写入练习错题集。
 */
(function (global) {
  const GROUPS = {
    '火种类': ['lighter'],
    '管制器具': ['knife', 'tool'],
    '枪支弹药': ['gun', 'ammo'],
    '爆炸装置': ['explosive'],
    '液体/粉末': ['bottle', 'powder'],
    '压力容器/电池': ['aerosol', 'battery']
  };
  const CATS = Object.keys(GROUPS).concat(['无违禁品']);
  /* 真实素材的判读结论 → 类别组（真实包裹的违禁品名称来自旧系统回查记录） */
  const NAME_GROUP = {
    '火种': '火种类', '锐器': '管制器具', '刀具': '管制器具', '工具': '管制器具',
    '枪支': '枪支弹药', '弹药': '枪支弹药', '爆炸装置': '爆炸装置',
    '液体': '液体/粉末', '粉末': '液体/粉末', '毒品': '液体/粉末',
    '压力容器': '压力容器/电池', '电池': '压力容器/电池'
  };
  /* 某张真实素材对应的类别组集合（无违禁品则为空数组） */
  function groupsOfCase(c) {
    if (!c || !c.threat) return [];
    const g = NAME_GROUP[c.name] || '';
    return g ? [g] : [];
  }

  function groupsOf(items) {
    const s = {};
    Object.keys(GROUPS).forEach(g => { if (items.some(i => GROUPS[g].indexOf(i) >= 0)) s[g] = 1; });
    return Object.keys(s);
  }
  /* 按编号取真实包裹（教员在专项训练里指定了「就用这几个包裹练」时用）。
     结构与 XRay.drawCase 一致：viewer 认 seed / caseId / items，判定认 threat / name / cls */
  function pickById(id, seed) {
    const c = global.XRay.caseById(id);
    if (!c) return null;
    return {
      seed: seed, caseId: c.id, threat: !!c.threat, items: [], files: c.files,
      threats: c.threat ? [c.name] : [], name: c.name || '', cls: c.cls || ''
    };
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  function mmss(s) { return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  /* lms.js 用顶层 const 声明 LMS，不挂在 window 上，这里按标识符取（与 wrong.js 的 mod() 同理） */
  function lmsOf() {
    try { return (typeof LMS !== 'undefined' && LMS) ? LMS : (global.LMS || null); } catch (e) { return global.LMS || null; }
  }

  /**
   * @param {HTMLElement} el
   * @param {Object} opt { scene, count, limitSec, mock, onFinish(result) }
   */
  function mount(el, opt) {
    if (!el || !global.XRay) return { destroy: function () {} };
    opt = opt || {};
    /* 指定了包裹清单就逐张按清单出图；清单短于张数时循环（想多练几轮直接把张数改大即可） */
    const ids = (opt.caseIds || []).filter(id => !!id).slice(0, 60);
    const N = ids.length
      ? Math.min(Math.max(+opt.count || ids.length, 1), 60)
      : (opt.count || 10);
    const limit = opt.limitSec || 0;
    const scene = opt.scene || '集中判图';
    const mock = !!opt.mock;
    let idx = 0, right = 0, miss = 0, wrong = 0, times = [], t0 = Date.now();
    let cur = null, timer = null, done = false;
    const picked = new Set();
    const per = [];   /* 逐张明细：供练习记录与错题集使用（错题集只收 ok=false 的张） */

    el.innerHTML = `
      <div class="row between center mb8">
        <div>
          <span class="strong" data-idx>第 1 / ${N} 张</span>
          <span class="small muted">　场景：${esc(scene)}${limit ? '　限时 ' + limit + 's / 张' : ''}</span>
        </div>
        <span class="tag tag-gray" data-timer>00:00</span>
      </div>
      <div data-viewer></div>
      <div class="train-task mt16">
        <div class="strong">这张过机图里有违禁品吗？</div>
        <div class="small muted mt4">勾选包裹里出现的类别（多选，同一件物品只算一类）；看着没有问题就勾「无违禁品」再提交。判完立刻出对错。</div>
      </div>
      <div class="cat-chips mt12" data-cats></div>
      <div class="row wrap mt16" style="gap:8px">
        <button class="btn btn-primary btn-sm" data-submit>提交判定</button>
        <button class="btn btn-outline btn-sm" data-next>下一张 →</button>
      </div>
      <div class="mt16 hide" data-result></div>
      <div class="mt16 hide" data-summary></div>`;

    const q = s => el.querySelector(s);
    /* dual：双视角并排。手机上屏窄（小程序），两张挤一起看不清，走单图 + 模式切换 */
    const viewer = global.XRay.viewer(q('[data-viewer]'), { dual: opt.dual !== false });

    function paintCats() {
      q('[data-cats]').innerHTML = CATS.map(c =>
        `<button data-c="${esc(c)}" class="${picked.has(c) ? 'on' : ''}">${esc(c)}</button>`).join('');
      q('[data-cats]').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        if (done) return;
        picked.has(b.dataset.c) ? picked.delete(b.dataset.c) : picked.add(b.dataset.c);
        paintCats();
      }));
    }
    function next() {
      if (done) return;
      const seed = Math.floor(Math.random() * 99999) + 1000;
      cur = ids.length ? pickById(ids[idx % ids.length], seed) : global.XRay.drawCase(seed);
      /* 编号对不上（素材被换掉）时退回随机抽，别让整轮卡住 */
      if (!cur) cur = global.XRay.drawCase(seed);
      idx++;
      q('[data-idx]').textContent = `第 ${idx} / ${N} 张`;
      viewer.set({ seed: seed, caseId: cur.caseId || '', items: cur.items });
      picked.clear(); paintCats();
      q('[data-result]').classList.add('hide');
      t0 = Date.now(); startTimer();
    }
    function startTimer() {
      clearInterval(timer);
      timer = setInterval(() => {
        const s = Math.floor((Date.now() - t0) / 1000);
        q('[data-timer]').textContent = mmss(s);
        if (limit && s >= limit) { clearInterval(timer); submit(true); }
      }, 1000);
    }
    function submit(timeout) {
      if (!cur || done) return;
      clearInterval(timer);
      const truth = groupsOfCase(cur);
      const sel = new Set([...picked].filter(s => s !== '无违禁品'));
      const missing = truth.filter(t => !sel.has(t));
      const extra = [...sel].filter(s => truth.indexOf(s) < 0);
      const ok = !missing.length && !extra.length;
      const sec = Math.round((Date.now() - t0) / 1000);
      right += ok ? 1 : 0; miss += missing.length; wrong += extra.length; times.push(sec);
      per.push({
        n: idx, seed: cur.seed, caseId: cur.caseId || '', items: cur.items || [],
        mine: [...sel].join('、') || '无违禁品', right: truth.join('、') || '无违禁品',
        miss: missing.slice(), extra: extra.slice(), ok: ok, sec: sec, timeout: !!timeout,
        name: cur.threat ? (cur.name || '危险物品') : '', cls: cur.cls || ''
      });

      q('[data-cats]').querySelectorAll('button').forEach(b => {
        if (truth.indexOf(b.dataset.c) >= 0) b.classList.add('ok');
        if (sel.has(b.dataset.c) && truth.indexOf(b.dataset.c) < 0) b.classList.add('bad');
      });
      const box = q('[data-result]');
      box.classList.remove('hide');
      box.innerHTML = `
        <div class="card-pad" style="border:1px solid ${ok ? '#22c55e' : '#ef4444'};border-radius:12px;background:${ok ? 'rgba(34,197,94,.07)' : 'rgba(239,68,68,.06)'}">
          <div class="row between"><b style="color:${ok ? '#4ade80' : '#f87171'}">${ok ? '✔ 判读正确' : (timeout ? '✘ 超时未判' : '✘ 判读有误')}　耗时 ${sec}s</b></div>
          <div class="small mt8">正确答案：<b>${truth.map(esc).join('、') || '无违禁品'}</b></div>
          <div class="small">本包裹判读结论：<b>${cur.threat ? esc((cur.name || '危险物品') + (cur.cls ? '（' + cur.cls + '）' : '')) : '未发现危险物品'}</b></div>
        </div>`;
      if (idx >= N) finish();
    }
    function finish() {
      done = true;
      clearInterval(timer);
      const acc = Math.round(right / Math.max(1, times.length) * 100);
      const avg = Math.round(times.reduce((a, b) => a + b, 0) / Math.max(1, times.length));
      const badList = per.filter(x => !x.ok);
      const box = q('[data-summary]');
      box.classList.remove('hide');
      box.innerHTML = `
        <div class="card-pad" style="border:1px solid var(--line);border-radius:12px">
          <div class="row between"><b>本轮${mock ? '模拟训练' : '练习'}小结</b><span class="tag ${acc >= 80 ? 'tag-green' : acc >= 60 ? 'tag-blue' : 'tag-red'}">正确率 ${acc}%</span></div>
          <div class="stat-grid mt8" style="grid-template-columns:repeat(3,1fr);gap:10px">
            <div class="stat" style="box-shadow:none"><div class="lbl">已判包裹</div><div class="val">${times.length}</div></div>
            <div class="stat" style="box-shadow:none"><div class="lbl">漏检项</div><div class="val" style="color:#f87171">${miss}</div></div>
            <div class="stat" style="box-shadow:none"><div class="lbl">平均耗时</div><div class="val">${avg}s</div></div>
          </div>
          <div class="small muted mt8">${mock ? '模拟训练成绩不计入正式考核，仅用于场景化专项训练与复盘。' : '练习结果不入库考核成绩，可反复训练；薄弱项将同步影响 AI 推荐。'}</div>
          <div class="row wrap mt16" style="gap:8px">
            <button class="btn btn-primary btn-sm" data-again>再来一轮</button>
            ${badList.length ? '<button class="btn btn-outline btn-sm" data-towrong>把 ' + badList.length + ' 张判错的包裹加入错题集</button>' : ''}
            <button class="btn btn-outline btn-sm" data-toscore>查看练习错题集</button>
          </div>
        </div>`;
      const again = box.querySelector('[data-again]');
      if (again) again.addEventListener('click', restart);
      const to = box.querySelector('[data-toscore]');
      if (to) to.addEventListener('click', () => {
        const App = global.App;
        if (App && App.go) App.go('wrong.html', { tab: 'prac' });
      });
      const tw = box.querySelector('[data-towrong]');
      if (tw) tw.addEventListener('click', () => {
        const n = addWrongs(badList);
        const App = global.App;
        if (App && App.toast) App.toast(n ? `已把 ${n} 张判错的包裹加入练习错题集` : '这些错题已在错题集中');
      });
      if (opt.onFinish) opt.onFinish({ total: times.length, right: right, acc: acc, miss: miss, wrong: wrong, avg: avg, per: per.slice() });
    }
    /* 判错的包裹写入练习错题集：wrong.js 的「手动加入错题本（练习侧）」分支会读 LMS.wrongList()
       注：lms.js 的 LMS 是顶层 const（不挂在 window 上），这里按标识符取，取不到再退回 window */
    function addWrongs(list) {
      const LMS = lmsOf();
      if (!LMS || !LMS.addWrong) return 0;
      let n = 0;
      list.forEach(x => {
        const tip = x.name
          ? (x.timeout ? '超时未判。' : '') + '真实判读结论：' + x.name + (x.cls ? '（' + x.cls + '）' : '') +
            (x.miss.length ? '；漏检：' + x.miss.join('、') : '') + (x.extra.length ? '；误报：' + x.extra.join('、') : '')
          : '本包裹未发现危险物品，可正常放行。';
        LMS.addWrong({
          gid: opt.pracGid || '', lesson: opt.wrongFrom || ('专项训练 · ' + scene), src: 'prac', type: 'judge',
          q: '场景判图 · ' + (x.caseId || ('第 ' + x.n + ' 张')) + ' 号包裹的违禁品类别判定',
          mine: x.mine, right: x.right, tip: tip,
          img: { caseId: x.caseId, seed: x.seed, items: x.items }
        });
        n++;
      });
      return n;
    }
    function restart() {
      idx = 0; right = 0; miss = 0; wrong = 0; times = []; per.length = 0; done = false;
      q('[data-summary]').classList.add('hide');
      next();
    }

    q('[data-submit]').addEventListener('click', () => submit(false));
    q('[data-next]').addEventListener('click', () => { if (idx < N) next(); });

    next();
    return { restart: restart, api: viewer, destroy: function () { clearInterval(timer); el.innerHTML = ''; } };
  }

  global.XTrain = { mount: mount, GROUPS: GROUPS, groupsOf: groupsOf };
})(window);
