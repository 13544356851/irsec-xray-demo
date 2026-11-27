/* ============================================================
   元素图像消消乐 · 棋盘算法（不含界面）
   ------------------------------------------------------------
   PC 端游戏中心（contest.html）与微信小程序游戏中心（mini.html）
   共用这一份：棋盘怎么铺、什么算三连、消除后怎么落与补、连锁
   倍数怎么算，两端口径完全一致；界面各画各的（PC 用 CSS 动画 +
   音效，小程序用简化动画）。

   六个违禁品类 × 三种视觉（不同元素 / 不同视角），元素直接用现有
   图库渲染真实 X 光图：同类别下不同款式、不同视角都算同类。
   计分沿用旧系统：消除数 × 基础分 × 连锁倍数。
   ============================================================ */
(function (global) {
  'use strict';

  /* ★ 玩法参数：统一从后台「游戏管理」下发读取（默认取 DB.gameCfg） */
  const GC = (global.GameCfg && global.GameCfg.load) ? global.GameCfg.load() : {};
  const M = GC.match || {};

  /* 三连至少要 3 格：后台若配成 1/2 会导致永远无法消除，这里兜底到 3 */
  const R = Math.max(3, M.rows || 6), C = Math.max(3, M.cols || 6);
  const TIME = M.time || 60, BASE = M.base || 10;
  const MODE = M.mode || 'time';
  const MOVE_LIMIT = M.moveLimit || 30, TARGET = M.targetScore || 1000;
  const CHAIN_BASE = (M.chainBase === 0) ? 0 : (+M.chainBase || 1);
  const CHAIN_STEP = (M.chainStep === 0) ? 0 : (+M.chainStep || .5);
  /* 卡片与弹窗副标题统一显示当前模式，避免写死「限时 N 秒」与后台配置不符 */
  const MODE_LABEL = MODE === 'moves' ? '步数 ' + MOVE_LIMIT + ' 步'
    : MODE === 'target' ? '目标 ' + TARGET + ' 分'
      : '限时 ' + TIME + ' 秒';

  /* 违禁品品类 × 视觉（不同元素 / 不同视角）。
     默认六类供主站玩法使用；租户关卡制（g-hall.html）按《安检游戏开发技术要求》
     用 setCats() 换成十类违禁品关卡池，元素仍然取自平台图库（XRay.build 现场渲染）。 */
  let CATS = [
    { nm: '爆炸物品', v: [['explosive', 'front'], ['explosive', 'top'], ['explosive', 'side']] },
    { nm: '枪支弹药', v: [['gun', 'front'], ['gun', 'top'], ['ammo', 'front']] },
    { nm: '管制刀具', v: [['knife', 'front'], ['knife', 'top'], ['knife', 'side']] },
    { nm: '锐器工具', v: [['tool', 'front'], ['tool', 'top'], ['tool', 'side']] },
    { nm: '火　种', v: [['lighter', 'front'], ['lighter', 'top'], ['lighter', 'side']] },
    { nm: '危险物品', v: [['bottle', 'front'], ['aerosol', 'front'], ['battery', 'front']] }
  ];
  const CATS_DEF = [
    { nm: '爆炸物品', v: [['explosive', 'front'], ['explosive', 'top'], ['explosive', 'side']] },
    { nm: '枪支弹药', v: [['gun', 'front'], ['gun', 'top'], ['ammo', 'front']] },
    { nm: '管制刀具', v: [['knife', 'front'], ['knife', 'top'], ['knife', 'side']] },
    { nm: '锐器工具', v: [['tool', 'front'], ['tool', 'top'], ['tool', 'side']] },
    { nm: '火　种', v: [['lighter', 'front'], ['lighter', 'top'], ['lighter', 'side']] },
    { nm: '危险物品', v: [['bottle', 'front'], ['aerosol', 'front'], ['battery', 'front']] }
  ];
  /* 关卡切换：传品类子集（至少 3 类才能铺出可消棋盘）或 'default' 恢复平台默认；清掉图像缓存 */
  function setCats(list) {
    if (list === 'default') list = CATS_DEF;
    if (Array.isArray(list) && list.length >= 3) {
      /* 就地替换而不是换引用：MX.CATS 是加载时导出的同一数组，
         换引用会让页面侧（准备页类别、格子类别名）还看着旧品类池 */
      CATS.length = 0;
      list.forEach(function (x) { CATS.push(x); });
      Object.keys(PIC).forEach(function (k) { delete PIC[k]; });
    }
  }

  /* 18 种图预渲染缓存：棋盘每变一次要重绘 36 格，不缓存会明显卡 */
  const PIC = {};
  function pic(cat, s) {
    const k = cat + '_' + s;
    if (PIC[k] === undefined) {
      const p = CATS[cat].v[s];
      PIC[k] = (global.XRay && global.XRay.build)
        ? global.XRay.build({ seed: cat * 31 + s * 7 + 5, items: [p[0]], view: p[1], mode: 'color', label: '' })
        : '';
    }
    return PIC[k];
  }

  /* 开局铺满，且保证初始没有三连 */
  function newBoard() {
    let id = 0;
    const b = [];
    for (let r = 0; r < R; r++) {
      b.push([]);
      for (let c = 0; c < C; c++) {
        const ex = [];
        if (c >= 2 && b[r][c - 1].cat === b[r][c - 2].cat) ex.push(b[r][c - 1].cat);
        if (r >= 2 && b[r - 1][c].cat === b[r - 2][c].cat) ex.push(b[r - 1][c].cat);
        let cat;
        do { cat = (Math.random() * CATS.length) | 0; } while (ex.indexOf(cat) >= 0);
        /* 视角数按当前品类池的 v 长度取，租户关卡里有的品类只有 2 个视角 */
        b[r].push({ id: id++, cat: cat, s: (Math.random() * CATS[cat].v.length) | 0, row: r, col: c });
      }
    }
    /* 兜底：小棋盘（如 6×3）配多类别极易生成「一步都走不了」的死局，这里重排到有解为止 */
    if (movesOf(b) === 0) shuffle(b);
    return { board: b, nextId: id };
  }

  /* 找出所有横竖 ≥3 连的格子 */
  function find(b) {
    const m = {};
    for (let r = 0; r < R; r++) for (let c = 0; c < C - 2; c++) {
      const k = b[r][c] && b[r][c].cat;
      if (k === null || k === undefined) continue;
      let len = 1;
      while (c + len < C && b[r][c + len] && b[r][c + len].cat === k) len++;
      if (len >= 3) for (let i = 0; i < len; i++) m[r + ',' + (c + i)] = 1;
    }
    for (let c = 0; c < C; c++) for (let r = 0; r < R - 2; r++) {
      const k = b[r][c] && b[r][c].cat;
      if (k === null || k === undefined) continue;
      let len = 1;
      while (r + len < R && b[r + len][c] && b[r + len][c].cat === k) len++;
      if (len >= 3) for (let i = 0; i < len; i++) m[(r + i) + ',' + c] = 1;
    }
    return Object.keys(m).map(function (x) {
      const a = x.split(','); return { row: +a[0], col: +a[1] };
    });
  }

  /* 试着交换两格看能否凑出三连（只试探，用完立刻换回来） */
  function trySwap(b, r1, c1, r2, c2) {
    const x = b[r1][c1], y = b[r2][c2];   /* 先记住两格原值，用完原样还原 */
    b[r1][c1] = y; b[r2][c2] = x;
    const ok = find(b).length > 0;
    b[r1][c1] = x; b[r2][c2] = y;
    return ok;
  }

  /* 统计当前局面还有多少步可走；返回 0 即死局 */
  function movesOf(b) {
    let n = 0;
    for (let r = 0; r < R; r++) for (let c = 0; c < C - 1; c++)
      if (trySwap(b, r, c, r, c + 1)) n++;
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C; c++)
      if (trySwap(b, r, c, r + 1, c)) n++;
    return n;
  }

  /* 死局重排：原地打乱各类别的位置，直到重新有步可走 */
  function shuffle(b) {
    const flat = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) flat.push(b[r][c].cat);
    for (let g = 0; g < 80; g++) {
      for (let i = flat.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        const t = flat[i]; flat[i] = flat[j]; flat[j] = t;
      }
      let k = 0;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) b[r][c].cat = flat[k++];
      if (find(b).length === 0 && movesOf(b) > 0) return true;
    }
    return false;
  }

  /* 重力：每列非空下落到底，fall 记录落差供动画用 */
  function fall(b) {
    const nb = b.map(function (row) {
      return row.map(function (x) {
        return x ? { id: x.id, cat: x.cat, s: x.s, row: x.row, col: x.col } : null;
      });
    });
    for (let c = 0; c < C; c++) {
      let w = R - 1;
      for (let r = R - 1; r >= 0; r--) {
        if (nb[r][c]) {
          if (r !== w) {
            nb[w][c] = nb[r][c]; nb[w][c].row = w; nb[w][c].fall = r - w; nb[r][c] = null;
          } else nb[w][c].fall = 0;
          w--;
        }
      }
    }
    return nb;
  }

  /* 顶部补新 */
  function fill(b, nid) {
    const nb = b.map(function (row) {
      return row.map(function (x) {
        return x ? { id: x.id, cat: x.cat, s: x.s, row: x.row, col: x.col } : null;
      });
    });
    for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) {
      if (!nb[r][c]) {
        const nc = (Math.random() * CATS.length) | 0;
        nb[r][c] = {
          id: nid.v++, cat: nc,
          s: (Math.random() * CATS[nc].v.length) | 0, row: r, col: c, isNew: 1
        };
      }
    }
    return nb;
  }

  function adj(r1, c1, r2, c2) { return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1; }

  /* 连锁倍数：与 PC 端一致（GC.match.chainBase / chainStep） */
  function multiplier(chain) { return chain <= 1 ? 1 : (CHAIN_BASE + (chain - 2) * CHAIN_STEP); }

  global.MX = {
    GC: GC, CATS: CATS, setCats: setCats,
    R: R, C: C, TIME: TIME, BASE: BASE, MODE: MODE, MODE_LABEL: MODE_LABEL,
    MOVE_LIMIT: MOVE_LIMIT, TARGET: TARGET, CHAIN_BASE: CHAIN_BASE, CHAIN_STEP: CHAIN_STEP,
    pic: pic, newBoard: newBoard, find: find, trySwap: trySwap, moves: movesOf,
    shuffle: shuffle, fall: fall, fill: fill, adj: adj, multiplier: multiplier
  };
})(window);
