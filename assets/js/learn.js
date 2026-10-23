/* ============================================================
   课程学习共享组件
   供 lesson.html（独立学习页）复用：
   课件区（视频 / PDF / 图片 / 文案，取决于教员上传的格式）、
   内容要点、笔记、提问、完成本节、结课评价。
============================================================ */
(function (global) {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  /* ---------- 内容要点 ---------- */
  function points(c, l) {
    const names = (c.items || []).map(k => LMS.itemMeta(k).name);
    return [
      '判读顺序：先整体扫描再重点定位，避免遗漏深色区域下的叠加物',
      '伪彩判读：橙 = 有机物、绿 = 混合物、蓝 = 金属、深蓝 = 高密度厚重',
      '本节样本：' + (names.join(' / ') || '综合图集'),
      '易混提示：注意 ' + (names[0] || '日常用品') + ' 与同类日用品的长径比与内部结构差异',
      '处置原则：可疑则开包复检，判定违禁按规定上报并留存图像'
    ];
  }

  /* ---------- 笔记 / 提问列表（按小节） ---------- */
  function noteListHTML(c, l) {
    const notes = LMS.notes(c.gid).filter(n => n.lesson === l.t);
    return notes.length ? notes.map(n => `<div class="lms-li"><span class="no">·</span><span>${esc(n.txt)}<span class="m"> · ${esc(n.t)}</span></span></div>`).join('')
      : '<div class="small muted">本节还没有笔记。</div>';
  }
  function qaListHTML(c) {
    const qas = LMS.qas({ onlyMe: true }).filter(q => q.gid === c.gid);
    return qas.length ? qas.map(q => `<div class="lms-li"><span class="no">Q</span><span>${esc(q.q)}<span class="m"> · ${esc(q.t)}</span>${
      q.a ? `<div class="small" style="color:#4ade80">教员回复：${esc(q.a)}（${esc(q.at)}）</div>` : '<div class="small muted">等待教员答复…</div>'}</span></div>`).join('')
      : '<div class="small muted">还没有提问。</div>';
  }

  /* 控制条图标：播放 / 暂停 / 已完成 */
  const IC_PLAY = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4.6 2.7a.9.9 0 0 1 1.4-.75l7 5.3a.9.9 0 0 1 0 1.5l-7 5.3a.9.9 0 0 1-1.4-.75V2.7z" fill="currentColor"/></svg>';
  const IC_PAUSE = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><rect x="4" y="2.6" width="3.2" height="10.8" rx="1.1" fill="currentColor"/><rect x="8.8" y="2.6" width="3.2" height="10.8" rx="1.1" fill="currentColor"/></svg>';
  const IC_OK = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M2.8 8.4l3 3 7.4-7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function setPlay(btn, kind) {
    if (!btn) return;
    if (kind === 'pause') { btn.innerHTML = IC_PAUSE; btn.title = '暂停'; }
    else if (kind === 'ok') { btn.innerHTML = IC_OK; btn.title = '本节已完成'; }
    else { btn.innerHTML = IC_PLAY; btn.title = kind === 'read' ? '开始阅读' : '播放'; }
  }

  /* ---------- 课件区：按教员上传的格式呈现（控制条只留 播放 / 时间 / 倍速） ---------- */
  function mediaHTML(c, l, watched) {
    const m = LMS.mediaOf ? LMS.mediaOf(l) : { type: 'video' };
    const has = LMS.hasMedia ? LMS.hasMedia(l) : false;
    const src = m.data || m.url || '';
    const isVideo = !has || m.type === 'video';   // 未上传时为演示课件（按视频播放计进度）
    const isDoc = has && (m.type === 'pdf' || m.type === 'image' || m.type === 'text');

    const isVideoFile = has && m.type === 'video';
    let stage = '';
    if (isVideoFile) {
      stage = `<div class="lms-screen"><video data-video playsinline preload="metadata" src="${esc(src)}"></video></div>`;
    } else if (has && m.type === 'pdf') {
      stage = `<div class="lms-screen"><iframe data-pdf src="${esc(src)}" title="${esc(m.name || l.t)}"></iframe></div>`;
    } else if (has && m.type === 'image') {
      stage = `<div class="lms-imgbox"><img data-img src="${esc(src)}" alt="${esc(m.name || l.t)}"></div>`;
    } else if (has && m.type === 'text') {
      stage = `<div class="lms-doc" data-doc>${String(m.content || '').split(/\n+/).map(p => `<p>${esc(p)}</p>`).join('')}</div>`;
    } else {
      stage = `<div class="lms-screen" data-lx></div>`;
    }

    /* 倍速菜单：点按钮向上展开竖排选项，当前档位高亮并打勾 */
    const speed = `<div class="lms-speed" data-speed>
          <button type="button" class="lms-speed-btn" data-spbtn title="播放速度">1.0×</button>
          <div class="lms-speed-pop hide" data-spop>
            <div class="lms-speed-title">播放速度</div>
            ${[0.75, 1, 1.25, 1.5, 2].map(r => `<button type="button" data-rate="${r}" class="${r === 1 ? 'on' : ''}">${r === 1 ? '1.0' : r}×<span class="chk">✓</span></button>`).join('')}
          </div>
        </div>`;

    return `
    <div class="lms-player">
      ${stage}
      <div class="lms-ctrl">
        <div class="lms-ctrl-l">
          <button type="button" class="btn btn-sm btn-primary lms-play" data-play title="${isDoc ? '开始阅读' : '播放'}">${IC_PLAY}</button>
          <span class="small muted" data-lt>00:00 / ${esc(l.dur)}</span>
        </div>
        ${isVideo ? speed : ''}
      </div>
      <div class="lms-bar" data-seek><i data-lb style="width:${watched}%"></i></div>
    </div>`;
  }

  /* ---------- 页签区：要点 / 笔记 / 提问 ---------- */
  function panelHTML(c, l) {
    const notes = LMS.notes(c.gid).filter(n => n.lesson === l.t);
    const qas = LMS.qas({ onlyMe: true }).filter(q => q.gid === c.gid);
    return `
    <div class="sheet-sec">
      <div class="lms-tabs">
        <button class="on" data-ltab="pt">内容要点</button>
        <button data-ltab="note">笔记（${notes.length}）</button>
        <button data-ltab="qa">提问（${qas.length}）</button>
      </div>
      <div class="lms-pane" data-lpane="pt">
        <div>${points(c, l).map((p, k) => `<div class="lms-li"><span class="no">${k + 1}</span><span>${esc(p)}</span></div>`).join('')}</div>
      </div>
      <div class="lms-pane hide" data-lpane="note">
        <textarea class="inp" data-note-in rows="3" placeholder="记录本节要点 / 疑问…"></textarea>
        <button class="btn btn-sm btn-primary mt8" data-note-add>保存笔记</button>
        <div class="mt8" data-note-list>${noteListHTML(c, l)}</div>
      </div>
      <div class="lms-pane hide" data-lpane="qa">
        <textarea class="inp" data-qa-in rows="2" placeholder="向任课教员提问（24 小时内答复）"></textarea>
        <button class="btn btn-sm btn-primary mt8" data-qa-add>提交提问</button>
        <div class="mt8" data-qa-list>${qaListHTML(c)}</div>
      </div>
    </div>`;
  }

  /* 兼容旧调用：课件区 + 页签区 */
  function lessonHTML(c, l, watched, score, done) {
    return `<div class="sheet-sec"><h4>课件学习 · ${esc(l.kind)}（${esc(l.dur)}）</h4>${mediaHTML(c, l, watched)}</div>` + panelHTML(c, l, score);
  }

  /* ---------- 交互绑定：root 可为任意容器（学习页 / 弹窗） ---------- */
  function bind(root, c, l, i) {
    const q = s => root.querySelector(s);
    if (window.XRay) {
      /* 课件图像使用公共查看组件（真实素材优先：伪彩 / 黑白 / 高亮增强 / 有机物剔除） */
      const lx = q('[data-lx]');
      const caseOf = ids => (ids || []).filter(id => /^xrc-/.test(id))[0] || '';
      if (lx) {
        if (XRay.viewer) XRay.viewer(lx, { seed: LMS.hash(c.gid + l.key), caseId: caseOf(c.items), items: c.items, dual: true });
        else XRay.render(lx, { seed: LMS.hash(c.gid + l.key), caseId: caseOf(c.items), items: c.items, view: i % 2 ? 'side' : 'main' });
      }
    }

    const has = LMS.hasMedia ? LMS.hasMedia(l) : false;
    const bar = q('[data-lb]'), tm = q('[data-lt]'), playBtn = q('[data-play]');
    const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    let p = LMS.watchOf(c.gid, l.key);
    function paint() {
      const pv = Math.round(p);
      if (bar) bar.style.width = pv + '%';
      if (tm) tm.textContent = fmt(Math.round(l.sec * pv / 100)) + ' / ' + l.dur;
    }
    paint();

    /* 播放倍速：默认收起在右下角，点击后再展开选项 */
    const spBtn = q('[data-spbtn]'), spPop = q('[data-spop]');
    let rate = 1;
    function setRate(r) {
      rate = r;
      if (spBtn) spBtn.textContent = (r === 1 ? '1.0' : r) + '×';
      if (spPop) {
        spPop.querySelectorAll('[data-rate]').forEach(x => x.classList.toggle('on', +x.dataset.rate === r));
        spPop.classList.add('hide');
      }
      const vd = q('[data-video]');
      if (vd) vd.playbackRate = r;
    }
    if (spBtn && spPop) {
      spBtn.addEventListener('click', e => { e.stopPropagation(); spPop.classList.toggle('hide'); });
      spPop.addEventListener('click', e => e.stopPropagation());
      document.addEventListener('click', () => spPop.classList.add('hide'));
    }
    root.querySelectorAll('[data-rate]').forEach(b => b.addEventListener('click', () => setRate(+b.dataset.rate)));

    const v = q('[data-video]');
    const docEl = q('[data-doc]');
    const pdfEl = q('[data-pdf]');
    const imgEl = q('[data-img]');

    /* ① 真实视频：timeupdate 驱动，禁止向前拖拽 */
    if (v) {
      let maxT = 0;
      const dur = () => (v.duration && isFinite(v.duration) ? v.duration : l.sec || 600);
      v.addEventListener('loadedmetadata', () => { maxT = Math.min(p / 100 * dur(), dur()); });
      v.addEventListener('timeupdate', () => {
        const cur = v.currentTime;
        if (cur > maxT) maxT = cur;
        p = Math.min(100, Math.max(p, cur / dur() * 100));
        LMS.setWatch(c.gid, l.key, p);
        paint();
        if (p >= 100 && !v._done) { v._done = true; App.toast('本节课件观看完成'); }
      });
      v.addEventListener('seeking', () => {
        if (v.currentTime > maxT + 1) { v.currentTime = maxT; App.toast('课件不允许拖拽跳过，请按顺序观看'); }
      });
      playBtn && playBtn.addEventListener('click', () => {
        if (v.paused) { v.playbackRate = rate; v.play(); setPlay(playBtn, 'pause'); }
        else { v.pause(); setPlay(playBtn, 'play'); }
      });
      q('[data-seek]') && q('[data-seek]').addEventListener('click', () => App.toast('视频课件不允许拖拽跳过，请按顺序观看'));
    }
    /* ② 文档 / 图片 / 文案：按阅读时长计入进度（演示按 60 秒折算本节阅读量） */
    else if (has && (pdfEl || imgEl || docEl)) {
      const need = Math.max(30, Math.min(l.sec || 60, 60));
      let read = p / 100 * need, tid = null, running = false;
      const tick = () => {
        read = Math.min(need, read + 1);
        p = Math.min(100, read / need * 100);
        LMS.setWatch(c.gid, l.key, p);
        paint();
        if (read >= need) { clearInterval(tid); running = false; setPlay(playBtn, 'ok'); App.toast('本节课件阅读完成'); autoFinish(c, l); }
      };
      const start = () => { if (running) return; running = true; tid = setInterval(tick, 1000); setPlay(playBtn, 'pause'); };
      const stop = () => { clearInterval(tid); running = false; setPlay(playBtn, 'read'); };
      playBtn && playBtn.addEventListener('click', () => (running ? stop() : start()));
      document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
      if (p < 100) start();
      q('[data-seek]') && q('[data-seek]').addEventListener('click', () => App.toast('课件进度按阅读时长累计，不支持拖拽跳播'));
    }
    /* ③ 演示课件（教员未上传）：X 光动画 + 模拟播放 */
    else {
      let playing = false, tid = null;
      playBtn && playBtn.addEventListener('click', () => {
        if (playing) { clearInterval(tid); playing = false; setPlay(playBtn, 'play'); return; }
        playing = true; setPlay(playBtn, 'pause');
        tid = setInterval(() => {
          p = Math.min(100, p + rate * 0.9);
          LMS.setWatch(c.gid, l.key, p);
          paint();
          if (p >= 100) { clearInterval(tid); playing = false; setPlay(playBtn, 'ok'); App.toast('本节课件观看完成'); autoFinish(c, l); }
        }, 90);
      });
      q('[data-seek]') && q('[data-seek]').addEventListener('click', e => {
        const rect = e.currentTarget.getBoundingClientRect();
        const target = Math.round((e.clientX - rect.left) / rect.width * 100);
        if (target > p + 2) { App.toast('课件不允许拖拽跳过，请按顺序观看'); return; }
        p = Math.max(0, target); LMS.setWatch(c.gid, l.key, p); paint();
      });
    }

    /* 页签 */
    root.querySelectorAll('[data-ltab]').forEach(b => b.addEventListener('click', () => {
      root.querySelectorAll('[data-ltab]').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      root.querySelectorAll('[data-lpane]').forEach(x => x.classList.toggle('hide', x.dataset.lpane !== b.dataset.ltab));
    }));
    /* 笔记 */
    const noteAdd = q('[data-note-add]');
    if (noteAdd) noteAdd.addEventListener('click', () => {
      const v = q('[data-note-in]').value.trim();
      if (!v) return App.toast('请输入笔记内容');
      LMS.addNote(c.gid, l.t, v);
      q('[data-note-in]').value = '';
      q('[data-note-list]').innerHTML = noteListHTML(c, l);
      App.toast('笔记已保存');
    });
    /* 提问 */
    const qaAdd = q('[data-qa-add]');
    if (qaAdd) qaAdd.addEventListener('click', () => {
      const v = q('[data-qa-in]').value.trim();
      if (!v) return App.toast('请输入提问内容');
      LMS.addQa({ gid: c.gid, lesson: l.t, q: v });
      q('[data-qa-in]').value = '';
      q('[data-qa-list]').innerHTML = qaListHTML(c);
      App.toast('已提交提问，教员将在 24 小时内答复');
    });
  }

  /* ---------- 完成本节：学习进度 ≥ 90% 自动完成，无需按钮 ---------- */
  function autoFinish(c, l) {
    if (LMS.isDone(c.gid, l.key)) return null;
    if (LMS.watchOf(c.gid, l.key) < 90) return null;
    return finish(c, l);
  }

  /* ---------- 完成本节（条件校验 + 进度推进 + 结课） ---------- */
  function finish(c, l) {
    const gid = c.gid, key = l.key;
    const watched = LMS.watchOf(gid, key);
    if (watched < 90) return { ok: false, msg: '本节学习进度 ' + watched + '%，需 ≥ 90% 才能完成本节' };
    LMS.markDone(gid, key);
    LMS.pushLog(gid, l.t);
    const pr = LMS.syncProgress(gid);
    const rec = pr >= 100 ? LMS.finish(gid) : null;
    return { ok: true, pr, rec, msg: rec ? '《' + c.t + '》已结课，计入 ' + c.hour + ' 学时'
      : '已完成「' + l.t + '」，《' + c.t + '》进度 ' + pr + '%' };
  }

  /* ---------- 结课评价 ---------- */
  function review(gid) {
    const c = LMS.find(gid);
    if (!c) return;
    const old = LMS.reviews(gid)[0];
    App.sheet({
      title: '课程评价 · ' + c.t, tag: '课程评价', width: 520,
      sections: [
        { t: 'progress', title: '我的学习情况', items: [
          { label: '学习进度', value: c.pr, text: c.pr + '%' }] },
        { t: 'form', title: '填写评价', submit: '提交评价', fields: [
          { k: 'score', label: '课程评分', type: 'select', options: ['5 分 · 非常实用', '4 分 · 较好', '3 分 · 一般', '2 分 · 有待改进', '1 分 · 不适用'], value: old ? old.score + ' 分 · 非常实用' : '5 分 · 非常实用' },
          { k: 'txt', label: '评价意见', type: 'textarea', value: old ? old.txt : '', ph: '内容难度、讲解清晰度、对岗位的帮助…' }
        ], onSubmit: (v, a) => {
          LMS.addReview(gid, (v.score || '5').charAt(0), v.txt || '');
          App.toast('评价已提交，感谢反馈');
          a.close();
        } }
      ],
      actions: [{ text: '关闭', cls: 'btn-primary', on: a => a.close() }]
    });
  }

  global.Learn = {
    esc, points, lessonHTML, mediaHTML, panelHTML, noteListHTML, qaListHTML, bind,
    autoFinish, finish, review
  };
})(window);
