/* 学员端通用 UI：课程卡片渲染 / 课程筛选（study.html、class.html 共用） */
(function (global) {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  /* ---------- 课程卡片 ---------- */
  function cardHTML(c) {
    const cls = LMS.courseCls(c.gid);
    const clsTag = cls.length
      ? `<span class="tag tag-blue">${esc(cls[0].name)}${cls.length > 1 ? ' 等 ' + cls.length + ' 班' : ''}</span>`
      : '<span class="tag tag-gray">自主学习</span>';
    /* 有课程封面时用封面图，否则回落到 X 光演示图 */
    const thumb = c.cover
      ? `<img src="${c.cover}" alt="" style="width:100%;height:100%;object-fit:cover">`
      : `<div data-xray="${c.gid}"></div>`;
    return `<div class="course-card" data-c="${c.gid}">
      <div class="thumb">${thumb}</div>
      <div class="body">
        <h4>${esc(c.t)} ${c.src === 'teacher' ? '<span class="tag tag-purple">教员新课</span>' : ''}${c.hot ? '<span class="tag tag-red">热</span>' : ''}</h4>
        <div class="small muted">${c.hour} 学时 · ${esc(c.teacher || '教研中心')}</div>
        <div class="small muted mt8">${clsTag}</div>
        <div class="bar mt8"><i style="width:${c.pr}%"></i></div>
        <div class="meta"><span>进度 ${c.pr}%</span><span style="color:var(--blue)">${stateText(c)}</span></div>
        <div class="row" style="gap:6px;margin-top:10px">
          <button class="btn btn-sm ${c.pr === 0 ? 'btn-primary' : 'btn-outline'}" data-cont="${c.gid}">${c.pr === 0 ? '开始学习 →' : '继续学习 →'}</button>
          <button class="btn btn-sm btn-outline" data-det="${c.gid}">课程详情</button>
        </div>
      </div>
    </div>`;
  }

  /* 渲染课程列表：box 容器 / arr 课程 / opt { cls, tip, cols, style }（style=list 用紧凑列表） */
  function render(box, arr, opt) {
    opt = opt || {};
    if (opt.style === 'list') {
      box.innerHTML = courseListHTML(arr, opt.title);
      bindCourseList(box, arr, opt.cls);
      if (opt.tip) opt.tip.textContent = `共 ${arr.length} 门课程 · ${arr.reduce((s, c) => s + (c.hour || 0), 0)} 学时`;
      return;
    }
    box.innerHTML = arr.length
      ? `<div class="grid" style="grid-template-columns:repeat(${opt.cols || 3},1fr)">${arr.map(cardHTML).join('')}</div>`
      : '<div class="small muted">没有符合条件的课程，试试调整筛选条件。</div>';
    arr.forEach(c => {
      const d = box.querySelector(`[data-xray="${c.gid}"]`);
      if (d && global.XRay) XRay.render(d, { seed: LMS.hash(c.gid), caseId: (c.items||[]).filter(function(id){return /^xrc-/.test(id);})[0] || '', items: c.items });
    });
    if (opt.tip) opt.tip.textContent = `共 ${arr.length} 门课程 · ${arr.reduce((s, c) => s + (c.hour || 0), 0)} 学时`;
    box.querySelectorAll('.course-card').forEach(el =>
      el.addEventListener('click', () => global.openCourse(el.dataset.c, opt.cls)));
    box.querySelectorAll('[data-cont]').forEach(el =>
      el.addEventListener('click', e => { e.stopPropagation(); global.openLessonAt(el.dataset.cont, opt.cls, true); }));
    box.querySelectorAll('[data-det]').forEach(el =>
      el.addEventListener('click', e => { e.stopPropagation(); global.openCourse(el.dataset.det, opt.cls); }));
  }

  /* ---------- 课程筛选条 ---------- */
  function filterHTML(withOnly, cols) {
    return `<div class="row wrap" style="gap:8px;margin-bottom:8px">
      <select class="inp" data-fs style="width:130px;color:var(--ink-900);background:var(--surface);border-color:var(--line)"><option>全部状态</option><option>未开始</option><option>进行中</option><option>已完成</option></select>
      <input class="inp" data-fk placeholder="搜索课程 / 知识点" style="flex:1;min-width:130px;color:var(--ink-900);background:var(--surface);border-color:var(--line)">
      ${withOnly ? '<label class="row center small" style="gap:6px;cursor:pointer;white-space:nowrap"><input type="checkbox" data-fonly checked>仅本班课程</label>' : ''}
    </div>
    <div class="small muted mb8" data-ctip></div>
    <div data-cgrid${cols ? ' data-cols="' + cols + '"' : ''}></div>`;
  }
  function stateText(c) { return c.pr === 100 ? '已完成' : c.pr > 0 ? '进行中' : '未开始'; }
  function filterList(arr, q) {
    const k = (q.kw || '').trim();
    return arr.filter(c =>
      (!q.state || q.state === '全部状态' || stateText(c) === q.state) &&
      (!k || c.t.indexOf(k) >= 0 || (c.items || []).join(' ').indexOf(k) >= 0 || (c.teacher || '').indexOf(k) >= 0));
  }
  /* 绑定筛选条；baseFn(onlyChecked) 返回候选课程。
     opt.pager = true 时在卡片网格下面挂一条 App.pageBar 分页条（与本系统其它列表同一套） */
  function bind(root, baseFn, opt) {
    opt = opt || {};
    const fs = root.querySelector('[data-fs]'), fk = root.querySelector('[data-fk]'),
      only = root.querySelector('[data-fonly]'), grid = root.querySelector('[data-cgrid]'),
      tip = root.querySelector('[data-ctip]');
    if (!grid) return;
    const cols = +(grid.dataset.cols || opt.cols || 3);
    const pgState = { page: 1, size: 10 };
    let pager = null;
    if (opt.pager) {
      pager = document.createElement('div');
      pager.className = 'pager';
      grid.insertAdjacentElement('afterend', pager);
    }
    const draw = () => {
      const on = only ? only.checked : false;
      const list = filterList(baseFn(on), { state: fs.value, kw: fk.value });
      const rows = pager ? App.pageSlice(list, pgState) : list;
      render(grid, rows, {
        cls: opt.cls, tip: null, cols: cols, style: opt.style,
        title: typeof opt.title === 'function' ? opt.title(on) : opt.title
      });
      /* 计数行数按筛选后的总数算，不能跟着当前页变（「共 N 门」指的是筛选结果） */
      if (tip) tip.textContent = `共 ${list.length} 门课程 · ${list.reduce((s, c) => s + (c.hour || 0), 0)} 学时`;
      if (pager) App.pageBar(pager, pgState, list.length, draw);
    };
    fs.addEventListener('change', () => { pgState.page = 1; draw(); });
    fk.addEventListener('input', () => { pgState.page = 1; draw(); });
    if (only) only.addEventListener('change', () => { pgState.page = 1; draw(); });
    draw();
  }

  /* ---------- 本班课程列表：按班级学习顺序的紧凑列表（弹窗内使用） ---------- */
  function courseRowHTML(c, i) {
    const n = LMS.lessonsOf ? LMS.lessonsOf(c).length : 0;
    return `<div class="crs-row" data-c="${c.gid}">
      <span class="no">${i + 1}</span>
      <span class="t"><b>${esc(c.t)}</b><span class="m"> · ${c.hour || 0} 学时 · ${n} 节 · 进度 ${c.pr}%</span></span>
      <button class="btn btn-sm btn-outline" data-cl="${c.gid}">${c.pr === 0 ? '开始学习' : '继续学习'}</button>
    </div>`;
  }
  function courseListHTML(arr, title) {
    if (!arr.length) return '<div class="small muted">本班暂无课程。</div>';
    return `<div class="sheet-sec">
      <h4>${esc(title || '本班课程（按班级学习顺序）')}</h4>
      <div class="crs-list">${arr.map(courseRowHTML).join('')}</div>
    </div>`;
  }
  /* 列表内「开始学习 / 继续学习」：带班级上下文直达学习页 */
  function bindCourseList(root, arr, clsGid) {
    if (!root) return;
    root.querySelectorAll('[data-cl]').forEach(b =>
      b.addEventListener('click', () => global.openLessonAt(b.dataset.cl, clsGid, true)));
  }
  /* ---------- 「继续学习」落点：有进度接上次学习内容，无进度则默认第一节 ---------- */
  function resumePoint(cls) {
    const list = cls ? LMS.clsCourses(cls) : [];
    const flat = [];
    list.forEach(c => LMS.lessonsOf(c).forEach(l => flat.push({ gid: c.gid, key: l.key })));
    if (!flat.length) return null;
    const last = LMS.lastLearn ? LMS.lastLearn() : null;
    const i = last ? flat.findIndex(x => x.gid === last.gid && x.key === last.key) : -1;
    /* 无学习进度（或上次不在本班）：第一个未完成小节，全未开始时即第一节 */
    if (i < 0) return flat.find(x => !LMS.isDone(x.gid, x.key)) || flat[0];
    /* 有学习进度：停在上次那节；该节已完成则顺延到下一节 */
    let j = i;
    while (j < flat.length - 1 && LMS.isDone(flat[j].gid, flat[j].key)) j++;
    return flat[j];
  }
  function continueLearn(clsGid) {
    const cls = LMS.findCls(clsGid);
    const t = cls ? resumePoint(cls) : null;
    if (!t) return App.toast('本班暂无课程');
    global.openLessonAt(t.gid, clsGid, true, t.key);
  }


  global.CUI = {
    esc: esc, cardHTML: cardHTML, render: render, filterHTML: filterHTML, filterList: filterList, bind: bind,
    courseListHTML: courseListHTML, bindCourseList: bindCourseList,
    resumePoint: resumePoint, continueLearn: continueLearn,
    stateText: stateText
  };
})(window);
