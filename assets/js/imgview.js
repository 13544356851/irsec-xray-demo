/* 图像查看（图库 / 图像包 / 图像试卷共用）
 *   四视角：正视角 / 顶视角 / 斜视角 / 实物照片
 *   四处理预设：伪彩 / 黑白（BW）/ 高亮增强 / 有机物剔除
 *   缩放（按钮）+ 上一张 / 下一张 + 目录（包内 / 卷内图像缩略图，点击切换）
 * 说明：视角与处理预设只作用于显示层，不改变判读结论（答案仍取自图库条目）。
 */
(function (global) {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  /* 缩略图（列表 / 卡片用） */
  function thumb(it) { return LMS.imgHtml(it, 'front', 'color'); }

  /**
   * 打开看图弹窗
   * @param {Object} it    图库条目
   * @param {Array}  list  可选：图像包 / 图像试卷里的图像条目数组（支持上一张·下一张·目录）
   * @param {number} idx   可选：当前在 list 中的序号
   * @param {Object} head  可选：{ title, sub, tag }
   */
  function sheet(it, list, idx, head) {
    if (!it) { App.toast('图像不存在'); return; }
    const arr = (list && list.length) ? list : [it];
    let ci = Math.max(0, Math.min(idx || 0, arr.length - 1));
    let cur = arr[ci];
    const h = head || {};
    const api = App.sheet({
      title: h.title || ('图像预览 · ' + cur.id),
      tag: h.tag || cur.name, width: 720,
      sections: [{ t: 'html', html: `
        <div class="pv-stage" id="pvStage"></div>
        <div class="row wrap mt8 pv-tools" style="gap:10px">
          <span class="small muted" id="pvViewLb">视角</span><div class="pv-btns" id="pvViews"></div>
          <span class="small muted">处理</span><div class="pv-btns" id="pvModes"></div>
          <div class="pv-btns">
            <button id="pvIn">放大</button><button id="pvOut">缩小</button><button id="pvFit">复位</button>
            ${arr.length > 1 ? '<button id="pvCat">目录</button>' : ''}
</div>
</div>
        ${arr.length > 1 ? `<div class="row wrap center mt8" style="gap:8px">
          <button class="btn btn-sm btn-outline" id="pvPrev">上一张</button>
          <span class="small muted" id="pvNo"></span>
          <button class="btn btn-sm btn-outline" id="pvNext">下一张</button>
          <span class="small muted" id="pvName"></span>
</div>` : ''}
        <div id="pvCats" class="pv-cats hide"></div>
        <div class="mt8 small muted" id="pvMeta"></div>` }],
      actions: [{ text: '关闭', cls: 'btn-primary', on: a => a.close() }]
    });
    const stage = api.el.querySelector('#pvStage');
    const vbox = api.el.querySelector('#pvViews'), mbox = api.el.querySelector('#pvModes');
    const cats = api.el.querySelector('#pvCats');
    let view = 'front', mode = 'color', zoom = 1;

    const vName = k => (LMS.IMG_VIEWS.find(v => v.k === k) || {}).n || '';
    const mName = k => (LMS.IMG_MODES.find(m => m.k === k) || {}).n || '';

    const drawCats = () => {
      cats.innerHTML = arr.map((x, i) => `
        <div class="pv-cat ${i === ci ? 'on' : ''}" data-ci="${i}">
          <div class="th">${LMS.imgHtml(x, 'front', 'color')}</div>
          <div class="small">${esc(x.name || x.id)}</div>
          <div class="small muted">${esc(x.id)}</div>
</div>`).join('');
      cats.querySelectorAll('[data-ci]').forEach(b => b.addEventListener('click', () => go(+b.dataset.ci)));
    };
    const FILE_KEY = { 'organic-off': 'organicoff' };
    const draw = () => {
      /* 包裹图像是真实照片：四处理版本直接取 files，视角只有一张 */
      if (cur.files) {
        const f = cur.files[FILE_KEY[mode] || mode] || cur.files.color || '';
        stage.innerHTML = '<img class="pv-photo" src="' + f + '" alt="' + esc(cur.name || '') + '" draggable="false">';
      } else {
        stage.innerHTML = LMS.imgHtml(cur, view, mode);
      }
      const shot = stage.querySelector('.xray-shot') || stage.firstElementChild;
      if (shot) shot.style.transform = 'scale(' + zoom + ')';
      const lb = api.el.querySelector('#pvViewLb');
      if (lb) lb.style.display = cur.files ? 'none' : '';
      vbox.style.display = cur.files ? 'none' : '';
      api.el.querySelector('#pvMeta').innerHTML =
        '图像编号 <b>' + esc(cur.id) + '</b> · 名称 ' + esc(cur.name || '') +
        ' · 所属 ' + esc(cur.cat || '') + ' · 采集设备 ' + esc(cur.dev || '') +
        ' · 类型 ' + esc(cur.type || '') +
        '<div class="mt4">当前：' + esc(cur.files ? '包裹照片' : vName(view)) + ' · ' + esc(mName(mode)) + ' · 缩放 ' + Math.round(zoom * 100) + '%</div>';
      const no = api.el.querySelector('#pvNo'), nm = api.el.querySelector('#pvName');
      if (no) no.textContent = (ci + 1) + ' / ' + arr.length;
      if (nm) nm.textContent = cur.name || '';
      if (!cats.classList.contains('hide')) drawCats();
    };
    const go = n => { ci = (n + arr.length) % arr.length; cur = arr[ci]; draw(); };

    vbox.innerHTML = LMS.IMG_VIEWS.map(v => `<button data-v="${v.k}" class="${v.k === view ? 'on' : ''}">${v.n}</button>`).join('');
    mbox.innerHTML = LMS.IMG_MODES.map(m => `<button data-m="${m.k}" class="${m.k === mode ? 'on' : ''}">${m.n}</button>`).join('');
    vbox.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => {
      view = b.dataset.v;
      vbox.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === view));
      draw();
    }));
    mbox.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.m;
      mbox.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.m === mode));
      draw();
    }));
    api.el.querySelector('#pvIn').addEventListener('click', () => { zoom = Math.min(3, zoom + 0.2); draw(); });
    api.el.querySelector('#pvOut').addEventListener('click', () => { zoom = Math.max(0.5, zoom - 0.2); draw(); });
    api.el.querySelector('#pvFit').addEventListener('click', () => { zoom = 1; draw(); });
    const prev = api.el.querySelector('#pvPrev'), next = api.el.querySelector('#pvNext'), cat = api.el.querySelector('#pvCat');
    if (prev) prev.addEventListener('click', () => go(ci - 1));
    if (next) next.addEventListener('click', () => go(ci + 1));
    if (cat) cat.addEventListener('click', () => {
      const hide = !cats.classList.contains('hide');
      cats.classList.toggle('hide', hide);
      cat.classList.toggle('on', !hide);
      if (!hide) drawCats();
    });
    draw();
    return api;
  }

  global.ImgView = { thumb: thumb, sheet: sheet, esc: esc };
})(window);
