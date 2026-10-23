/* 培训班公共交互：班级详情与练习配置
   ——「培训班管理」列表页 class-manage.html 与「培训班详情」页 class-detail.html 共用 */
const CAN_TEACH = ['teacher', 'admin'].indexOf(App.getRole()) >= 0;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function clsName(gid) { const c = LMS.findCls(gid); return c ? c.name : (gid || '—'); }
function courseName(gid) { const c = gid ? LMS.find(gid) : null; return c ? c.t : '—'; }
function delPrac(clsGid, gid) {
  const p = LMS.findPrac(gid);
  if (!p) return;
  App.confirmBox({
    title: '移除练习', text: `确认从本班移除《${p.title}》？学员端将不再展示该练习。`, ok: '移除', danger: true,
    onOk: close => { LMS.removePrac(gid); App.toast('已移除练习：' + p.title); close(); syncClass(); }
  });
}
function pracMetaOf(p) {
  const r = LMS.pracRule(p);
  const types = (r.types || []).map(t => LMS.QTYPE[t] || t).join('、') || (r.fixed ? '按教员组好的卷面' : '未设定题型');
  return `${r.total} 题 · ${types} · 难度 ${(r.levels || [1, 2, 3]).join('/')}${r.fixed ? ' · 固定卷面' : ''}${r.ai ? ' · AI 自适应' : ''}${r.img ? ' · X 光图优先' : ''}${r.limitSec ? ' · 限时 ' + r.limitSec + 's' : ' · 不限时'} · 截止 ${p.deadline || '—'}`;
}
function pracSecs(gid) {
  /* 场景判图训练已独立到「专项训练」，本班练习只留练习试卷 */
  const list = LMS.clsPractices(gid).filter(p => LMS.pracRule(p).mode !== 'scene');
  return list.length ? list.map((p, i) => ({
    no: i + 1, title: p.title, meta: pracMetaOf(p),
    state: 'done', st: CAN_TEACH ? '移除' : null, on: () => delPrac(gid, p.gid)
  })) : [{ no: 1, title: CAN_TEACH ? '本班暂无练习，请在上方「已创建的练习」列表中勾选加入' : '本班暂无练习', state: 'todo' }];
}
/* 候选练习：系统内已创建的练习（练习试卷）。场景判图训练已在「专项训练」独立管理，不在此选择 */
function pracCandidates(clsGid) {
  const seen = {}, out = [];
  LMS.practices().forEach(p => {
    if (p.cls === clsGid) return;
    if (LMS.pracRule(p).mode === 'scene') return;
    const k = p.title + '|' + (p.type || '');
    if (seen[k]) return;
    seen[k] = 1; out.push(p);
  });
  return out;
}
/* 练习配置：从已创建的练习中筛选、勾选后加入本班 */
function openPracCfg(gid) {
  const c = LMS.findCls(gid);
  if (!c) return;
  const all = pracCandidates(gid);
  const sel = new Set();
  const q = { kw: '', type: '' };
  const types = [];
  all.forEach(p => { if (p.type && types.indexOf(p.type) < 0) types.push(p.type); });
  const canDo = (typeof CAN_TEACH !== 'undefined' && CAN_TEACH) || ['teacher', 'admin'].indexOf(App.getRole()) >= 0;
  const box = App.sheet({
    title: '练习配置 · ' + c.name, tag: '配置', width: 680,
    sections: [
      { t: 'html', html: `
        <div class="row center wrap" style="gap:8px;margin-bottom:8px">
          <input class="inp" data-pkw placeholder="搜索练习名称 / 来源培训班 / 创建人" style="flex:1;min-width:180px">
          <select class="inp" data-ptype style="width:130px"><option value="">全部类型</option>${types.map(t => `<option>${esc(t)}</option>`).join('')}</select>
        </div>
        <div class="row center wrap" style="gap:8px;margin-bottom:6px">
          ${canDo ? '<button class="btn btn-sm btn-outline" data-pall>全选筛选结果</button><button class="btn btn-sm btn-outline" data-pnone>清空选择</button>' : ''}
          <span class="small muted" data-psum></span>
        </div>
        <div class="ttl">已创建的练习 <span class="muted small">勾选后加入本班 · 沿用原题型 / 题量 / 知识点规则</span></div>
        <div class="pick-list" data-plist></div>` },
      { t: 'list', title: '本班练习', items: pracSecs(gid) }
    ],
    actions: canDo ? [
      { text: '取消', cls: 'btn-outline', on: a => a.close() },
      { text: '加入本班练习', cls: 'btn-primary', on: a => {
        if (!sel.size) return App.toast('请先勾选要加入的练习');
        let n = 0;
        sel.forEach(id => {
          const p = LMS.findPrac(id);
          if (!p) return;
          /* 按模板复制一份到本班：题量 / 题型 / 知识点等规则保持不变 */
          LMS.addPrac({ cls: gid, title: p.title, rule: p.rule, desc: p.desc, deadline: '' });
          n++;
        });
        App.toast('已加入本班练习 ' + n + ' 套');
        a.close(); syncClass();
      } }
    ] : [{ text: '关闭', cls: 'btn-primary', on: a => a.close() }]
  });
  const el = box.el;
  const has = {};
  LMS.clsPractices(gid).forEach(p => { has[p.title] = 1; });
  const filt = () => all.filter(p => {
    const kw = q.kw.toLowerCase();
    return (!kw || (p.title + ' ' + clsName(p.cls) + ' ' + (p.by || '')).toLowerCase().indexOf(kw) >= 0)
      && (!q.type || p.type === q.type);
  });
  const upd = () => {
    el.querySelector('[data-psum]').textContent = `已选 ${sel.size} 套 · 当前列出 ${filt().length} 套（共 ${all.length} 套已创建练习）`;
  };
  const paint = () => {
    const rs = filt();
    el.querySelector('[data-plist]').innerHTML = rs.length ? rs.map(p => `
      <label>
        ${canDo ? `<input type="checkbox" data-pc value="${p.gid}" ${sel.has(p.gid) ? 'checked' : ''}>` : ''}
        <span style="flex:1;min-width:0">${esc(p.title)}
          <span class="small muted">　${esc(pracMetaOf(p))}</span><br>
          <span class="small muted">来源：${esc(clsName(p.cls) || '未归属班级')} · 创建人 ${esc(p.by || '—')}</span></span>
        <span class="tag tag-blue">${esc(p.type || '练习')}</span>${has[p.title] ? '<span class="tag tag-gray">本班已有</span>' : ''}</label>`).join('')
      : '<div class="small muted" style="padding:10px">没有匹配的已创建练习，可到「专项训练 / 组卷」创建后再来加入。</div>';
    el.querySelectorAll('[data-pc]').forEach(x => x.addEventListener('change', () => {
      if (x.checked) sel.add(x.value); else sel.delete(x.value);
      upd();
    }));
    upd();
  };
  el.querySelector('[data-pkw]').addEventListener('input', e => { q.kw = e.target.value.trim(); paint(); });
  el.querySelector('[data-ptype]').addEventListener('change', e => { q.type = e.target.value; paint(); });
  const allBtn = el.querySelector('[data-pall]'), noneBtn = el.querySelector('[data-pnone]');
  if (allBtn) allBtn.addEventListener('click', () => { filt().forEach(p => sel.add(p.gid)); paint(); });
  if (noneBtn) noneBtn.addEventListener('click', () => { sel.clear(); paint(); });
  paint();
}
function exportRoster(gid) {
  const c = LMS.findCls(gid);
  App.download(`花名册-${c.name}.csv`, [['姓名', '性别', '身份证号', '手机', '部门', '单位']]
    .concat((c.students || []).map(s => [s.name, s.sex || '', s.idcard || '', s.tel || '', s.post || '', (DB.org && DB.org.name) || ''])));
}
/* 调整班级选用的课程清单：从已创建的课程中筛选、勾选 */
function editClsCourses(gid) {
  const c = LMS.findCls(gid);
  if (!c) return;
  const all = LMS.courses().filter(x => x.status !== '已下线');
  const sel = new Set(c.courseIds || []);
  const q = { kw: '', status: '', kn: '' };
  const stats = [];
  all.forEach(x => { if (x.status && stats.indexOf(x.status) < 0) stats.push(x.status); });
  /* 知识点分类筛选项：三级目录的前两级，按 id 前缀匹配（选二级即命中其下所有三级） */
  const knOpts = LMS.knowledge().map(a => `<optgroup label="${esc(a.t)}">${
    a.ch.map(b => `<option value="${b.id}">${esc(b.t)}</option>`).join('')}</optgroup>`).join('');
  const box = App.sheet({
    title: c.name, width: 880,
    sections: [{ t: 'html', html: `
      <div class="row center wrap" style="gap:8px;margin-bottom:8px">
        <input class="inp" data-ckw placeholder="搜索课程名称 / 编号" style="flex:1;min-width:160px">
        <select class="inp" data-cstat style="width:110px"><option value="">全部状态</option>${stats.map(t => `<option>${esc(t)}</option>`).join('')}</select>
        <select class="inp" data-ckn style="width:170px"><option value="">全部知识点分类</option>${knOpts}</select>
      </div>
      <div class="row center wrap" style="gap:8px;margin-bottom:8px">
        <button class="btn btn-sm btn-outline" data-call>全选筛选结果</button>
        <button class="btn btn-sm btn-outline" data-cnone>清空选择</button>
      </div>
      <table class="tb"><thead><tr>
        <th style="width:36px"></th><th>课程名称</th><th style="width:88px">创建人</th>
        <th style="width:92px">审核状态</th><th style="width:92px">发布状态</th><th style="width:100px">创建时间</th>
      </tr></thead><tbody data-clist></tbody></table>` }],
    actions: [
      { text: '取消', cls: 'btn-outline', on: a => a.close() },
      { text: '保存课程清单', cls: 'btn-primary', on: a => {
        const ids = Array.from(sel);
        if (!ids.length) return App.toast('请至少选用一门课程');
        LMS.patchCls(gid, { courseIds: ids });
        App.toast('已更新班级课程清单：' + ids.length + ' 门');
        a.close(); syncClass();
      } }
    ]
  });
  const el = box.el;
  const filt = () => all.filter(x => {
    const kw = q.kw.toLowerCase();
    return (!kw || (x.t + ' ' + x.gid + ' ' + (x.teacher || '')).toLowerCase().indexOf(kw) >= 0)
      && (!q.status || x.status === q.status)
      && (!q.kn || String(x.kn || '').indexOf(q.kn) === 0);
  });
  const paint = () => {
    const rs = filt();
    const tb = el.querySelector('[data-clist]');
    tb.innerHTML = rs.length ? rs.map(x => {
      const a = LMS.auditStatus(x), p = LMS.pubStatus(x);
      return `<tr>
        <td><input type="checkbox" data-cc value="${x.gid}" ${sel.has(x.gid) ? 'checked' : ''}></td>
        <td class="strong">${esc(x.t)}</td>
        <td>${esc(x.teacher || '—')}</td>
        <td><span class="tag ${a.cls}">${a.t}</span></td>
        <td><span class="tag ${p.cls}">${p.t}</span></td>
        <td>${esc(x.created || '—')}</td></tr>`;
    }).join('') : '<tr><td colspan="6" class="small muted">没有匹配的课程，请调整筛选条件。</td></tr>';
    tb.querySelectorAll('[data-cc]').forEach(x => x.addEventListener('change', () => {
      if (x.checked) sel.add(x.value); else sel.delete(x.value);
    }));
  };
  el.querySelector('[data-ckw]').addEventListener('input', e => { q.kw = e.target.value.trim(); paint(); });
  el.querySelector('[data-cstat]').addEventListener('change', e => { q.status = e.target.value; paint(); });
  el.querySelector('[data-ckn]').addEventListener('change', e => { q.kn = e.target.value; paint(); });
  el.querySelector('[data-call]').addEventListener('click', () => { filt().forEach(x => sel.add(x.gid)); paint(); });
  el.querySelector('[data-cnone]').addEventListener('click', () => { sel.clear(); paint(); });
  paint();
}

function classNotice(gid) {
  const c = LMS.findCls(gid);
  App.sheet({
    title: '发布班级公告 · ' + c.name, tag: '通知', width: 520,
    sections: [{ t: 'form', title: '公告内容', submit: '发布公告', fields: [
      { k: 'title', label: '公告标题', ph: '如：本周五判图测评安排' },
      { k: 'body', label: '公告正文', type: 'textarea', ph: '时间、地点、要求…' }
    ], onSubmit: (v, a) => {
      if (!v.title) return App.toast('请填写公告标题');
      LMS.addNotice({ cls: gid, title: v.title, body: v.body });
      LMS.addToday(v.title, '班级公告', { from: c.name });
      App.toast('公告已发布并推送至学员端');
      a.close(); syncClass();
    } }],
    actions: [{ text: '关闭', cls: 'btn-primary', on: a => a.close() }]
  });
}
function finishClass(gid, api) {
  const c = LMS.findCls(gid);
  App.confirmBox({
    title: '结业审批', text: `确认《${c.name}》达到结业条件并提交结业审批？结业后班级进度归档，学员学时计入年度学时。`,
    ok: '提交审批',
    onOk: close => {
      LMS.patchCls(gid, { status: '已结业', end: LMS.today() });
      App.toast('已提交结业审批：' + c.name);
      close(); if (api) api.close(); syncClass();
    }
  });
}

/* 本班答疑：本班选用课程下的学员提问与答复 */
function renderQaPanel(gid) {
  const box = document.getElementById('dQas');
  if (!box) return;
  const c = LMS.findCls(gid);
  const gids = c ? LMS.clsCourses(c).map(x => x.gid) : [];
  const qs = LMS.qas().filter(q => gids.indexOf(q.gid) >= 0);
  box.innerHTML = qs.length ? qs.map(q => `
    <div class="row between" style="padding:12px 0;border-bottom:1px dashed var(--line)">
      <div style="min-width:0">
        <div class="strong">${esc(q.q)}
          <span class="tag ${q.a ? 'tag-green' : 'tag-amber'}">${q.a ? '已答复' : '待答复'}</span></div>
        <div class="small muted">${esc(courseName(q.gid))}${q.lesson ? ' · ' + esc(q.lesson) : ''} · 提问人 ${esc(q.by)} · ${esc(q.t)}</div>
        ${q.a ? `<div class="small mt8" style="color:#4ade80">教员回复：${esc(q.a)}（${esc(q.at)}）</div>` : ''}
</div>
      ${CAN_TEACH ? `<button class="btn btn-sm ${q.a ? 'btn-outline' : 'btn-primary'}" data-qa-ans="${q.id}">${q.a ? '修改答复' : '答复'}</button>` : ''}
</div>`).join('') : '<div class="small muted">本班暂无学员提问。</div>';
  box.querySelectorAll('[data-qa-ans]').forEach(b => b.addEventListener('click', () => openAnswer(b.dataset.qaAns)));
}

/* 答复学员提问（弹窗，答复后随 renderDetail 重绘） */
function openAnswer(id) {
  const q = LMS.qas().find(x => x.id === id);
  if (!q) return;
  App.sheet({
    title: '答复学员提问', tag: q.a ? '已答复' : '待答复', tagCls: q.a ? 'tag-green' : 'tag-amber', width: 540,
    sections: [
      { t: 'kv', title: '提问内容', items: [['课程', courseName(q.gid)], ['小节', q.lesson || '—'], ['提问人', q.by], ['提问时间', q.t], ['问题', q.q]] },
      { t: 'form', title: '教员答复', submit: '提交答复', fields: [
        { k: 'a', label: '答复内容', type: 'textarea', value: q.a || '', ph: '结合判图要点给出明确结论与建议…' }
      ], onSubmit: (v, a) => {
        if (!v.a || !v.a.trim()) return App.toast('请填写答复内容');
        LMS.answerQa(id, v.a.trim());
        App.toast('答复已提交，学员端同步可见');
        a.close(); syncClass();
      } }
    ],
    actions: [{ text: '关闭', cls: 'btn-primary', on: a => a.close() }]
  });
}

/* 培训班名称 → 详情页 */
function goClass(gid) { location.href = 'class-detail.html?gid=' + encodeURIComponent(gid); }
/* 数据变化后同步两个班的视图：列表页与详情页各刷各的 */
function syncClass() {
  if (typeof renderTasks === 'function') renderTasks();
  if (typeof renderClasses === 'function') renderClasses();
  if (typeof renderDetail === 'function') renderDetail();
}
/* 课程大纲快速查看（详情页 / 班级弹窗内直接看，不跳课程页） */
function showSyllabus(gid) {
  const c = LMS.find(gid);
  if (!c) return;
  const ls = LMS.lessonsOf(c);
  App.sheet({
    title: '教学大纲 · ' + c.t, tag: c.status, tagCls: c.status === '已发布' ? 'tag-green' : 'tag-gray', width: 600,
    sections: [
      { t: 'kv', title: '课程信息', items: [
        ['创建人', c.teacher || '—'],
        ['教学目标', c.goal || '—'], ['课件总时长', Math.round(LMS.totalSec(c) / 60) + ' min']] },
      { t: 'list', title: '章节 / 小节', items: ls.length ? ls.map((l, i) => ({
        no: i + 1, title: l.mod + ' · ' + l.t, meta: l.dur + ' · ' + l.kind, state: 'done'
      })) : [{ no: 1, title: '暂无小节', state: 'todo' }] }
    ],
    actions: [{ text: '关闭', cls: 'btn-primary', on: a => a.close() }]
  });
}
