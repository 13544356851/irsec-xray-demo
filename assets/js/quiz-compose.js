/* =========================================================
 *  就地出题弹窗 —— 元素图像库 / 包裹图像库 / 单位自采影像共用
 *
 *  一题可组合「判断有无 / 识别类型 / 定位位置」三种题型，学员依次作答、分步计分。
 *  用法：
 *    Quiz.compose({
 *      tag:   '违禁品图库',          弹窗右上角标签
 *      title: '手枪 · 枪支武器',      弹窗里的标题
 *      sub:   'XW-1001 · …',         标题下的小字
 *      pic:   '<div class="xray-shot">…</div>',   图（svg 片段或真实照片）
 *      img:   { caseId / seed + items, view, mode },  存进题目的取图参数
 *      ans:   '手枪',                识别类型的正确答案
 *      hasThreat: true,              判断有无的预置答案
 *      src:   'XW-1001',             来源编号（列表里查引用用）
 *      nm:    '手枪 · 枪支武器',      默认题名
 *      from:  'gallery'              题目来源标记（gallery / self / pkg）
 *      cat1 / cat / cat3 / lib / itype / org / dev / imp / skill / level
 *                                    素材的分类口径，与两个图像库字段同名：固有类别三级 / 违禁库·安全库 /
 *                                    图像类型 / 来源单位 / 采集设备 / 重要度 / 职业技能鉴定 / 难度。
 *                                    元素图库的生成条目没有图片文件，光靠 caseId 反查不到这些，
 *                                    图像题库要按类别与图像类型筛，只能由素材那边传下来。
 *    });
 * ========================================================= */
(function (global) {
  /* 识别类型的干扰项池：答案取图像自身的结论，池里只出干扰项 */
  const KINDS = ['打火机', '管制刀具', '弹药', '喷雾罐', '充电宝', '未发现危险物品'];
  /* 跟着素材一起入库的分类口径：见文件头用法说明，缺哪个字段就不写哪个（老题没有）。
     cat1 / cat / cat3 是固有类别三级（图库归属 / 类别 / 物品），三个一起来 */
  const META = ['cat1', 'cat', 'cat3', 'lib', 'itype', 'org', 'dev', 'imp', 'skill', 'level'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  function compose(o) {
    const hasThreat = o.hasThreat;
    const ans = o.ans || '违禁品';
    const opts = [ans].concat(KINDS.filter(x => x !== ans).slice(0, 3));

    const html = '<div class="qz-top">'
      + '<div class="qz-mini qz-pic">' + o.pic + '</div>'
      + '<div><div class="strong">' + esc(o.title) + '</div>'
      + '<div class="small muted">' + esc(o.sub) + '</div>'
      + '<div class="small muted mt4">勾选要考的题型，可多选组成复合题</div></div></div>'
      + '<div class="qz-f"><label>题名</label><input id="qzNm" value="' + esc(o.nm) + '" placeholder="列表里显示的名字"></div>'
      + '<label class="qz-pick"><input type="checkbox" id="qzHas" checked>'
      + '<span><b>判断有无</b> — 该图像是否含有危险物品？</span></label>'
      + '<div class="qz-sub" id="qzHasBox"><div class="qz-two">'
      + '<label class="qz-r"><input type="radio" name="qzHasA" value="1"'
      + (hasThreat ? ' checked' : '') + '> 含有危险物品</label>'
      + '<label class="qz-r"><input type="radio" name="qzHasA" value="0"'
      + (hasThreat ? '' : ' checked') + '> 无危险物品</label>'
      + '</div></div>'
      + '<label class="qz-pick"><input type="checkbox" id="qzKind" checked>'
      + '<span><b>识别类型</b> — 图中是哪种物品？</span></label>'
      + '<div class="qz-sub" id="qzKindBox"><div class="qz-opts">'
      + [0, 1, 2, 3].map(function (k) {
          return '<div class="qz-opt"><input type="radio" name="qzKindA" value="' + k + '"'
            + (k === 0 ? ' checked' : '') + '><input type="text" id="qzO' + k + '" value="' + esc(opts[k]) + '"></div>';
        }).join('') + '</div></div>'
      + '<label class="qz-pick"><input type="checkbox" id="qzZone">'
      + '<span><b>定位位置</b> — 在图上点一下，标出危险物品所在位置</span></label>'
      + '<div class="qz-sub" id="qzZoneBox" style="display:none">'
      + '<div class="qz-cv" id="qzCv"><div class="qz-cvp">' + o.pic + '</div>'
      + '<span class="qz-hint">点击危险物品所在位置</span></div>'
      + '<div class="row center mt8" style="gap:8px"><span class="small" id="qzTip">未标注</span>'
      + '<button class="btn btn-sm btn-outline" id="qzClr" type="button">清除</button></div></div>';

    const api = App.sheet({
      title: '新增题目', tag: o.tag, width: 660,
      sections: [{ t: 'html', html: '<div id="qzForm">' + html + '</div>' }],
      actions: [
        { text: '取消', cls: 'btn-outline', on: a => a.close() },
        { text: '保存', cls: 'btn-outline', on: a => { if (save(o, api, false)) a.close(); } },
        { text: '提交审核', cls: 'btn-primary', on: a => {
            App.confirmBox({
              title: '提交审核', ok: '提交',
              text: '确认把这道题提交给单位管理员审核？审核通过后才会下发到答题端。',
              onOk: c => { if (save(o, api, true)) { a.close(); c(); } }
            });
          } }
      ]
    });

    setTimeout(function () {
      const box = api.el.querySelector('#qzForm');
      if (!box) return;
      const zHas = box.querySelector('#qzHas'), zKind = box.querySelector('#qzKind'), zZone = box.querySelector('#qzZone');
      const bxHas = box.querySelector('#qzHasBox'), bxKind = box.querySelector('#qzKindBox'), bxZone = box.querySelector('#qzZoneBox');
      const cv = box.querySelector('#qzCv'), tip = box.querySelector('#qzTip');
      let zone = null;
      function sync() {
        bxHas.style.display = zHas.checked ? '' : 'none';
        bxKind.style.display = zKind.checked ? '' : 'none';
        bxZone.style.display = zZone.checked ? '' : 'none';
      }
      /* 图是 svg 或「真实照片 div > img」，取内层图形本身的矩形做归一化 */
      function imgRect() {
        const im = cv.querySelector('img') || cv.querySelector('svg');
        return im ? im.getBoundingClientRect() : cv.getBoundingClientRect();
      }
      function mark() {
        Array.prototype.forEach.call(cv.querySelectorAll('.qz-mark'), function (n) { n.remove(); });
        if (!zone) { tip.textContent = '未标注'; return; }
        const ir = imgRect(), cr = cv.getBoundingClientRect();
        const d = document.createElement('span');
        d.className = 'qz-mark';
        d.style.left = (ir.left - cr.left + zone.x * ir.width) + 'px';
        d.style.top = (ir.top - cr.top + zone.y * ir.height) + 'px';
        cv.appendChild(d);
        tip.textContent = '已标注 1 处（' + Math.round(zone.x * 100) + '%, ' + Math.round(zone.y * 100) + '%）';
      }
      cv.addEventListener('click', function (e) {
        if (!zZone.checked) return;
        const ir = imgRect();
        const x = (e.clientX - ir.left) / ir.width, y = (e.clientY - ir.top) / ir.height;
        if (x < 0 || x > 1 || y < 0 || y > 1) { App.toast('请点在图上'); return; }
        zone = { x: x, y: y, r: 0.12 };
        mark();
      });
      /* 整块可点即选中：改某个选项的文字时，顺带把它设成答案，符合「点哪个就是哪个」的直觉 */
      box.querySelectorAll('.qz-opt').forEach(function (o) {
        o.addEventListener('click', function () {
          const r = o.querySelector('input[type=radio]');
          if (r && !r.checked) r.checked = true;
        });
      });
      box.querySelector('#qzClr').addEventListener('click', function () { zone = null; mark(); });
      zHas.addEventListener('change', sync);
      zKind.addEventListener('change', sync);
      zZone.addEventListener('change', sync);
      api.el.__zone = function () { return zone; };
      sync();
    }, 80);
  }

  /* submit=true 存完立刻提交审核（审核中）；否则只入库，停在编制中等回头改 */
  function save(o, api, submit) {
    const box = api.el.querySelector('#qzForm');
    const val = function (id) { const e = box.querySelector('#' + id); return e ? e.value : ''; };
    const chk = function (id) { const e = box.querySelector('#' + id); return e && e.checked; };
    const zone = api.el.__zone ? api.el.__zone() : null;
    const steps = [];
    if (chk('qzHas')) {
      const r = box.querySelector('input[name=qzHasA]:checked');
      steps.push({ t: 'has', ans: r ? r.value === '1' : true });
    }
    if (chk('qzKind')) {
      const r = box.querySelector('input[name=qzKindA]:checked');
      steps.push({ t: 'kind', opts: [val('qzO0'), val('qzO1'), val('qzO2'), val('qzO3')], ans: r ? +r.value : 0 });
    }
    if (chk('qzZone')) {
      if (!zone) { App.toast('请在图上点一下标出危险物品位置'); return; }
      steps.push({ t: 'zone', zones: [zone] });
    }
    if (!steps.length) { App.toast('请至少勾选一种题型'); return; }
    const id = 'QZ' + Date.now();
    const list = QBank.get('image', DB.arBank).slice();
    const meta = {};
    META.forEach(function (k) { if (o[k] != null && o[k] !== '') meta[k] = o[k]; });
    list.push(Object.assign({
      id: id, nm: val('qzNm') || o.nm,
      img: o.img, src: o.src, steps: steps, from: o.from || 'gallery',
      created: new Date().toISOString().slice(0, 10),
      by: (typeof DB !== 'undefined' && DB.me && DB.me.name) || '',
      status: '编制中'
    }, meta));
    QBank.save('image', list);
    if (submit) {
      LMS.reviewSubmit('判图题', id);
      App.toast('已提交审核：' + id + '（单位管理员在「我的审核」处理）');
    } else {
      App.toast('已存入图像题库：' + id + '（未提交，状态编制中）');
    }
    return id;
  }

  global.Quiz = { compose: compose, save: save, KINDS: KINDS, esc: esc };
})(window);
