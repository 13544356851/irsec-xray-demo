/* =========================================================
 *  伪彩色 X 光图像生成器（纯前端 Demo，无外部资源）
 *  用于在演示页生成"双视角 / 多角度"判图图像
 *  材料着色规则：有机物=橙、混合物=绿、金属=蓝、高密度=深蓝
 * ========================================================= */
(function (global) {
  const M = {
    organic: '#f0a020',   // 有机物
    mix:     '#25b861',   // 混合物
    metal:   '#3a8dff',   // 金属
    dense:   '#14409e',   // 高密度/厚
    dark:    '#0a1e4d'
  };

  // ---- 物品库：draw 返回 100x100 标准坐标系内的 SVG ----
  const LIB = {
    knife: {
      name: '匕首 / 管制刀具', cat: '管制器具', threat: true, mat: 'metal',
      draw: () => `<path d="M6 46 L58 40 L66 45 L66 50 L58 55 L6 54 Z" fill="${M.metal}"/>
                   <path d="M14 47 L56 43 L56 47 L14 50 Z" fill="#9cc6ff" opacity=".55"/>
                   <rect x="64" y="42" width="30" height="12" rx="5" fill="${M.dense}"/>`
    },
    gun: {
      name: '手枪', cat: '枪支武器', threat: true, mat: 'dense',
      draw: () => `<rect x="4" y="30" width="52" height="12" rx="4" fill="${M.metal}"/>
                   <rect x="46" y="30" width="16" height="9" rx="3" fill="${M.dense}"/>
                   <rect x="18" y="40" width="16" height="22" rx="6" fill="${M.metal}"/>
                   <path d="M34 44 L50 44 L58 84 L38 88 Z" fill="${M.dense}"/>
                   <path d="M40 52 L50 52 L52 74 L42 76 Z" fill="#0b3281" opacity=".7"/>
                   <path d="M52 34 q12 2 11 14" stroke="${M.metal}" stroke-width="4" fill="none"/>`
    },
    ammo: {
      name: '子弹 / 弹药部件', cat: '弹药', threat: true, mat: 'mix',
      draw: () => `${[10,32,54,76].map(x => `<rect x="${x}" y="24" width="13" height="46" rx="6" fill="${M.mix}"/>`).join('')}
                   ${[10,32,54,76].map(x => `<rect x="${x}" y="24" width="13" height="16" rx="6" fill="${M.metal}" opacity=".85"/>`).join('')}`
    },
    explosive: {
      name: '疑似爆炸装置', cat: '爆炸物', threat: true, mat: 'organic',
      draw: () => `<rect x="8" y="26" width="66" height="48" rx="5" fill="${M.organic}"/>
                   <rect x="72" y="34" width="16" height="30" rx="4" fill="${M.metal}"/>
                   <path d="M60 26 q14 -14 26 -4" stroke="${M.metal}" stroke-width="3" fill="none"/>
                   <path d="M22 74 q10 12 24 6" stroke="${M.metal}" stroke-width="3" fill="none"/>
                   <rect x="16" y="34" width="46" height="6" rx="3" fill="#c9821a" opacity=".7"/>
                   <rect x="16" y="46" width="46" height="6" rx="3" fill="#c9821a" opacity=".7"/>`
    },
    lighter: {
      name: '打火机 / 易燃物', cat: '易燃物', threat: true, mat: 'mix',
      draw: () => `<rect x="18" y="18" width="44" height="64" rx="8" fill="${M.organic}"/>
                   <rect x="26" y="8" width="28" height="12" rx="4" fill="${M.metal}"/>
                   <rect x="22" y="30" width="36" height="14" rx="4" fill="${M.mix}" opacity=".8"/>`
    },
    bottle: {
      name: '超量液体', cat: '液体', threat: true, mat: 'organic',
      draw: () => `<rect x="30" y="12" width="26" height="14" rx="4" fill="${M.metal}"/>
                   <path d="M26 26 q22 -8 34 0 l6 58 q-22 8 -46 0 Z" fill="${M.organic}"/>
                   <rect x="30" y="52" width="30" height="24" rx="4" fill="#d98613" opacity=".6"/>`
    },
    battery: {
      name: '锂电池', cat: '电池', threat: true, mat: 'mix',
      draw: () => `<rect x="14" y="20" width="64" height="52" rx="7" fill="${M.mix}"/>
                   <rect x="66" y="34" width="14" height="24" rx="4" fill="${M.metal}"/>
                   <rect x="22" y="28" width="18" height="36" rx="3" fill="#1a8f4c" opacity=".8"/>
                   <rect x="46" y="28" width="18" height="36" rx="3" fill="#1a8f4c" opacity=".8"/>`
    },
    laptop: {
      name: '笔记本电脑', cat: '电子设备', threat: false, mat: 'mix',
      draw: () => `<rect x="8" y="20" width="84" height="56" rx="5" fill="${M.mix}" opacity=".9"/>
                   <rect x="14" y="26" width="72" height="42" rx="3" fill="${M.metal}" opacity=".65"/>
                   <rect x="18" y="30" width="26" height="24" rx="2" fill="${M.dense}" opacity=".8"/>
                   <rect x="48" y="30" width="34" height="14" rx="2" fill="${M.dense}" opacity=".8"/>
                   <rect x="48" y="48" width="34" height="20" rx="2" fill="${M.metal}" opacity=".9"/>`
    },
    umbrella: {
      name: '折叠伞', cat: '日常用品', threat: false, mat: 'mix',
      draw: () => `<path d="M50 12 q34 6 40 34 q-40 10 -80 0 q6 -28 40 -34 Z" fill="${M.mix}" opacity=".85"/>
                   ${[-28,-16,-4,4,16,28].map(o => `<path d="M50 16 q${o} 16 ${o} 28" stroke="${M.metal}" stroke-width="2.5" fill="none"/>`).join('')}
                   <rect x="47" y="44" width="6" height="44" rx="3" fill="${M.metal}"/>`
    },
    aerosol: {
      name: '压缩气罐', cat: '压力容器', threat: true, mat: 'mix',
      draw: () => `<rect x="30" y="22" width="42" height="66" rx="8" fill="${M.metal}" opacity=".85"/>
                   <rect x="38" y="10" width="26" height="14" rx="4" fill="${M.organic}"/>
                   <rect x="30" y="52" width="42" height="8" fill="${M.mix}" opacity=".9"/>`
    },
    tool: {
      name: '扳手 / 工具', cat: '工具', threat: true, mat: 'metal',
      draw: () => `<rect x="44" y="14" width="14" height="72" rx="6" fill="${M.metal}"/>
                   <path d="M36 16 q-16 6 -14 20 q2 10 14 10 l0 -10 q-6 0 -6 -8 q0 -6 6 -6 Z" fill="${M.metal}"/>
                   <path d="M66 82 q16 -6 14 -20 q-2 -10 -14 -10 l0 10 q6 0 6 8 q0 6 -6 6 Z" fill="${M.metal}"/>`
    },
    powder: {
      name: '疑似粉末状毒品', cat: '毒品', threat: true, mat: 'organic',
      draw: () => `<path d="M20 60 q6 -34 30 -34 q28 0 30 34 q2 26 -30 28 q-32 2 -30 -28 Z" fill="${M.organic}" opacity=".9"/>
                   <ellipse cx="50" cy="52" rx="24" ry="14" fill="#cf8714" opacity=".55"/>`
    },
    clothes: {
      name: '衣物织物', cat: '日常用品', threat: false, mat: 'organic',
      draw: () => `<path d="M18 30 q22 -12 44 0 l16 48 q-30 12 -60 0 Z" fill="${M.organic}" opacity=".55"/>
                   <path d="M30 40 q20 8 40 0" stroke="#c9821a" stroke-width="3" fill="none" opacity=".8"/>`
    },
    keys: {
      name: '钥匙串', cat: '日常用品', threat: false, mat: 'metal',
      draw: () => `<circle cx="34" cy="34" r="14" fill="none" stroke="${M.metal}" stroke-width="6"/>
                   <rect x="44" y="30" width="30" height="8" rx="3" fill="${M.metal}"/>
                   <rect x="64" y="30" width="6" height="10" fill="${M.metal}"/>
                   <rect x="72" y="30" width="6" height="8" fill="${M.metal}"/>
                   <circle cx="60" cy="64" r="8" fill="none" stroke="${M.metal}" stroke-width="5"/>`
    },
    cosmetics: {
      name: '化妆品 / 膏体', cat: '日常用品', threat: false, mat: 'organic',
      draw: () => `<rect x="24" y="26" width="52" height="60" rx="8" fill="${M.organic}" opacity=".7"/>
                   <rect x="34" y="14" width="32" height="14" rx="5" fill="${M.mix}" opacity=".9"/>`
    }
  };

  const THREATS = ['knife', 'gun', 'ammo', 'explosive', 'lighter', 'bottle', 'battery', 'aerosol', 'tool', 'powder'];
  const DAILY = ['laptop', 'umbrella', 'clothes', 'keys', 'cosmetics'];

  /* ===================== 真实判图素材（优先） =====================
   * 素材来自旧系统「安检工作人员培训考核系统」图像练习 / 仿真训练试卷的回查记录：
   * 每个 case ＝ 一个真实行李包裹，files 是同一包裹的真实处理版本
   * （color 伪彩 / gray 黑白 / enhance 增强 / organicoff 有机物剔除），
   * threat / name / cls 是该包裹的真实判读结论。
   * 素材库未加载（离线 / 未引入 xray-cases.js）时自动回退到下方程序化生成图。 */
  let CASES = (global.XRayCases || []).slice();
  /* 素材库文件（xray-cases.js）与引擎的引入顺序互不依赖：这里按需再取一次 */
  function ensureCases() {
    if (!CASES.length && global.XRayCases && global.XRayCases.length) CASES = global.XRayCases.slice();
    return CASES;
  }
  const MODE_FILE = { color: 'color', gray: 'gray', enhance: 'enhance', 'organic-off': 'organicoff' };
  const MODE_TEXT = { color: '伪彩', gray: '黑白（BW）', enhance: '高亮增强', 'organic-off': '有机物剔除' };
  const MODE_KEYS = ['color', 'gray', 'enhance', 'organic-off'];

  /* ===================== 视角（双视角 / 多角度） =====================
   * 素材是真实包裹的过机图（单张），为保留并升级「新系统 > 旧系统」的看图能力，
   * 在同一张真实图上叠加视角变换得到该包裹的多角度视图，用于双视角对照与同屏：
   *   front  正视（素材原貌，判图基准，不做任何变换）
   *   mirror 镜像过机（反向过机复核视角，培训常用）
   *   side   侧视（透视 32°，观察纵向层次）
   *   top    俯视（透视 38°，观察横向堆叠关系）
   * 变换只作用于显示层，不改变素材像素，也不改变判读结论（答案仍取自 truth）。 */
  const VIEWS = [
    { key: 'front', label: '正视', en: 'FRONT', tip: '素材原貌，判图基准', css: 'none' },
    { key: 'mirror', label: '镜像过机', en: 'MIRROR', tip: '反向过机复核视角', css: 'scaleX(-1)' },
    { key: 'side', label: '侧视', en: 'SIDE', tip: '透视 32°，看纵向层次', css: 'perspective(900px) rotateY(-32deg) scale(.92)' },
    { key: 'top', label: '俯视', en: 'TOP', tip: '透视 38°，看横向堆叠', css: 'perspective(900px) rotateX(38deg) scale(.9)' }
  ];
  const VIEW_MAP = {}; VIEWS.forEach(v => { VIEW_MAP[v.key] = v; });
  function viewOf(k) { return VIEW_MAP[k] || VIEW_MAP.front; }

  function caseById(id) { ensureCases(); return CASES.filter(c => c.id === id)[0] || null; }
  function caseOf(seed, o) {
    ensureCases();
    if (!CASES.length) return null;
    o = o || {};
    let pool = CASES;
    if (o.threat === true) pool = CASES.filter(c => c.threat);
    if (o.threat === false) pool = CASES.filter(c => !c.threat);
    if (!pool.length) pool = CASES;
    const s = Math.abs(Math.round(seed || 1));
    return pool[s % pool.length];
  }
  function variantFile(c, mode) { return c.files[MODE_FILE[mode] || 'color'] || c.files.color; }
  /* 单位自采影像若只存了伪彩原图（精简存储），其余处理版本由滤镜实时换算 */
  function filterOf(c, mode) {
    const f = c && c.filters ? (c.filters[mode] || '') : '';
    return f ? `filter:${f};` : '';
  }
  /** 单张真实图；view 为该包裹的视角（正视 / 镜像过机 / 侧视 / 俯视） */
  function photoHTML(c, mode, view) {
    const v = viewOf(view);
    return `<div class="xray-shot" style="transform:${v.css}" data-view="${v.key}">
      <img class="xray-photo" src="${variantFile(c, mode)}" style="${filterOf(c, mode)}" alt="真实判图素材 ${c.id}（${MODE_TEXT[mode] || '伪彩'} · ${v.label}）" draggable="false">
    </div>`;
  }
  /* 素材的「元素」口径：含违禁品按判读名称归类，无违禁品单独一档 */
  function kindKey(c) { return (c && c.threat) ? (c.name || '违禁品') : '无违禁品'; }
  function caseLabel(c) {
    if (!c) return '';
    return c.threat ? ((c.name || '违禁品') + (c.cls ? ' · ' + c.cls : '')) : '未发现危险物品';
  }
  /** 同一包裹的多角度（实物图像）宫格：4 个真实处理版本 + 3 个合成视角 */
  function pkgTiles(c, mode) {
    if (!c) return [];
    const t = MODE_KEYS.map(m => ({ c: c, mode: m, view: 'front', title: MODE_TEXT[m] + ' · 处理版本' }));
    const v = VIEWS.filter(x => x.key !== 'front').map(x => ({
      c: c, mode: mode, view: x.key, title: x.label + ' · ' + x.en, sub: x.tip
    }));
    return t.concat(v);
  }
  /** 同一元素的多角度（实物图像）宫格：同类判读结论的多个真实包裹，各给一个视角 */
  function elemTiles(c, mode) {
    ensureCases();
    if (!c || !CASES.length) return [];
    const k = kindKey(c);
    let others = CASES.filter(x => kindKey(x) === k && x.id !== c.id);
    if (others.length < 3) {
      CASES.forEach(x => {
        if (others.length < 7 && others.indexOf(x) < 0 && x.id !== c.id && x.paper === c.paper) others.push(x);
      });
    }
    const list = [c].concat(others).slice(0, 8);
    return list.map((x, i) => ({
      c: x, mode: mode, view: VIEWS[i % VIEWS.length].key,
      title: (i === 0 ? '当前包裹 · ' : '同元素样本 · ') + x.id,
      sub: caseLabel(x) + (x.paper ? ' ｜ 试卷 ' + x.paper : '')
    }));
  }
  /** 单格缩略图：点击可放大到主视区 / 切换包裹 */
  function tileHTML(o) {
    const c = o.c;
    return `<div class="xray-tile${o.on ? ' on' : ''}" data-case="${c.id}" data-mode="${o.mode || 'color'}" data-view="${o.view || 'front'}"
                 title="点击放大到主视区">
      <div class="t-shot">${photoHTML(c, o.mode, o.view)}</div>
      <div class="t-meta"><b>${o.title || c.id}</b><span>${o.sub || caseLabel(c)}</span></div>
    </div>`;
  }
  /**
   * 取某张图对应的真实判读结论：题目答案、解析、错题本分类都以它为准，
   * 不再由前端随机搭配物品。truth(seed, { caseId }) → { caseId, threat, name, cls }
   */
  function truth(seed, o) {
    o = o || {};
    const c = o.caseId ? caseById(o.caseId)
      : (o.case ? (typeof o.case === 'string' ? caseById(o.case) : o.case) : caseOf(seed, o));
    if (!c) return null;
    return { caseId: c.id, threat: !!c.threat, name: c.name || '', cls: c.cls || '', paper: c.paper, files: c.files };
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // 实物照片风格的调色板（用于"实物图对照"模式）
  const REAL = { organic: '#c79a68', mix: '#a3adbb', metal: '#cdd5de', dense: '#5b6572', dark: '#39414d' };

  const bagSvg = (w, h) => `
    <rect x="8" y="8" width="${w - 16}" height="${h - 16}" rx="14" fill="none" stroke="#1d3a6b" stroke-width="2"/>
    <rect x="14" y="14" width="${w - 28}" height="${h - 28}" rx="10" fill="#061229"/>
    <g opacity=".35">
      <path d="M${w / 2 - 46} 14 q46 20 92 0" stroke="#2b4b86" stroke-width="2" fill="none"/>
      <rect x="20" y="${h - 34}" width="60" height="10" rx="5" fill="#16335f"/>
      <rect x="${w - 80}" y="${h - 34}" width="60" height="10" rx="5" fill="#16335f"/>
      <circle cx="${w / 2}" cy="${h - 29}" r="9" fill="none" stroke="#16335f" stroke-width="3"/>
    </g>`;

  /**
   * 程序化图像的「布局」：算出每件物品画在哪、多大，并给出归一化坐标。
   * 出图（build）与位置题答案（zonesOf）必须共用这一个函数 ——
   * 如果两边各自随机，答案坐标就会和实际画出来的物品错位，位置题直接判错。
   * @param {Object} o { seed, items:[id...], mode }
   * @returns {{ids:Array, pieces:String, items:Array}}
   *          items 每项含 x/y（归一化 0~1 的中心点）与 rpx（判定半径，单位=画布像素）
   */
  function layoutOf(o) {
    o = o || {};
    const seed = o.seed || 1;
    const rnd = mulberry32(seed);
    const mode = o.mode || 'color';
    const w = 360, h = 260;

    let ids = o.items;
    if (!ids) {
      const tCount = 1 + Math.floor(rnd() * 2);
      const dCount = 1 + Math.floor(rnd() * 3);
      ids = [];
      for (let i = 0; i < tCount; i++) ids.push(THREATS[Math.floor(rnd() * THREATS.length)]);
      for (let i = 0; i < dCount; i++) ids.push(DAILY[Math.floor(rnd() * DAILY.length)]);
    }

    // 布局：3x2 网格 + 抖动，避免严重重叠
    const slots = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) slots.push([46 + c * 92, 46 + r * 96]);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }

    const items = ids.map((id, i) => {
      const it = LIB[id] || LIB.clothes;
      const [sx, sy] = slots[i % slots.length];
      const sc = 0.52 + rnd() * 0.22;
      const rot = -25 + rnd() * 50;
      const cx = sx + 6 + rnd() * 18, cy = sy + 4 + rnd() * 16;
      const hidden = (mode === 'organic-off' && it.mat === 'organic') ||
                     (mode === 'metal-off' && (it.mat === 'metal' || it.mat === 'dense'));
      return {
        svg: `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${sc}) translate(-50 -50)"
                 opacity="${hidden ? .12 : 1}">
                ${it.draw()}
              </g>`,
        id: id, name: it.name, cat: it.cat, threat: !!it.threat, hidden: !!hidden,
        /* 物品画在 100x100 的框里再按 sc 缩放，故半径取半宽 50*sc；
           放宽到 1.15 倍，因为旋转后的包围盒会略大，也让点击判定不至于太苛刻 */
        x: cx / w, y: cy / h, rpx: 50 * sc * 1.15
      };
    });
    return { ids: ids, pieces: items.map(p => p.svg).join(''), items: items };
  }

  /**
   * 位置题答案：图中危险物品所在区域（归一化中心点 + 像素判定半径）。
   * 只有程序化生成的图才有这份数据 —— 真实照片没有坐标标注，出不了位置题。
   * @param {Object} o { seed, items:[id...], mode }（与 build 传同样的参数）
   */
  function zonesOf(o) {
    return layoutOf(o).items.filter(p => p.threat && !p.hidden)
      .map(p => ({ id: p.id, name: p.name, cat: p.cat, x: p.x, y: p.y, rpx: p.rpx }));
  }

  /**
   * 生成一幅 X 光伪彩图像 SVG
   * @param {Object} o  { seed, items:[id...], view:'top'|'side'|'front', mode, label }
   */
  function build(o) {
    o = o || {};
    /* 优先使用真实素材：显式 gen:true 时才走程序化生成图 */
    if (!o.gen) {
      const rc = o.caseId ? caseById(o.caseId)
        : caseOf(o.seed, { threat: (typeof o.threat === 'boolean') ? o.threat : undefined });
      if (rc) return photoHTML(rc, o.mode, o.view);
    }
    const seed = o.seed || 1;
    const w = 360, h = 260;
    const mode = o.mode || 'color';
    const real = !!o.real;
    const view = o.view || 'main';
    const backup = Object.assign({}, M);
    if (real) Object.assign(M, REAL);

    /* 布局统一交给 layoutOf，保证图形与 zonesOf 给出的答案坐标严格一致 */
    const pieces = layoutOf({ seed: seed, items: o.items, mode: mode }).pieces;

    const filter = mode === 'gray' ? 'filter="url(#gr)"' : '';
    const squeeze = view === 'side'
      ? `<g transform="translate(${w / 2} 0) scale(.66 1) translate(${-w / 2} 0)">`
      : (view === 'angle' ? `<g transform="translate(0 6) skewX(-12) scale(.94 .9)">` : '<g>');
    const svg = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="gr"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.15"/><feFuncG type="linear" slope="1.15"/><feFuncB type="linear" slope="1.15"/></feComponentTransfer></filter>
        <filter id="en"><feColorMatrix type="saturate" values="2.4"/></filter>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#07142b"/><stop offset="1" stop-color="#0a1e3d"/>
        </linearGradient>
      </defs>
      ${real ? `<rect width="${w}" height="${h}" fill="#dfe4ea"/><rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="16" fill="#8f959d"/>` : `<rect width="${w}" height="${h}" fill="url(#bg)"/>`}
      ${real ? '' : `<g opacity=".25">${Array.from({ length: 14 }, (_, i) => `<path d="M0 ${i * 20} H${w}" stroke="#16335f" stroke-width=".6"/>`).join('')}</g>`}
      ${real ? '' : bagSvg(w, h)}
      ${squeeze}${mode === 'enhance' ? `<g filter="url(#en)">${pieces}</g>` : `<g ${filter}>${pieces}</g>`}</g>
    </svg>`;
    Object.assign(M, backup);
    return svg;
  }

  /** 渲染到容器 */
  function render(el, o) {
    if (!el) return;
    el.innerHTML = build(o);
  }

  /** 随机取一手包裹（含答案），用于练习/考试；有真实素材时答案直接取自素材判读结论 */
  function drawCase(seed, force) {
    if (CASES.length) {
      const want = force && typeof force.threat === 'boolean' ? force.threat
        : (force && typeof force.threat === 'number' ? !!force.threat : undefined);
      const c = caseOf(seed, { threat: want });
      return {
        seed: seed, caseId: c.id, threat: !!c.threat, items: [], files: c.files,
        threats: c.threat ? [c.name] : [], name: c.name || '', cls: c.cls || ''
      };
    }
    const rnd = mulberry32(seed * 7919);
    const tCount = force ? force.threat : 1 + Math.floor(rnd() * 2);
    const items = [];
    const used = [];
    for (let i = 0; i < tCount; i++) {
      const id = THREATS[Math.floor(rnd() * THREATS.length)];
      items.push(id); used.push(LIB[id].name);
    }
    const dCount = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < dCount; i++) items.push(DAILY[Math.floor(rnd() * DAILY.length)]);
    return { seed, items, threats: used };
  }

  /**
   * 公共图像查看组件 —— 「图像学习升级」的统一看图能力，供课程课件、题库预览、
   * 在线考试、错题重练、专项训练、专项练习共用同一套能力（不单独成立模块）。
   *
   * 能力清单（真实素材与程序化生成图都支持，真实素材下能力更强）：
   *   1. 处理预设：伪彩 / 黑白 / 高亮增强 / 有机物剔除（真实素材下＝该包裹的真实处理版本）
   *   2. 双视角：主视（素材原貌，判图基准）＋ 第二视角（镜像过机 / 侧视 / 俯视）同屏对照
   *   3. 多角度（实物图像）同屏：
   *        pkg  本包裹 —— 4 个真实处理版本 + 3 个角度，一次同屏
   *        elem 同一元素 —— 同类判读结论的多个真实包裹 × 不同角度，一次同屏
   *   4. 缩放：按钮 / 滚轮连续缩放（50%~400%），鼠标拖拽平移
   * 说明：视角变换只作用于显示层，不改素材像素，也不改判读结论（答案仍唯一取自 truth）。
   *
   * XRay.viewer(el, { seed, caseId, items, mode, altView, dual, grid, real, tools, secure })
   *   secure:true 为考试场景，隐藏「同元素多角度」，避免同屏样本泄露答案
   * @returns {{set:Function, state:Object, destroy:Function}}
   */
  function viewer(el, o) {
    if (!el) return { set: function () {}, state: {}, destroy: function () {} };
    o = o || {};
    const st = {
      seed: o.seed || 1, items: o.items || null, mode: o.mode || 'color',
      dual: o.dual !== false, real: !!o.real, zoom: 1, px: 0, py: 0,
      altView: o.altView || 'mirror', grid: o.grid || 'off',
      caseId: o.caseId || (caseOf(o.seed, { threat: (typeof o.threat === 'boolean') ? o.threat : undefined }) || {}).id || ''
    };
    const tools = o.tools !== false;
    const secure = !!o.secure;
    const isReal = !!st.caseId;
    const altBtn = VIEWS.filter(v => v.key !== 'front').map(v =>
      `<button data-av="${v.key}" title="${v.tip}">${v.label}</button>`).join('');

    el.innerHTML = `
      <div class="xray-wrap${tools ? '' : ' no-tools'}">
        <div class="xray-head">
          <div class="views">
            <div class="xray-view" data-vmain><span class="vlabel" data-lm></span><div data-vm></div></div>
            <div class="xray-view" data-vside><span class="vlabel" data-ls></span><div data-vs></div></div>
            <div class="xray-grid hide" data-vgrid>
              <div class="grid-head" data-ghead></div>
              <div class="grid-body" data-gbody></div>
            </div>
            <div class="xray-view hide" data-vreal style="grid-column:1/-1"><span class="vlabel">实物照片对照 · PHOTO</span><div data-vr></div></div>
          </div>
          ${tools ? `
          <div class="xray-toolbar">
            <div class="grp cols2" data-modes>
              <span class="grp-t">处理</span>
              <button data-m="color" class="active">伪彩</button><button data-m="gray">黑白</button>
              <button data-m="enhance">高亮增强</button><button data-m="organic-off">有机物剔除</button>
            </div>
            ${isReal ? `
            <div class="grp cols2" data-views>
              <span class="grp-t">第二视角</span>${altBtn}
              <button data-t="dual" class="${st.dual ? 'active' : ''}">双视角</button>
            </div>
            <div class="grp cols2" data-grids>
              <span class="grp-t">同屏</span>
              <button data-g="off" class="active" title="只看一张图">单图</button>
              <button data-g="pkg" title="同一包裹 · 多处理版本 + 多角度同屏">本包裹</button>
              ${secure ? '' : '<button data-g="elem" title="同一元素 · 多角度实物图像同屏">同元素</button>'}
            </div>` : `
            <div class="grp cols2">
              <span class="grp-t">视角</span>
              <button data-t="dual" class="${st.dual ? 'active' : ''}">双视角</button>
              <button data-t="real" class="${st.real ? 'active' : ''}">实物对照</button>
            </div>`}
            <div class="grp cols2">
              <span class="grp-t">缩放 <b class="grp-z" data-zt>100%</b></span>
              <button data-zs="-0.15">缩小</button><button data-zs="0.15">放大</button><button data-z="1">还原</button>
            </div>
          </div>` : ''}
        </div>
        ${tools ? `
        <div class="legend">
          <span><i style="background:#f0a020"></i>有机物（橙）</span>
          <span><i style="background:#25b861"></i>混合物（绿）</span>
          <span><i style="background:#3a8dff"></i>金属（蓝）</span>
          <span><i style="background:#14409e"></i>高密度 / 厚重（深蓝）</span>
        </div>` : ''}
      </div>`;

    const q = s => el.querySelector(s);
    function clampZoom(z) { return Math.max(.5, Math.min(4, Math.round(z * 100) / 100)); }
    function applyZoom() {
      ['[data-vm]', '[data-vs]', '[data-vr]'].forEach(s => {
        const e = q(s + ' img') || q(s + ' svg');
        if (e) {
          e.style.transformOrigin = 'center center';
          e.style.transform = `translate(${st.px}px, ${st.py}px) scale(${st.zoom})`;
        }
      });
      const zt = q('[data-zt]');
      if (zt) zt.textContent = Math.round(st.zoom * 100) + '%';
    }
    function syncBtns() {
      el.querySelectorAll('[data-modes] button').forEach(b => b.classList.toggle('active', b.dataset.m === st.mode));
      el.querySelectorAll('[data-av]').forEach(b => b.classList.toggle('active', b.dataset.av === st.altView));
      el.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('active', b.dataset.g === st.grid));
      el.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('active', !!st[b.dataset.t]));
    }
    /* 同屏宫格：本包裹（多处理版本 + 多角度）/ 同一元素（多包裹 × 多角度） */
    function paintGrid(c) {
      const box = q('[data-vgrid]'), head = q('[data-ghead]'), body = q('[data-gbody]');
      if (!box) return;
      const on = !!c && st.grid !== 'off';
      box.classList.toggle('hide', !on);
      if (!on) { if (body) body.innerHTML = ''; return; }
      const isPkg = st.grid === 'pkg';
      const tiles = isPkg ? pkgTiles(c, st.mode) : elemTiles(c, st.mode);
      if (head) {
        head.innerHTML = isPkg
          ? `<b>本包裹多角度同屏</b><span>${c.id} ｜ ${caseLabel(c)}</span>`
          : `<b>同元素多角度同屏</b><span>${kindKey(c)} ｜ ${tiles.length} 个样本</span>`;
      }
      if (body) {
        body.innerHTML = tiles.map(t => tileHTML({
          c: t.c, mode: t.mode, view: t.view, title: t.title, sub: t.sub,
          on: isPkg ? (t.view === 'front' ? t.mode === st.mode : (t.view === st.altView && t.mode === st.mode))
                    : t.c.id === c.id
        })).join('');
        body.querySelectorAll('.xray-tile').forEach(t => t.addEventListener('click', () => {
          if (st.grid === 'pkg') {
            if (t.dataset.view && t.dataset.view !== 'front') { st.altView = t.dataset.view; st.dual = true; }
            else st.mode = t.dataset.mode || st.mode;
          } else {
            st.caseId = t.dataset.case || st.caseId;
            st.px = 0; st.py = 0; st.zoom = 1;
          }
          paint();
        }));
      }
    }
    function paint() {
      const c = isReal ? caseById(st.caseId) : null;
      if (c) {
        render(q('[data-vm]'), { caseId: c.id, mode: st.mode, view: 'front' });
        render(q('[data-vs]'), { caseId: c.id, mode: st.mode, view: st.altView });
        const lm = q('[data-lm]'), ls = q('[data-ls]');
        if (lm) lm.textContent = `主视 · ${viewOf('front').label} ${viewOf('front').en} ／ ${MODE_TEXT[st.mode] || '伪彩'}`;
        if (ls) ls.textContent = `第二视角 · ${viewOf(st.altView).label} ${viewOf(st.altView).en}`;
      } else {
        render(q('[data-vm]'), { seed: st.seed, items: st.items, view: 'main', mode: st.mode });
        render(q('[data-vs]'), { seed: st.seed, items: st.items, view: 'side', mode: st.mode });
        render(q('[data-vr]'), { seed: st.seed, items: st.items, view: 'angle', mode: st.mode, real: true });
        const lm = q('[data-lm]'), ls = q('[data-ls]');
        if (lm) lm.textContent = `主视角 · MAIN ／ ${MODE_TEXT[st.mode] || '伪彩'}`;
        if (ls) ls.textContent = '侧视角 · SIDE';
      }
      const side = q('[data-vside]'), realBox = q('[data-vreal]'), views = q('.views');
      if (side) side.classList.toggle('hide', !st.dual);
      if (realBox) realBox.classList.toggle('hide', isReal ? true : !st.real);
      if (views) views.style.gridTemplateColumns = st.dual ? '1fr 1fr' : '1fr';
      syncBtns();
      paintGrid(c);
      applyZoom();
    }
    if (tools) {
      el.querySelectorAll('[data-modes] button').forEach(b => b.addEventListener('click', () => {
        st.mode = b.dataset.m; paint();
      }));
      el.querySelectorAll('[data-av]').forEach(b => b.addEventListener('click', () => {
        st.altView = b.dataset.av; st.dual = true; paint();
      }));
      el.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => {
        st.grid = b.dataset.g; paint();
      }));
      el.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => {
        st[b.dataset.t] = !st[b.dataset.t]; paint();
      }));
      el.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => {
        st.zoom = clampZoom(+b.dataset.z); st.px = 0; st.py = 0; applyZoom();
      }));
      el.querySelectorAll('[data-zs]').forEach(b => b.addEventListener('click', () => {
        st.zoom = clampZoom(st.zoom + (+b.dataset.zs)); applyZoom();
      }));
      /* 滚轮缩放 + 拖拽平移：只在图像面板上生效，不劫持页面滚动 */
      el.querySelectorAll('.xray-view').forEach(box => {
        box.addEventListener('wheel', e => {
          e.preventDefault();
          st.zoom = clampZoom(st.zoom + (e.deltaY < 0 ? .12 : -.12));
          applyZoom();
        }, { passive: false });
        box.addEventListener('mousedown', e => {
          if (e.button !== 0) return;
          const sx = e.clientX, sy = e.clientY, ox = st.px, oy = st.py;
          box.classList.add('grabbing');
          const mv = ev => { st.px = ox + (ev.clientX - sx); st.py = oy + (ev.clientY - sy); applyZoom(); };
          const up = () => {
            box.classList.remove('grabbing');
            document.removeEventListener('mousemove', mv);
            document.removeEventListener('mouseup', up);
          };
          document.addEventListener('mousemove', mv);
          document.addEventListener('mouseup', up);
          e.preventDefault();
        });
      });
    }
    paint();
    return {
      set: function (n) { Object.assign(st, n || {}); paint(); },
      state: st,
      destroy: function () { el.innerHTML = ''; }
    };
  }

  global.XRay = {
    build, render, viewer, LIB, THREATS, DAILY, drawCase,
    /* 位置题答案：程序化图中危险物品的坐标区域（真实照片无标注，返回不了） */
    zonesOf, layoutOf,
    modes: MODE_KEYS.slice(), MODE_TEXT,
    views: VIEWS.map(v => ({ key: v.key, label: v.label, en: v.en, tip: v.tip })),
    viewCss: k => viewOf(k).css,
    /* 真实素材接口 */
    caseOf, caseById, truth, kindKey, caseLabel,
    tiles: { pkg: pkgTiles, elem: elemTiles }, tileHTML,
    allCases: ensureCases
  };
  /* 素材库与引擎的引入顺序互不依赖：cases / hasReal 均按需现取 */
  Object.defineProperty(global.XRay, 'cases', {
    get: function () { return ensureCases(); },
    set: function (v) { if (v && v.length) CASES = v.slice(); },
    configurable: true
  });
  Object.defineProperty(global.XRay, 'hasReal', {
    get: function () { return ensureCases().length > 0; }, configurable: true
  });
})(window);
