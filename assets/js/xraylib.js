/* =========================================================
 *  判图影像库 · 上传与入库管线（XRayLib）
 *  -------------------------------------------------------
 *  影像来源必须可追溯，不能"凭空出现"：
 *    ① 平台内置：assets/img/xray 下 20 个真实包裹 × 4 个处理版本，
 *       由 xray-cases.js 登记（编号 / 卷宗 / 判读结论），只读；
 *    ② 单位自采：通过 gallery.html 批量上传，本文件负责校验、压缩、
 *       处理版本生成、指纹去重、落本地库，并同步进 XRay.cases 供全站出图。
 *
 *  浏览器端处理的边界在此明确（避免把演示效果说成设备能力）：
 *    · 压缩、灰度、增强、有机物剔除均由浏览器 Canvas 在上传时一次性算好；
 *    · 「精简存储」模式只保存伪彩原图，其余版本由 CSS 滤镜实时换算显示，
 *      像素级效果弱于设备原始输出，页面上会标注"实时换算"。
 * ========================================================= */
const XRayLib = (function () {
  const LIMIT = {
    FILE_MAX: 3 * 1024 * 1024,   // 单张原图上限
    MAX_SIDE: 768,               // 压缩后长边
    Q_COLOR: 0.78,               // 伪彩原图质量
    Q_VAR: 0.68,                 // 各处理版本质量
    TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'image/gif']
  };
  /* 未保存全部版本时，用滤镜实时换算（key 与 XRay 的 mode 一致） */
  const FILTERS = {
    color: '',
    gray: 'grayscale(1)',
    enhance: 'contrast(1.32) saturate(1.08) brightness(1.02)',
    'organic-off': 'saturate(.35) hue-rotate(-18deg) brightness(1.06) contrast(1.05)'
  };

  /* ---------- 基础 ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function pad(n, w) { return String(n).padStart(w || 2, '0'); }
  function stamp() {
    const d = new Date();
    return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  }
  /* 影像编号：XRC-日期-当日序号（与内置 xrc-NN 区分，便于回溯采集批次） */
  function nextGid() {
    const d = stamp();
    const n = LMS.xrayLib().filter(x => (x.gid || '').indexOf('XRC-' + d) === 0).length + 1;
    return 'XRC-' + d + '-' + pad(n, 3);
  }

  /* ---------- 指纹（去重） ---------- */
  async function fingerprint(file) {
    try {
      if (window.crypto && crypto.subtle && crypto.subtle.digest) {
        const buf = await file.arrayBuffer();
        const dg = await crypto.subtle.digest('SHA-256', buf);
        return Array.prototype.map.call(new Uint8Array(dg), b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
      }
    } catch (e) { }
    /* 无 crypto.subtle（file:// 或非安全上下文）时退化为内容采样指纹 */
    return 'f' + LMS.hash(file.name + '|' + file.size + '|' + file.lastModified).toString(16);
  }

  /* ---------- 解码与压缩 ---------- */
  function readImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { resolve({ img: img, url: url }); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片解码失败')); };
      img.src = url;
    });
  }
  function canvasOf(img, maxSide) {
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    const s = Math.min(1, (maxSide || LIMIT.MAX_SIDE) / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * s)), h = Math.max(1, Math.round(h0 * s));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return { cv: cv, ctx: ctx, w: w, h: h };
  }
  /* 就地回写：getImageData 得到的就是 ImageData，改完像素直接放回 */
  function fromData(ctx, w, h, d) { ctx.putImageData(d, 0, 0); }
  /* 灰度：真实亮度加权，与设备 BW 通道一致 */
  function toGray(ctx, w, h) {
    const d = ctx.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const g = (p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114) | 0;
      p[i] = p[i + 1] = p[i + 2] = g;
    }
    fromData(ctx, w, h, d);
  }
  /* 增强：按 1% / 99% 分位做对比度拉伸 + 轻度锐化 */
  function toEnhance(ctx, w, h) {
    const d = ctx.getImageData(0, 0, w, h), p = d.data;
    const hist = new Array(256).fill(0);
    for (let i = 0; i < p.length; i += 4) {
      const g = (p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114) | 0;
      hist[g]++;
    }
    const total = p.length / 4;
    let lo = 0, hi = 255, acc = 0;
    for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= total * 0.01) { lo = i; break; } }
    acc = 0;
    for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= total * 0.99) { hi = i; break; } }
    const span = Math.max(1, hi - lo);
    const lut = new Array(256);
    for (let i = 0; i < 256; i++) lut[i] = Math.max(0, Math.min(255, Math.round((i - lo) * 255 / span)));
    const src = new Uint8ClampedArray(p);
    /* 3×3 锐化核 */
    const K = [0, -1, 0, -1, 5, -1, 0, -1, 0];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4;
        for (let c = 0; c < 3; c++) {
          let v = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const yy = Math.min(h - 1, Math.max(0, y + ky)), xx = Math.min(w - 1, Math.max(0, x + kx));
              v += src[(yy * w + xx) * 4 + c] * K[(ky + 1) * 3 + (kx + 1)];
            }
          }
          p[o + c] = lut[Math.max(0, Math.min(255, v))];
        }
      }
    }
    fromData(ctx, w, h, d);
  }
  /* 有机物剔除：演示环境下按"有机物＝暖橙低密度"的特征做去饱和与提亮，
     近似设备剔除有机物后的效果（金属 / 高密度仍保留对比） */
  function toOrganicOff(ctx, w, h) {
    const d = ctx.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], g = p[i + 1], b = p[i + 2];
      const warm = Math.max(0, r - b);            // 暖色（有机物）强度
      const k = Math.min(1, warm / 90);           // 0=冷色（金属等）1=强暖色
      const lum = (r * 0.299 + g * 0.587 + b * 0.114);
      p[i] = lum + (r - lum) * (1 - k) * 0.6 + k * 26;
      p[i + 1] = lum + (g - lum) * (1 - k) * 0.6 + k * 26;
      p[i + 2] = lum + (b - lum) * (1 - k) * 0.6 + k * 30;
    }
    fromData(ctx, w, h, d);
  }
  /* 由一张原图生成四个处理版本的 dataURL */
  function makeVariants(img, full) {
    const base = canvasOf(img, LIMIT.MAX_SIDE);
    const out = {
      color: base.cv.toDataURL('image/jpeg', LIMIT.Q_COLOR),
      w: base.w, h: base.h
    };
    if (full === false) { out.filters = FILTERS; return out; }
    const g = canvasOf(img, LIMIT.MAX_SIDE);
    toGray(g.ctx, g.w, g.h);
    out.gray = g.cv.toDataURL('image/jpeg', LIMIT.Q_VAR);
    const e = canvasOf(img, LIMIT.MAX_SIDE);
    toEnhance(e.ctx, e.w, e.h);
    out.enhance = e.cv.toDataURL('image/jpeg', LIMIT.Q_VAR);
    const o = canvasOf(img, LIMIT.MAX_SIDE);
    toOrganicOff(o.ctx, o.w, o.h);
    out.organicoff = o.cv.toDataURL('image/jpeg', LIMIT.Q_VAR);
    return out;
  }

  /* ---------- 与判图引擎同步 ---------- */
  /* 只有「已入库」的影像才进 XRay.cases：未标注判读结论的不会被出成题 */
  function toCase(it) {
    const files = { color: it.files.color };
    if (it.files.gray) files.gray = it.files.gray;
    if (it.files.enhance) files.enhance = it.files.enhance;
    if (it.files.organicoff) files.organicoff = it.files.organicoff;
    return {
      id: it.gid, org: it.fp || '', paper: it.batch || '自建影像',
      threat: it.threat === true, name: it.name || '', cls: it.cls || '',
      src: 'upload', lib: it.lib || 'ban', label: it.label || '', filters: it.filters || null, files: files
    };
  }
  function sync() {
    if (typeof XRay === 'undefined' || !XRay.cases) return 0;
    if (typeof LMS === 'undefined' || !LMS.xrayLib) return 0;   /* 未引入 lms.js 的页面不参与同步 */
    const mine = LMS.xrayLib().filter(x => x.status === '已入库').map(toCase);
    const base = (window.XRayCases || []).slice();
    XRay.cases = base.concat(mine);
    return mine.length;
  }

  /* ---------- 批量入库 ---------- */
  /**
   * @param {FileList|File[]} files
   * @param {Object} meta { device, scene, shotAt, source, note, by, full(是否保存全部处理版本) }
   * @param {Function} onProgress (done, total, name)
   * @returns {Promise<{ok:[],dup:[],fail:[]}>}
   */
  async function ingest(files, meta, onProgress) {
    meta = meta || {};
    const arr = Array.prototype.slice.call(files || []);
    const res = { ok: [], dup: [], fail: [] };
    for (let i = 0; i < arr.length; i++) {
      const f = arr[i];
      if (onProgress) onProgress(i + 1, arr.length, f.name);
      try {
        if (f.type && LIMIT.TYPES.indexOf(f.type) < 0 && !/\.(jpe?g|png|webp|bmp|gif)$/i.test(f.name)) {
          res.fail.push({ name: f.name, why: '不是支持的图片格式（JPG / PNG / WebP / BMP / GIF）' });
          continue;
        }
        if (f.size > LIMIT.FILE_MAX) {
          res.fail.push({ name: f.name, why: '原图 ' + Math.round(f.size / 1024) + ' KB，超过单张 ' + Math.round(LIMIT.FILE_MAX / 1024) + ' KB 上限' });
          continue;
        }
        const fp = await fingerprint(f);
        const same = LMS.imgByFp(fp);
        if (same) { res.dup.push({ name: f.name, why: '与已入库影像 ' + same.gid + ' 内容重复，已跳过' }); continue; }
        const rd = await readImage(f);
        const v = makeVariants(rd.img, meta.full !== false);
        URL.revokeObjectURL(rd.url);
        const rec = {
          gid: nextGid(), fp: fp, src: 'upload', status: '待标注',
          /* 所属图库：上传时选的，决定这张影像出现在哪个图库下（默认违禁品图库） */
          lib: meta.lib || 'ban',
          w: v.w, h: v.h, bytes: Math.round((JSON.stringify(v).length) * 0.75),
          device: meta.device || '', scene: meta.scene || '日常过机', shotAt: meta.shotAt || '',
          source: meta.source || '', note: meta.note || '', batch: meta.batch || '',
          tags: (meta.tags || '').split(/[,，\s]+/).filter(Boolean),
          name: '', cls: '', threat: null, label: '',
          by: meta.by || ((DB && DB.me && DB.me.name) || '—'), created: LMS.now(),
          filters: v.filters || null,
          files: { color: v.color, gray: v.gray || '', enhance: v.enhance || '', organicoff: v.organicoff || '' }
        };
        const chars = JSON.stringify(rec).length + 4096;
        if (!LMS.canStore(chars)) {
          res.fail.push({ name: f.name, why: '本地存储余量不足（演示环境上限约 2 MB），请先清理影像库' });
          continue;
        }
        LMS.addImg(rec);
        res.ok.push(rec);
      } catch (e) {
        res.fail.push({ name: f.name, why: (e && e.message) || '处理失败' });
      }
    }
    sync();
    return res;
  }

  /* 标注完成 → 入题库；再次编辑结论时同步刷新引擎 */
  function label(gid, o) {
    const it = LMS.patchImg(gid, Object.assign({ status: '已入库' }, o || {}));
    sync();
    return it;
  }

  /* 容量：返回 { used, budget, pct, freeKB } */
  function capacity() {
    const used = LMS.storeChars ? LMS.storeChars() : 0;
    const budget = 2 * 1024 * 1024;
    return {
      used: used, budget: budget,
      pct: Math.min(100, Math.round(used / budget * 100)),
      freeKB: Math.max(0, Math.round((budget - used) / 1024))
    };
  }

  window.XRayLib = {
    LIMIT: LIMIT, FILTERS: FILTERS,
    ingest: ingest, sync: sync, label: label, capacity: capacity, nextGid: nextGid
  };
  /* 页面打开即把已入库影像并入判图引擎，保证题库 / 练习 / 专项训练 / 考核都能抽到 */
  if (typeof XRay !== 'undefined') sync();
  return window.XRayLib;
})();
