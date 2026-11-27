/* =========================================================
 *  LMS 教学 / 学习共享层（教员端 ↔ 学员端 打通）
 *  以 localStorage 模拟后端：培训班、课程与大纲、练习与考核、
 *  答疑、笔记、学时折算，均跨页面持久化
 * ========================================================= */
const LMS = (function () {
  /* 状态改名迁移：历史本地数据里的「待审核」统一为「审核中」。
     改名后若旧数据仍写着「待审核」，会被当成未知状态（标签显示异常），
     所以在任何数据读取之前先归一化一次。 */
  (function migrateReviewStatus() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k.indexOf('demo_') !== 0) continue;
        const raw = localStorage.getItem(k);
        if (raw && raw.indexOf('待审核') >= 0) localStorage.setItem(k, raw.split('待审核').join('审核中'));
      }
    } catch (e) { /* 存储不可用时忽略 */ }
  })();

  const K = {
    cls: 'demo_tch_classes',      // 培训班
    course: 'demo_tch_courses',   // 教员自建课程
    qa: 'demo_lms_qa',            // 学员提问 / 教员答疑
    note: 'demo_lms_notes',       // 学习笔记
    done: 'demo_lms_done',        // 已完成小节 { [gid]: ['m0-1', ...] }
    wrong: 'demo_lms_wrong',      // 课程错题
    review: 'demo_lms_review',    // 课程评价
    finish: 'demo_lms_finish',    // 结课记录
    watch: 'demo_lms_watch',      // 有效观看率（防拖拽）
    prog: 'demo_course_progress', // 课程进度（与学习中心共用）
    hour: 'demo_extra_hours',     // 学时（与学习中心共用）
    log: 'demo_learn_log',        // 学习流水
    today: 'demo_today_tasks',    // 今日任务（与工作台共用）
    sylOvr: 'demo_course_syl',    // 平台课程的大纲 / 课件素材覆盖（教员上传课件）
    mat: 'demo_tch_materials',    // 课件素材库（课件 → 课程 → 培训班）
    news: 'demo_cls_notice',      // 班级公告（学员端班级首页可见）
    prac: 'demo_tch_practice',    // 培训班练习配置（教员在培训班里配置，学员端按班展示）
    pracLog: 'demo_prac_log',     // 学员练习记录（不入库考核）
    exam: 'demo_tch_exam',        // 培训班考核场次（教员布置，按班展示）
    examLog: 'demo_exam_log',
    resit: 'demo_resit_log',         // 补考记录（补考通过的科目、成绩与时间）
    reopen: 'demo_reopen_req',
    clsType: 'demo_cls_type',         // 培训班类别字典（不分行业，允许单位自定义）
    msg: 'demo_messages',             // 运行时产生的站内消息（静态演示数据之外的部分）       // 培训班重新开放申请（缺训人员申请 → 负责人审批）     // 学员考核成绩（交卷写入，计入考核完成情况）
    img: 'demo_xray_lib',         // 判图影像库（自建影像的元数据与图像本体）
    pkg: 'demo_pkg_lib',         // 包裹图像库：自建包裹的附加字段（主图与四个处理版本在影像库里）
    imgs: 'demo_img_lib',         // 图库条目（旧系统「元素图像库」：只存元数据，图像由 xray.js 生成）
    pack: 'demo_img_packs',       // 图像包（菜单里的「图像包管理」）
    iex: 'demo_img_exams',        // 图像试卷（菜单里的「图像试卷库」）
    review: 'demo_review_log',    // 审核流水（提交 / 通过 / 驳回）
    que: 'demo_ques_bank_v2',     // 知识题库的题目（含审核状态，跨页 / 跨角色保留）
    staff: 'demo_staff',          // 员工培训档案（个人信息的那些字段，科队培训教员维护）
    cert: 'demo_certs',           // 证书台账（职鉴证书与危险品类证书同一张表，用 kind 区分）
    rel: 'demo_release',          // 开岗放权记录（放权时间 + 停岗记录）
    train: 'demo_train_log',      // 培训记录 / 补训记录（同一份，用 kind 区分）
    scope: 'demo_scope_tree',     // 适用范围三级目录树（建立培训班的必填项，允许单位自定义节点）
    last: 'demo_last_learn',      // 上次学习位置 { gid, key, cls, t }（用于「继续学习」接上次内容）
    plan: 'demo_train_plan'       // 培训计划：年度 / 季度培训安排，开班时挂到计划下做「计划 vs 实际」
  };

  /* ---------- 基础工具 ---------- */
  function load(k, def) {
    try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; }
  }
  /* 本地存储可能被写满（课件 base64 / 长期演示数据）或被浏览器禁用（隐私模式、沙箱 iframe）。
     写入失败时绝不能中断调用方脚本，否则页面会停在半渲染状态（表现为「点了跳转却是空白页」）。
     这里降级为「本次改动不落盘」，并只提示一次。 */
  let storeWarned = false;
  function storeBroken(e) {
    if (storeWarned) return;
    storeWarned = true;
    try { console.warn('[LMS] 本地存储写入失败：' + ((e && e.name) || e) + '（数据将不保存）'); } catch (_) {}
    try {
      const app = (typeof App !== 'undefined' && App) || (typeof window !== 'undefined' && window.App) || null;
      if (app && app.toast) app.toast('本地存储空间不足或已被浏览器禁用，本次改动未保存');
    } catch (_) {}
  }
  function save(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { storeBroken(e); }
    return v;
  }

  /* ---------- 课件文件存储（IndexedDB） ----------
     课件文件改存 IndexedDB：localStorage 只有约 5 MB 且要按字符算，
     IndexedDB 按磁盘配额（通常几百 MB 起），且直接存 Blob 不做 base64，体积再省约 33%。
     localStorage 里只留文件名与 key，文件本体在这里。 */
  const IDB_NAME = 'xray-demo-files';
  const IDB_STORE = 'files';
  let idbP = null;
  function idb() {
    if (idbP) return idbP;
    idbP = new Promise(resolve => {
      let settled = false;
      const fin = v => { if (!settled) { settled = true; resolve(v); } };
      /* 兜底：某些环境（隐私模式、沙箱 iframe）下 open 既不成功也不报错，
         挂起会让保存永远等不到结果，故 3 秒后判定不可用，由调用方退回 base64 */
      setTimeout(() => fin(null), 3000);
      let req;
      try { req = indexedDB.open(IDB_NAME, 1); } catch (e) { return fin(null); }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => fin(req.result);
      req.onerror = () => fin(null);
      req.onblocked = () => fin(null);
    });
    return idbP;
  }
  /* 存一个文件，返回 key；IndexedDB 不可用时返回空串，由调用方退回 base64 */
  function putFile(file) {
    return idb().then(db => {
      if (!db) return '';
      const key = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      return new Promise(res => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(file, key);
        tx.oncomplete = () => res(key);
        tx.onerror = () => res('');
        tx.onabort = () => res('');
      });
    }).catch(() => '');
  }
  function getFile(key) {
    return idb().then(db => {
      if (!db) return null;
      return new Promise(res => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const rq = tx.objectStore(IDB_STORE).get(key);
        rq.onsuccess = () => res(rq.result || null);
        rq.onerror = () => res(null);
      });
    }).catch(() => null);
  }
  function delFiles(keys) {
    return idb().then(db => {
      if (!db) return;
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const st = tx.objectStore(IDB_STORE);
      (keys || []).forEach(k => { if (k) st.delete(k); });
    }).catch(() => {});
  }
  /* blob → objectURL 缓存：同一文件不反复创建，也避免过早回收 */
  const urlCache = {};
  function fileUrl(key) {
    if (!key) return Promise.resolve('');
    if (urlCache[key]) return Promise.resolve(urlCache[key]);
    return getFile(key).then(b => {
      if (!b) return '';
      try { urlCache[key] = URL.createObjectURL(b); } catch (e) { return ''; }
      return urlCache[key];
    });
  }
  /* 存储预算：Chrome 下 localStorage 上限约 5 MB（按 UTF-16 约 2.6M 字符），留出余量取 2M 字符 */
  const STORE_BUDGET_CHARS = 2 * 1024 * 1024;
  function storeChars() {
    let n = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        n += (k || '').length + (localStorage.getItem(k) || '').length;
      }
    } catch (e) { return 0; }
    return n;
  }
  /* 课件等大对象写入前先估一下余量，避免写满后所有页面都存不下数据 */
  function canStore(chars) {
    const used = storeChars();
    if (!used) return true;   // 读取异常（存储被禁用）时不拦截，由 save 兜底
    return used + (chars || 0) <= STORE_BUDGET_CHARS;
  }
  function uid(p) { return (p || 'ID') + '-' + Date.now().toString(36).slice(-6).toUpperCase(); }
  function now() { return new Date().toLocaleString('zh-CN', { hour12: false }); }
  function today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  /* 创建时间要精确到时分秒（today() 只有日期） */
  function stamp() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
      + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  function hash(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
  function itemMeta(k) {
    return (window.XRay && XRay.LIB && XRay.LIB[k]) ? XRay.LIB[k] : { name: k, cat: '日常用品', threat: false, mat: 'mix' };
  }

  /* ---------- 内置课程元信息 ---------- */
  const META = {
    1: { teacher: '吴明', unit: '智慧航安教研中心', goal: '建立伪彩色判读基本功，能独立完成单件物品定性', need: '无（建议先学）', pass: 80 },
    2: { teacher: '冯凯', unit: '智慧航安教研中心', goal: '掌握火种类伪装形态识别，降低漏检率', need: '课程 C-001', pass: 80 },
    3: { teacher: '郑丽', unit: '智慧航安教研中心', goal: '掌握锂电池额定能量判定与托运规则', need: '课程 C-001', pass: 75 },
    4: { teacher: '冯凯', unit: '智慧航安教研中心', goal: '枪支分解放置场景下的组件识别', need: '课程 C-001 / C-002', pass: 85 },
    5: { teacher: '吴明', unit: '智慧航安教研中心', goal: '可疑装置的组合特征识别与应急上报', need: '课程 C-004', pass: 85 },
    6: { teacher: '郑丽', unit: '教研中心 · 法规组', goal: '掌握新版禁限带目录与职业规范', need: '无', pass: 80 },
    7: { teacher: '孙主任', unit: '安检站 · 培训部', goal: '规范人身检查流程，避免重点部位漏检', need: '无', pass: 80 },
    8: { teacher: '吴明', unit: '智慧航安教研中心', goal: '粉末 / 液体类危险品的最小取样判读', need: '课程 C-001', pass: 75 }
  };
  const DEF_META = { teacher: '吴明', unit: '智慧航安教研中心', goal: '完成本课程并通过结课测验', need: '无', pass: 80 };

  /* ---------- 课程表：内置课程 + 教员自建课程 ---------- */
  function builtins() {
    const arr = DB.courses.map(c => {
      const m = META[c.id] || DEF_META;
      return {
        gid: 'C-' + String(c.id).padStart(3, '0'), src: 'sys', id: c.id,
        t: c.t, lv: c.lv, type: c.type, hour: c.hour, items: c.items, hot: c.hot,
        status: '已发布', teacher: m.teacher, unit: m.unit, goal: m.goal, need: m.need,
        pass: m.pass, cls: '', kn: c.kn || '', created: c.created || '2026-09-01'
      };
    });
    return arr;
  }
  /* 教员自建课程：预置一条已提交送审的课程，存本地，审核可改写其状态 */
  let mineLazy = null;
  function mineCourses() {
    if (mineLazy) return mineLazy;
    let a = load(K.course, null);
    if (!a) {
      a = [{
        gid: 'C-009', src: 'teacher', t: '2026 版禁限带目录解读（送审）', lv: '通用', type: '法规', hour: 6,
        items: ['xrc-06', 'xrc-13'], kn: 'K211', hot: false, status: '审核中', teacher: '吴明', unit: '智慧航安教研中心',
        goal: '掌握 2026 版禁限带目录的调整项与现场处置口径', need: '无', pass: 80, cls: '',
        way: '线上视频 + 判图实训', created: today(), subscribers: 0, syl: null
      }];
      save(K.course, a);
    }
    mineLazy = a; return a;
  }
  function courses(opt) {
    opt = opt || {};
    const mine = mineCourses().map(c => Object.assign({ src: 'teacher', pass: 80, need: '无' }, c));
    let arr = builtins().concat(mine);
    if (opt.status) arr = arr.filter(c => c.status === opt.status);
    arr.forEach(c => { c.pr = progressOf(c); });
    return arr;
  }
  function learnable() { return courses().filter(c => c.status === '已发布'); }
  function find(gid) { return courses().find(c => c.gid === gid); }
  /* 课程对外展示的两份状态：
     审核状态 —— 审批流转：未提交 / 审核中 / 已通过 / 未通过
     发布状态 —— 是否对外可见：未发布 / 已发布 / 已下线
     课程本身只存一个 status，两份状态由它派生，课程清单按这两列展示。 */
  const AUDIT_OF = { 草稿: '未提交', 审核中: '审核中', 已发布: '已通过', 已下线: '已通过', 未通过: '未通过', 驳回待改: '未通过' };
  const PUB_OF = { 已发布: '已发布', 已下线: '已下线' };
  const AUDIT_CLS = { 审核中: 'tag-amber', 已通过: 'tag-green', 未通过: 'tag-red' };
  const PUB_CLS = { 已发布: 'tag-green' };
  function auditStatus(c) {
    const t = AUDIT_OF[(c || {}).status] || '未提交';
    return { t: t, cls: AUDIT_CLS[t] || 'tag-gray' };
  }
  /* 合并状态：把上面两份派生结果合成一个，课程清单不再分开两列展示 */
  const COS_OF = {
    草稿: '编制中', 审核中: '审核中',
    已发布: '已发布', 已下线: '已发布',
    未通过: '审核不通过', 驳回待改: '审核不通过'
  };
  const COS_CLS = { 编制中: 'tag-gray', 审核中: 'tag-amber', 已发布: 'tag-green', 审核不通过: 'tag-red' };
  function courseStatus(c) {
    const t = COS_OF[(c || {}).status] || '编制中';
    return { t: t, cls: COS_CLS[t] || 'tag-gray' };
  }
  function pubStatus(c) {
    const t = PUB_OF[(c || {}).status] || '未发布';
    return { t: t, cls: PUB_CLS[t] || 'tag-gray' };
  }
  function addCourse(o) {
    const list = mineCourses();
    const c = {
      gid: uid('CO'), src: 'teacher', t: o.t, lv: o.lv || '中级', type: o.type || '图像',
      hour: +(o.hour || 6), items: o.items || [], kn: o.kn || '', hot: false,
      status: o.status || '草稿', teacher: (DB.me && DB.me.name) || '当前教员', unit: '智慧航安教研中心',
      goal: o.goal || '完成课程目标并通过结课测验', need: o.need || '无',
      intro: o.intro || '', cover: o.cover || '',
      pass: o.pass || 80, cls: o.cls || '', way: o.way || '线上视频 + 判图实训',
      created: today(), subscribers: 0, syl: o.syl || null
    };
    list.unshift(c); save(K.course, list); return c;
  }
  function patchCourse(gid, patch) {
    if (patch == null) return null;
    const list = mineCourses();
    const c = list.find(x => x.gid === gid);
    if (c) Object.assign(c, patch);
    save(K.course, list);
    return c;
  }
  function removeCourse(gid) { mineLazy = null; save(K.course, mineCourses().filter(c => c.gid !== gid)); }

  /* ---------- 教学大纲：课程 → 模块 → 小节 ---------- */
  const SYL = {
    '图像': [
      { t: '模块一 · 判读基础', ls: [['伪彩色规则与物质分类', 480], ['密度、厚度与轮廓三看法', 420]] },
      { t: '模块二 · 典型样品', ls: [['典型样品逐件演示讲解', 600], ['双视角对照与遮挡处理', 540], ['易混样品对比辨析', 420]] },
      { t: '模块三 · 实战复盘', ls: [['场景化批量判图演练', 540], ['错题复盘与要点总结', 360]] }
    ],
    '法规': [
      { t: '模块一 · 法规条文', ls: [['适用范围与法律依据', 600], ['禁限带目录逐条解读', 720]] },
      { t: '模块二 · 案例与规范', ls: [['典型处罚案例解析', 600], ['职业道德与服务规范', 480]] },
      { t: '模块三 · 合规测验', ls: [['合规要点串讲', 420], ['章节测验（20 题）', 600]] }
    ],
    '实操': [
      { t: '模块一 · 站位手法', ls: [['检查站位与手法分解', 600], ['重点部位不漏检要点', 480]] },
      { t: '模块二 · 流程处置', ls: [['标准流程演示（视频）', 660], ['开包检查与物品复位', 540], ['应急处置与上报流程', 420]] },
      { t: '模块三 · 模拟考核', ls: [['模拟实操考核要点讲评', 480]] }
    ]
  };
  /* 返回 [{ i, t, ls:[{ i, key, t, sec, dur, kind, media }] }] */
  function syllabus(c) {
    const ovr = load(K.sylOvr, {});
    if (ovr[c.gid] && ovr[c.gid].length) return ovr[c.gid];
    if (c.syl && c.syl.length) return c.syl;
    const tpl = SYL[c.type] || SYL['图像'];
    return tpl.map((m, mi) => ({
      i: mi, t: m.t,
      ls: m.ls.map((l, li) => ({
        i: li, key: 'm' + mi + '-' + li, t: l[0], sec: l[1], dur: Math.round(l[1] / 60) + ' min',
        kind: (c.type === '实操' && mi < 2) ? '演示' : (c.type === '法规' ? '讲授' : '视频')
      }))
    }));
  }
  function flatLessons(c) {
    const out = [];
    syllabus(c).forEach(m => m.ls.forEach(l => out.push(Object.assign({ m: m.i, mod: m.t }, l))));
    return out;
  }
  function totalSec(c) { return flatLessons(c).reduce((a, l) => a + l.sec, 0); }
  function lessonsOf(c) { return flatLessons(c); }

  /* 课时库：把各课程大纲里的小节汇总去重，供「创建课程」时挑课时组大纲。
     同一个课时名 + 时长只留一条（平台课程与自建课程常常套用同一套示范大纲）。 */
  function lessonPool() {
    const seen = {}, out = [];
    courses().forEach(c => {
      flatLessons(c).forEach(l => {
        const key = l.t + '|' + (l.sec || 0);
        if (seen[key]) return;
        seen[key] = 1;
        out.push({
          t: l.t, sec: l.sec || 0,
          dur: l.dur || Math.round((l.sec || 0) / 60) + ' min',
          kind: l.kind || '视频', from: c.t, ctype: c.type || '图像',
          kn: c.kn || '', matId: l.matId || '', has: hasMedia(l)
        });
      });
    });
    return out;
  }

  /* ---------- 课件素材：教员上传什么格式，学员端就呈现什么 ---------- */
  const MEDIA = {
    video: { t: '视频', icon: '视频', ext: 'MP4 / MOV / WEBM', accept: 'video/*' },
    pdf: { t: '文件', icon: '文件', ext: 'PDF / PPT', accept: '.pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation' },
    image: { t: '图片', icon: '图片', ext: 'JPG / PNG / WEBP', accept: 'image/*' },
    text: { t: '文案', icon: '文案', ext: '图文讲义 / 纯文本', accept: '' }
  };
  function mediaMeta(t) { return MEDIA[t] || MEDIA.video; }
  /* 素材库懒加载：课件 base64 只在素材库中存一份，课程大纲里只留 matId 引用，
     避免同一份文件存两遍把 localStorage 撑满（撑满后所有页面都写不进数据）。 */
  let matLazy = null, matLazyAt = 0;
  function matLazyFind(gid) {
    const t = Date.now();
    if (!matLazy || t - matLazyAt > 800) { matLazy = materials(); matLazyAt = t; }
    return matLazy.find(m => m.gid === gid) || null;
  }
  function mediaOf(l) {
    const m = (l && l.media) || null;
    if (!m || !m.type) return { type: 'video', name: '', url: '', data: '', content: '', size: 0 };
    if (m.matId && !m.data) {
      const mat = matLazyFind(m.matId);
      if (mat) return Object.assign({}, m, {
        data: mat.data || '', url: m.url || mat.url || '',
        name: m.name || mat.name, content: m.content || mat.content, size: m.size || mat.size
      });
    }
    return m;
  }
  function hasMedia(l) {
    const m = mediaOf(l);
    return !!(m.data || m.url || (m.type === 'text' && m.content && m.content.trim()));
  }
  /* 保存大纲（自建课程写回课程表，平台课程写入覆盖表） */
  function saveSyl(gid, syl) {
    const c = find(gid);
    if (c && c.src === 'teacher') return patchCourse(gid, { syl });
    const m = load(K.sylOvr, {});
    m[gid] = syl;
    return save(K.sylOvr, m);
  }
  function setMedia(gid, key, media) {
    const c = find(gid);
    if (!c) return false;
    const syl = JSON.parse(JSON.stringify(syllabus(c)));
    let hit = false;
    syl.forEach(mod => mod.ls.forEach(l => {
      if (l.key === key) {
        l.media = media;
        l.kind = media && media.type ? mediaMeta(media.type).t : l.kind;
        hit = true;
      }
    }));
    if (!hit) return false;
    saveSyl(gid, syl);
    return true;
  }

  /* 模块级课件：模块本身也能挂一份课件（模块导学 / 讲义之类），与小节的课件互不覆盖。
     空模块允许存在——先建模块、后往里排小节，删小节不该把空模块一起抹掉。 */
  function modMediaOf(m) { return mediaOf({ media: (m && m.media) || null }); }
  function modHasMedia(m) { return hasMedia({ media: (m && m.media) || null }); }
  function setModMedia(gid, mi, media) {
    const c = find(gid);
    if (!c) return false;
    const syl = JSON.parse(JSON.stringify(syllabus(c)));
    if (!syl[mi]) return false;
    syl[mi].media = media;
    saveSyl(gid, syl);
    return true;
  }
  /* 从课件库引用到模块：只存 matId，素材本体仍在库里，不重复存一份 base64 */
  function useMatOnMod(gid, mi, matId) {
    const mat = findMat(matId);
    if (!mat) return false;
    return setModMedia(gid, mi, {
      type: mat.type, matId: mat.gid, name: mat.name || '', url: mat.url || '',
      data: '', content: '', size: 0
    });
  }

  /* ---------- 课件素材库：教员先上传素材，再在课程大纲中引用 ---------- */
  function seedMat() {
    return [
      {
        gid: 'M-001', t: 'X 光伪彩成像原理讲解', type: 'video', items: ['lighter', 'bottle'], mins: 8,
        name: '伪彩成像原理.mp4', url: 'https://demo.example.com/media/pseudo-color.mp4', data: '', content: '', size: 0,
        desc: '橙 = 有机物、绿 = 混合物、蓝 = 金属、深蓝 = 高密度厚重；含成像原理与判读顺序。',
        by: '吴明', created: '2026-09-20 10:15:22', status: '已发布'
      },
      {
        gid: 'M-002', t: '火种类典型样品图集', type: 'pdf', items: ['lighter'], mins: 12,
        name: '火种类典型样品图集.pdf', url: 'https://demo.example.com/media/lighter-atlas.pdf', data: '', content: '', size: 0,
        desc: '含金属外壳伪装打火机、管状化妆品对照共 42 页。',
        by: '冯凯', created: '2026-09-22 15:40:08', status: '审核中'
      },
      {
        gid: 'M-003', t: 'X 光图 vs 实物对照示意图', type: 'image', items: ['knife'], mins: 5,
        name: 'xray-vs-photo.png', url: 'https://demo.example.com/media/xray-vs-photo.png', data: '', content: '', size: 0,
        desc: '双视角 X 光图与实物照片对照，用于建立图像↔实物映射。',
        by: '吴明', created: '2026-09-25 09:05:47'
      },
      {
        gid: 'M-004', t: '刀具类判读要点讲义', type: 'text', items: ['knife'], mins: 10,
        name: '刀具判读要点', url: '', data: '', size: 0,
        content: '一、常见形态：折叠刀、美工刀、陶瓷刀、带刃工具。\n二、判读顺序：先整体扫描定位高密度边界，再判断是否闭合刀刃较长聚类。\n三、易混：金属发夹、带金属边框的眼镜盒，注意长径比与把手连续性。\n四、处置：可疑必开包复检，判定违禁按规定上报并留存图像。',
        by: '李慕辰', created: '2026-09-28 09:26:41'
      }
    ];
  }
  /* 已有数据的兼容修正：旧记录创建时间只有日期，补上时分秒；
     演示数据第一条原本挂在「孙主任」名下，改到「李慕辰」。
     两条都按内容判断、改完即不再匹配，故反复加载也只执行一次。 */
  function fixMats(l) {
    let ch = false;
    l.forEach(m => {
      if (m.created && String(m.created).length <= 10) { m.created = m.created + ' 09:00:00'; ch = true; }
    });
    const first = l.find(m => m.t === '刀具类判读要点讲义' && m.by === '孙主任');
    if (first) { first.by = '李慕辰'; ch = true; }
    return ch;
  }
  function materials() {
    let l = load(K.mat, null);
    if (!l) { l = seedMat(); save(K.mat, l); }
    else if (fixMats(l)) save(K.mat, l);
    return l;
  }
  function findMat(id) { return materials().find(m => m.gid === id); }
  function addMat(o) {
    const l = materials();
    const m = {
      gid: uid('M'), t: o.t, type: o.type || 'video', items: o.items || [], kn: o.kn || '', mins: +o.mins || 10,
      name: o.name || '', url: o.url || '', data: o.data || '', content: o.content || '',
      size: o.size || 0, desc: o.desc || '', by: (DB.me && DB.me.name) || '吴明', created: stamp(),
      /* 一个课件可含多种类型的内容条目：{ type, title, name, data, content, dub, size } */
      entries: o.entries || [],
      /* 新建课件先进「编制中」（草稿，尚未提交）；点「提交审核」后流转到「审核中」，
         由单位管理员通过后对外发布 */
      status: o.status || '编制中', reason: ''
    };
    l.unshift(m); matLazy = null; save(K.mat, l); return m;
  }
  function patchMat(id, patch) {
    const l = materials(); const m = l.find(x => x.gid === id);
    if (m) Object.assign(m, patch);
    matLazy = null; save(K.mat, l); return m;
  }
  function removeMat(id) { matLazy = null; save(K.mat, materials().filter(m => m.gid !== id)); }
  /* 就地更新课件字段并写回本地：编辑课件时按状态只改允许改的部分。
     注意顺序：必须先拿到缓存数组 -> 改 -> 保存这个数组 -> 最后清缓存。
     若在 matLazy=null 之后再调 materials()，会重新从本地存储读取，把本次修改丢掉。 */
  function updateMat(id, patch) {
    const l = materials();
    const m = l.find(x => x.gid === id);
    if (!m) return null;
    Object.assign(m, patch || {});
    save(K.mat, l);
    matLazy = null;
    return m;
  }
  /* 素材被哪些课程的哪些小节引用 */
  function matUsage(id) {
    const out = [];
    courses().forEach(c => syllabus(c).forEach(mod => mod.ls.forEach(l => {
      if (l.media && l.media.matId === id) out.push({ gid: c.gid, course: c.t, key: l.key, lesson: l.t });
    })));
    return out;
  }
  /* 把素材内容落到某一节的课件上 */
  function useMat(gid, key, matId) {
    const m = findMat(matId);
    if (!m) return false;
    return setMedia(gid, key, {
      type: m.type, name: m.name || m.t, url: m.url || '', data: m.data || '',
      content: m.content || '', size: m.size || 0, matId: m.gid
    });
  }

  /* ---------- 班级公告 ---------- */
  function clsNotices(gid) {
    return load(K.news, []).filter(n => !gid || n.cls === gid);
  }
  function addNotice(o) {
    const l = load(K.news, []);
    const n = { gid: uid('NT'), cls: o.cls || '', title: o.title, body: o.body || '', by: (DB.me && DB.me.name) || '吴明', at: now() };
    l.unshift(n); save(K.news, l); return n;
  }

  /* ---------- 班级 ↔ 课程 关联（学员端以培训班为维度） ---------- */
  function clsCourses(cls) { return (cls.courseIds || []).map(id => find(id)).filter(Boolean); }

  /* ---------- 培训班成绩权重（文档第七章第 4 节）----------
     原逻辑是「培训班成绩＝所含课程成绩的平均值」，现改为按课程权重加权。
     权重在培训班负责人添加课程时设置，保存在 cls.cw = { 课程 gid: 百分比 }。 */
  function clsWeights(cls) {
    const cs = clsCourses(cls);
    if (!cs.length) return [];
    const cw = cls.cw || {};
    const set = cs.some(c => cw[c.gid] != null);
    const each = Math.round(100 / cs.length * 10) / 10;
    return cs.map(c => ({ id: c.gid, t: c.t, w: set ? +(cw[c.gid] || 0) : each, auto: !set }));
  }
  function clsWeightSum(cls) {
    return Math.round(clsWeights(cls).reduce((a, b) => a + b.w, 0) * 10) / 10;
  }
  /* 单条记录的综合分：可用的理论 / 图像 / 实操合计取平均，全缺则返回 null */
  function logScore(r) {
    const vs = [];
    [r.theory, r.image].forEach(v => { if (v !== '' && v != null) vs.push(+v); });
    const op = opTotal(topLevel(r.staffId), r);
    if (op != null) vs.push(op);
    return vs.length ? Math.round(vs.reduce((a, b) => a + b, 0) / vs.length * 10) / 10 : null;
  }
  /* 课程综合平均分：该课程所有培训记录的综合分均值 */
  function courseScore(title) {
    const rs = trainRec.all().filter(x => x.course === title);
    const vs = rs.map(logScore).filter(v => v != null);
    return vs.length ? Math.round(vs.reduce((a, b) => a + b, 0) / vs.length * 10) / 10 : null;
  }
  /* 培训班加权成绩＝Σ(课程综合平均分 × 权重) ÷ Σ已知权重；
     权重只设了一部分时按已知权重折算，未取到成绩的课程数记在 miss 里供页面提示 */
  function clsScore(cls) {
    const wg = clsWeights(cls);
    let sum = 0, wsum = 0, miss = 0;
    wg.forEach(w => {
      const s = courseScore(w.t);
      if (s == null) { miss++; return; }
      sum += s * w.w; wsum += w.w;
    });
    return { score: wsum ? Math.round(sum / wsum * 10) / 10 : null, miss: miss, wsum: wsum,
      weights: wg };
  }
  function courseCls(gid) { return classes().filter(c => (c.courseIds || []).indexOf(gid) >= 0); }
  /* 学员在某个班级中的学习情况（自己的一行 + 班级均值） */
  function myClsStat(cls) {
    const me = (DB.me && DB.me.name) || '李慕辰';
    const p = classProgress(cls);
    const mine = p.list.find(s => s.name === me) || null;
    const cs = clsCourses(cls);
    const avgPr = cs.length ? Math.round(cs.reduce((a, c) => a + c.pr, 0) / cs.length) : 0;
    const done = cs.filter(c => c.pr === 100).length;
    return { avg: p.avg, mine: mine, courses: cs, courseAvg: avgPr, done: done, total: cs.length, members: (cls.students || []).length };
  }

  /* ---------- 进度 / 学时 / 流水 ---------- */
  function doneMap() { return load(K.done, {}); }
  function doneOf(gid) { return doneMap()[gid] || []; }
  function isDone(gid, key) { return doneOf(gid).indexOf(key) >= 0; }
  function markDone(gid, key) {
    const m = doneMap(); const arr = m[gid] || [];
    if (arr.indexOf(key) < 0) arr.push(key);
    m[gid] = arr; save(K.done, m); syncProgress(gid);
    return m;
  }
  function unDone(gid, key) {
    const m = doneMap(); m[gid] = (m[gid] || []).filter(x => x !== key);
    save(K.done, m); syncProgress(gid); return m;
  }
  function progressOf(c) {
    const all = flatLessons(c);
    if (!all.length) return 0;
    return Math.round(doneOf(c.gid).length / all.length * 100);
  }
  function syncProgress(gid) {
    const c = find(gid); if (!c) return 0;
    const p = progressOf(c); c.pr = p;
    const map = load(K.prog, {}); map[gid] = p; save(K.prog, map);
    if (c.src === 'sys' && DB.courses) {
      const b = DB.courses.find(x => x.id === c.id); if (b) b.pr = p;
    }
    return p;
  }
  function hours() { return +(localStorage.getItem(K.hour) || 0); }
  function addHours(n) {
    const v = +(localStorage.getItem(K.hour) || 0) + n;
    try { localStorage.setItem(K.hour, String(Math.round(v * 100) / 100)); } catch (e) { storeBroken(e); }
    return v;
  }
  function pushLog(gid, txt) {
    const l = load(K.log, []);
    l.unshift({ gid, ch: txt, t: now() });
    save(K.log, l.slice(0, 40));
  }
  function learnLog(gid) { return load(K.log, []).filter(l => !gid || l.gid === gid); }

  /* ---------- 有效观看率（防拖拽） ---------- */
  function watchMap() { return load(K.watch, {}); }
  function setWatch(gid, key, p) {
    const m = watchMap(); const cur = (m[gid] && m[gid][key]) || 0;
    const map = m[gid] || {}; map[key] = Math.max(cur, Math.min(100, Math.round(p)));
    m[gid] = map; save(K.watch, m); return map[key];
  }
  function watchOf(gid, key) { const m = watchMap(); return (m[gid] && m[gid][key]) || 0; }

  /* ---------- 上次学习位置（供「继续学习」接上次内容） ---------- */
  function lastLearn() { return load(K.last, null); }
  function setLast(gid, key, cls) { return save(K.last, { gid: gid, key: key, cls: cls || '', t: now() }); }

  /* 题库判读归类题用到的违禁品类别（题库 / 组卷共用） */
  const CASE_KINDS = ['无违禁品', '火种', '锐器', '弹药'];

  function wrongList() { return load(K.wrong, []); }
  function addWrong(w) {
    const l = load(K.wrong, []);
    l.unshift(Object.assign({ t: now() }, w));
    save(K.wrong, l.slice(0, 60));
  }

  /* ---------- 学习笔记 / 提问答疑 ---------- */
  function notes(gid) { return load(K.note, []).filter(n => !gid || n.gid === gid); }
  function addNote(gid, lesson, txt) {
    const l = load(K.note, []);
    l.unshift({ id: uid('N'), gid: gid, lesson: lesson, txt: txt, t: now() });
    save(K.note, l); return l[0];
  }
  function delNote(id) { save(K.note, load(K.note, []).filter(n => n.id !== id)); }
  function qas(opt) {
    opt = opt || {};
    return load(K.qa, []).filter(q => (opt.onlyMe ? q.by === ((DB.me && DB.me.name) || '李慕辰') : true));
  }
  function addQa(o) {
    const l = load(K.qa, []);
    l.unshift({ id: uid('Q'), gid: o.gid, lesson: o.lesson || '', q: o.q, by: (DB.me && DB.me.name) || '李慕辰', t: now(), a: '', at: '' });
    save(K.qa, l); return l[0];
  }
  function answerQa(id, txt) {
    const l = load(K.qa, []);
    const q = l.find(x => x.id === id);
    if (q) { q.a = txt; q.at = now(); q.by2 = (DB.me && DB.me.name) || '教员'; }
    save(K.qa, l); return q;
  }
  function delQa(id) { save(K.qa, load(K.qa, []).filter(q => q.id !== id)); }

  /* ---------- 课程评价 / 结课 ---------- */
  function reviews(gid) { return load(K.review, []).filter(r => !gid || r.gid === gid); }
  function addReview(gid, score, txt) {
    const l = load(K.review, []);
    l.unshift({ gid: gid, score: +score, txt: txt, by: (DB.me && DB.me.name) || '李慕辰', t: now() });
    save(K.review, l); return l[0];
  }
  function finish(gid) {
    const c = find(gid); if (!c) return null;
    const l = load(K.finish, []);
    if (l.some(x => x.gid === gid)) return null;
    const rec = { gid: gid, t: c.t, hour: c.hour, date: today() };
    l.unshift(rec); save(K.finish, l);
    addHours(c.hour);
    return rec;
  }
  function finishList() { return load(K.finish, []); }

  /* ---------- 培训班（教员创建 / 学员归属） ---------- */
  function seedClasses() {
    const people = (DB.org && DB.org.members_) ? DB.org.members_.map(m => ({ name: m.n, post: m.p, sex: m.sx, idcard: m.idc, tel: m.tel })) : [];
    const pick = (a, b) => people.slice(a, b);
    return [
      {
        gid: 'CL-2026-01', name: '新员工取证培训（第 12 期）', type: '安检员',
        start: '2026-09-01', end: '2026-10-30', plan: 30, teacher: '吴明',
        room: '教研中心 A3 机房', mode: '面授 + 线上', status: '进行中',
        courseIds: ['C-001', 'C-006', 'C-007'], note: '含理论 40 学时 + 实操带教',
        students: pick(0, 6)
      },
      {
        gid: 'CL-2026-02', name: '2026 秋季 · 图像判读提高班', type: '高级安检员',
        start: '2026-09-15', end: '2026-12-15', plan: 48, teacher: '冯凯',
        room: '在线直播间 + 判图练习', mode: '线上直播', status: '进行中',
        courseIds: ['C-002', 'C-004', 'C-005'], note: '每周三 14:00 直播，课后 20 图训练',
        students: people.length > 3 ? [people[0], people[2], people[3], people[4]] : []
      },
      {
        gid: 'CL-2026-03', name: '班组长管理能力复训班', type: '指挥员',
        start: '2026-08-01', end: '2026-09-20', plan: 24, teacher: '孙主任',
        room: '安检站培训教室', mode: '面授', status: '已结业',
        courseIds: ['C-006'], note: '已结项，成绩已归档',
        students: people.slice(0, 4)
      }
    ];
  }
  function classes() {
    let list = load(K.cls, null);
    if (!list || !list.length) { list = seedClasses(); save(K.cls, list); }
    return list;
  }
  function findCls(gid) { return classes().find(c => c.gid === gid); }
  function addCls(o) {
    const list = classes();
    const c = {
      gid: uid('CL'), name: o.name, type: o.type || CLS_TYPE_DEF[0],
      start: o.start || today(), end: o.end || '', plan: +(o.plan || 30),
      /* 适用范围三级树的叶子 id：培训班的必填项，这里显式列出否则会被丢掉 */
      scopeId: o.scopeId || '',
      /* 课程成绩权重：{ 课程 gid: 百分比 }，建班时设置；未设置时按课程数均分 */
      cw: o.cw || {},
      teacher: (DB.me && DB.me.name) || '吴明', room: o.room || '待安排',
      mode: o.mode || '面授 + 线上', status: '招生中', courseIds: o.courseIds || [],
      note: o.note || '', students: [],
      /* 所属培训计划：开班时选择，计划页按它汇总「计划 vs 实际」 */
      planId: o.planId || ''
    };
    list.unshift(c); save(K.cls, list); return c;
  }
  function patchCls(gid, patch) {
    const list = classes();
    const c = list.find(x => x.gid === gid);
    if (c) Object.assign(c, patch);
    save(K.cls, list); return c;
  }
  /* ---------- 培训计划（plan.html） ----------
     培训班只记录「已经开了什么班」，没有计划侧数据就谈不上完成度（此前只能把已开班数当计划数）。
     培训计划补的是另一半：计划开几班 / 多少学时 / 培训多少人；开班时挂到计划下，两边才能对比。
     文档要求：年度培训计划由培训管理部门编制、单位负责人审批后下发执行。 */
  const PLAN_KINDS = ['取证培训', '复训', '专项培训', '应急演练'];
  const PLAN_STATUS = ['草稿', '待审批', '已下发', '进行中', '已完成'];
  /* 状态流转：每个状态能走到哪、按钮叫什么 */
  const PLAN_NEXT = {
    '草稿': [{ t: '提交审批', s: '待审批' }],
    '待审批': [{ t: '审批通过', s: '已下发' }, { t: '驳回', s: '草稿' }],
    '已下发': [{ t: '启动执行', s: '进行中' }],
    '进行中': [{ t: '结项', s: '已完成' }],
    '已完成': []
  };
  const pctN = (a, b) => (b ? Math.round(a / b * 1000) / 10 : 0);

  function plans() {
    let list = load(K.plan, null);
    if (!list || !list.length) { list = seedPlans(); save(K.plan, list); }
    return list;
  }
  function findPlan(gid) { return plans().filter(p => p.gid === gid)[0] || null; }
  function addPlan(o) {
    const list = plans();
    const p = {
      gid: uid('PL'),
      year: +(o.year || new Date().getFullYear()),
      name: String(o.name || '').trim() || '未命名培训计划',
      kind: PLAN_KINDS.indexOf(o.kind) >= 0 ? o.kind : PLAN_KINDS[0],
      scope: String(o.scope || '全单位'),
      owner: String(o.owner || meName()),
      planCls: Math.max(0, +o.planCls || 0),
      planHour: Math.max(0, +o.planHour || 0),
      planHead: Math.max(0, +o.planHead || 0),
      start: o.start || '', end: o.end || '',
      status: PLAN_STATUS.indexOf(o.status) >= 0 ? o.status : '草稿',
      note: o.note || '', createdAt: today()
    };
    list.unshift(p); save(K.plan, list); return p;
  }
  function patchPlan(gid, patch) {
    const list = plans();
    const p = list.filter(x => x.gid === gid)[0];
    if (p) Object.assign(p, patch);
    save(K.plan, list); return p;
  }
  function removePlan(gid) {
    save(K.plan, plans().filter(x => x.gid !== gid));
    /* 计划删掉后，挂着它的培训班不能继续指向一个空计划 */
    const cs = classes();
    let hit = false;
    cs.forEach(c => { if (c.planId === gid) { c.planId = ''; hit = true; } });
    if (hit) save(K.cls, cs);
    return true;
  }
  /* 挂在这个计划下的培训班 */
  function planCls(gid) { return classes().filter(c => c.planId === gid); }

  /* 计划 vs 实际。学时口径与 statOf 里「培训班完成情况」保持一致：
     计划学时＝班内课程学时合计，已完成＝按班级平均进度折算；人数取学员去重 */
  function planProgress(p) {
    const cs = planCls(p.gid);
    let hour = 0, doneHour = 0, head = 0;
    cs.forEach(c => {
      const ph = (clsCourses(c) || []).reduce((a, x) => a + (+x.hour || 0), 0);
      const pg = (classProgress(c) || {}).avg || 0;
      hour += ph; doneHour += ph * pg / 100;
      head += (c.students || []).length;   /* 参训人次：同一人上多个班各计一次 */
    });
    hour = Math.round(hour * 10) / 10;
    doneHour = Math.round(doneHour * 10) / 10;
    const doneCls = cs.filter(c => c.status === '已结业').length;
    return {
      cls: cs.length, doneCls: doneCls, hour: hour, doneHour: doneHour, head: head,
      /* 开班完成度看「已经开了几班」，结业是另一件事，单独用 doneCls 展示 */
      clsRate: pctN(cs.length, p.planCls),
      hourRate: pctN(doneHour, p.planHour), headRate: pctN(head, p.planHead),
      list: cs
    };
  }
  /* 某年度全部计划汇总——「年度计划完成度」从这里出 */
  function planYear(year) {
    const list = plans().filter(p => String(p.year) === String(year));
    const sum = k => list.reduce((a, p) => a + (+p[k] || 0), 0);
    const cs = [], seenCls = {};
    list.forEach(p => planCls(p.gid).forEach(c => {
      if (!seenCls[c.gid]) { seenCls[c.gid] = 1; cs.push(c); }   /* 按 gid 去重：不同计划可能挂同一个班 */
    }));
    let hour = 0, doneHour = 0, head = 0;
    cs.forEach(c => {
      const ph = (clsCourses(c) || []).reduce((a, x) => a + (+x.hour || 0), 0);
      const pg = (classProgress(c) || {}).avg || 0;
      hour += ph; doneHour += ph * pg / 100;
      head += (c.students || []).length;
    });
    hour = Math.round(hour * 10) / 10;
    doneHour = Math.round(doneHour * 10) / 10;
    const doneCls = cs.filter(c => c.status === '已结业').length;
    return {
      year: year, plans: list, count: list.length,
      planCls: sum('planCls'), planHour: sum('planHour'), planHead: sum('planHead'),
      cls: cs.length, doneCls: doneCls, hour: hour, doneHour: doneHour, head: head,
      clsRate: pctN(cs.length, sum('planCls')),
      hourRate: pctN(doneHour, sum('planHour')),
      headRate: pctN(head, sum('planHead'))
    };
  }
  /* 首次进入时铺几条当年计划；同时把当年已有的培训班挂到年度复训计划上，
     否则新模块只有计划没有实际，看不出对比。注意这里不能调 addPlan（会递归回 plans()） */
  function seedPlans() {
    const y = new Date().getFullYear();
    const list = [
      { year: y, name: y + ' 年度安检员复训计划', kind: '复训', scope: '全单位', owner: '吴明',
        planCls: 3, planHour: 40, planHead: 10, start: y + '-01-01', end: y + '-12-31',
        status: '进行中', note: '按民用航空安全检查从业人员培训管理规定组织年度复训' },
      { year: y, name: y + ' 年新员工取证培训计划', kind: '取证培训', scope: '旅检一大队', owner: '冯凯',
        planCls: 2, planHour: 40, planHead: 6, start: y + '-03-01', end: y + '-11-30',
        status: '已下发', note: '新入职安检员五级取证，含理论 / 实操 / 跟岗三段' },
      { year: y, name: y + ' 年度危险品运输知识培训', kind: '专项培训', scope: '货检中队', owner: '郑丽',
        planCls: 1, planHour: 24, planHead: 4, start: y + '-06-01', end: y + '-09-30',
        status: '草稿', note: '危险品初训与定期复训，取证后方可上岗' }
    /* uid() 取毫秒后 6 位，同一批生成会撞号，这里用序号区分 */
    ].map((o, i) => Object.assign({ gid: uid('PL' + (i + 1)), createdAt: today() }, o));

    const of = k => (list.filter(x => x.kind === k)[0] || {}).gid;
    const guess = c => /取证/.test(c.name || '') ? of('取证培训')
      : /复训/.test(c.name || '') ? of('复训') : of('专项培训');
    const cs = classes();
    let link = 0;
    cs.forEach(c => {
      if (yrOf(c.start) === String(y) && !c.planId) { c.planId = guess(c) || ''; link++; }
    });
    if (link) save(K.cls, cs);
    return list;
  }

  function removeCls(gid) { save(K.cls, classes().filter(c => c.gid !== gid)); }
  function addStudent(gid, s) {
    const list = classes(); const c = list.find(x => x.gid === gid);
    if (!c) return null;
    if (c.students.some(x => x.name === s.name)) return null;
    c.students.push({ name: s.name, post: s.post || '—', sex: s.sex || '', idcard: s.idcard || '', tel: s.tel || '' });
    save(K.cls, list); return c;
  }
  function removeStudent(gid, name) {
    const list = classes(); const c = list.find(x => x.gid === gid);
    if (c) c.students = c.students.filter(s => s.name !== name);
    save(K.cls, list); return c;
  }
  /* 当前学员所在班级 */
  function myClasses() {
    const me = (DB.me && DB.me.name) || '李慕辰';
    return classes().filter(c => c.students.some(s => s.name === me));
  }

  /* ============ 知识点三级目录（对应「知识点设定」，用于按规则组卷） ============ */
  const KNOW = [
    { id: 'K1', t: 'X 射线图像判读', ch: [
      { id: 'K11', t: '伪彩与物质分类', ch: [
        { id: 'K111', t: '有机物（橙色）' }, { id: 'K112', t: '混合物（绿色）' },
        { id: 'K113', t: '金属（蓝色）' }, { id: 'K114', t: '高密度 / 厚重（深蓝）' }] },
      { id: 'K12', t: '几何与轮廓判读', ch: [
        { id: 'K121', t: '长径比与厚度' }, { id: 'K122', t: '内部结构与空腔' }, { id: 'K123', t: '叠加与遮挡' }] },
      { id: 'K13', t: '典型物品图像特征', ch: [
        { id: 'K131', t: '火种类与易燃物' }, { id: 'K132', t: '刀具与工具' }, { id: 'K133', t: '枪支弹药' },
        { id: 'K134', t: '爆炸装置' }, { id: 'K135', t: '液体 / 粉末 / 气雾剂' }, { id: 'K136', t: '日常易混物品' }] }] },
    { id: 'K2', t: '安检法规与禁限带目录', ch: [
      { id: 'K21', t: '禁止携带物品', ch: [{ id: 'K211', t: '火种类' }, { id: 'K212', t: '管制器具' }, { id: 'K213', t: '枪支弹药与爆炸物' }] },
      { id: 'K22', t: '限制携带物品', ch: [{ id: 'K221', t: '锂电池与充电宝' }, { id: 'K222', t: '液态物品' }, { id: 'K223', t: '压力容器与气雾剂' }] },
      { id: 'K23', t: '携带方式与报批', ch: [{ id: 'K231', t: '随身与托运区别' }, { id: 'K232', t: '批准与报批流程' }] }] },
    { id: 'K3', t: '检查流程与处置', ch: [
      { id: 'K31', t: '判读流程', ch: [{ id: 'K311', t: '判图三看' }, { id: 'K312', t: '双人复核与交接' }] },
      { id: 'K32', t: '开包与人身检查', ch: [{ id: 'K321', t: '开包检查流程' }, { id: 'K322', t: '人身检查要点' }] },
      { id: 'K33', t: '应急处置', ch: [{ id: 'K331', t: '疑似爆炸装置' }, { id: 'K332', t: '上报与疏散隔离' }] }] },
    { id: 'K4', t: '设备操作与质量控制', ch: [
      { id: 'K41', t: '设备操作', ch: [{ id: 'K411', t: '开关机与安全联锁' }, { id: 'K412', t: '参数与图像模式' }] },
      { id: 'K42', t: '图像质量', ch: [{ id: 'K421', t: '常见伪影' }, { id: 'K422', t: '噪声与伪彩调节' }] }] }
  ];
  /* 课件 / 课程 / 查询条件里的「知识点分类」三级树。
     演示环境未配置分类数据，留空时界面只有占位项；按 [{ id, t, ch: [{ id, t, ch: [{ id, t }] }] }] 填入即可生效。 */
  const CATS = [];
  /* 自定义分类为空（演示数据没有另建一套）时回落到知识点目录，否则三级下拉会一个选项都没有 */
  function knCats() { return CATS.length ? CATS : KNOW; }
  function knowledge() { return KNOW; }
  function knFlat() {
    const out = [];
    const walk = tree => tree.forEach(a => a.ch.forEach(b => b.ch.forEach(c => out.push({ id: c.id, t: c.t, p1: a.t, p2: b.t }))));
    walk(KNOW); walk(CATS);
    return out;
  }
  function knName(id) {
    const f = knFlat().find(x => x.id === id);
    return f ? (f.p1 + ' / ' + f.p2 + ' / ' + f.t) : '';
  }
  /* 知识点分类三级联动：绑定三个下拉（[data-kn1/2/3]）。
     选了一级才能选二级、选了二级才能选三级，未解锁时下级置灰不可点。
     cur 为已有记录的三级分类 id（可选，用于回填）；src 为分类树（默认 knCats()）。 */
  function bindKn(root, cur, src) {
    const s1 = root && root.querySelector('[data-kn1]');
    if (!s1) return { value: () => '', label: () => '', text: () => '', reset: () => {} };
    const s2 = root.querySelector('[data-kn2]'), s3 = root.querySelector('[data-kn3]');
    const tree = Array.isArray(src) ? src : knCats();
    const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const o = (id, t) => '<option value="' + id + '">' + e(t) + '</option>';
    const PH = ['请选择一级分类', '请选择二级分类', '请选择三级分类'];
    const ph = () => { [s1, s2, s3].forEach(x => x.classList.toggle('ph', !x.value)); };
    /* 上级未选时下级置灰：一级 → 二级 → 三级逐级解锁 */
    const gate = () => { s2.disabled = !s1.value; s3.disabled = !s2.value; };
    const fill2 = () => {
      const a = tree.find(x => x.id === s1.value);
      s2.innerHTML = '<option value="">' + PH[1] + '</option>' + (a ? a.ch.map(b => o(b.id, b.t)).join('') : '');
      s3.innerHTML = '<option value="">' + PH[2] + '</option>';
    };
    const fill3 = () => {
      const a = tree.find(x => x.id === s1.value), b = a && a.ch.find(x => x.id === s2.value);
      s3.innerHTML = '<option value="">' + PH[2] + '</option>' + (b ? b.ch.map(c => o(c.id, c.t)).join('') : '');
    };
    s1.innerHTML = '<option value="">' + PH[0] + '</option>' + tree.map(a => o(a.id, a.t)).join('');
    s1.addEventListener('change', () => { fill2(); ph(); gate(); });
    s2.addEventListener('change', () => { fill3(); ph(); gate(); });
    s3.addEventListener('change', () => { ph(); gate(); });
    const pick = s => (s.value && s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : '');
    const reset = () => { s1.value = ''; fill2(); fill3(); ph(); gate(); };
    if (cur) {
      const a = tree.find(x => x.ch.some(b => b.ch.some(c => c.id === cur)));
      if (a) {
        s1.value = a.id; fill2();
        const b = a.ch.find(x => x.ch.some(c => c.id === cur));
        if (b) { s2.value = b.id; fill3(); s3.value = cur; }
      }
    }
    ph(); gate();
    return {
      value: () => s3.value || '',
      /* 已选到的最深一级的名字，用于列表筛选 */
      label: () => pick(s3) || pick(s2) || pick(s1),
      text: () => (s3.value ? knName(s3.value) : pick(s3) || pick(s2) || pick(s1)),
      reset: reset
    };
  }

  /* ============ 题库：判断题 / 单选题 / 多选题 / 连线题 / 配对题 ============ */
  const QTYPE = { judge: '判断题', single: '单选题', multi: '多选题', match: '连线题', pair: '配对题' };
  const QB_TEXT = [
    /* ---- 判断题 ---- */
    { id: 'J1', type: 'judge', kn: 'K111', lv: 1, imp: 3, prof: true, stem: 'X 射线伪彩图像中，橙色代表有机物（如炸药、塑料、食品等）。', ans: true, tip: '伪彩规则：橙=有机物，绿=混合物，蓝=金属，深蓝=高密度 / 厚重。' },
    { id: 'J2', type: 'judge', kn: 'K113', lv: 1, imp: 3, prof: true, stem: '图像中出现蓝色区域，即可判定存在违禁品并开包。', ans: false, tip: '蓝色只说明物质属金属类，钥匙、笔记本、伞骨都会呈蓝，需结合轮廓判断。' },
    { id: 'J3', type: 'judge', kn: 'K114', lv: 2, imp: 2, prof: false, stem: '深蓝色表示密度高或厚度大，并不等同于一定违禁。', ans: true, tip: '高密度日用品（水杯、工具）同样呈深蓝，必须结合几何形状综合判断。' },
    { id: 'J4', type: 'judge', kn: 'K311', lv: 1, imp: 3, prof: true, stem: '「判图三看」指看颜色、看轮廓、看位置。', ans: true, tip: '三看原则：颜色定物质类别、轮廓定物品类型、位置定摆放关系。' },
    { id: 'J5', type: 'judge', kn: 'K211', lv: 1, imp: 3, prof: true, stem: '打火机既不能随身携带，也不能放入托运行李。', ans: true, tip: '火种类属禁带物品，随身与托运均不允许，需自行处置或放弃。' },
    { id: 'J6', type: 'judge', kn: 'K221', lv: 2, imp: 3, prof: true, stem: '额定能量 100Wh 以下的锂电池充电宝可以随身携带，且不受任何限制条件约束。', ans: false, tip: '≤100Wh 可随身，但需标识清晰、防止短路，充电宝禁止托运。' },
    { id: 'J7', type: 'judge', kn: 'K222', lv: 1, imp: 2, prof: true, stem: '国内航班随身携带的液态化妆品，每件容器容积不得超过 100ml。', ans: true, tip: '单件≤100ml、总量≤1000ml，超量需托运。' },
    { id: 'J8', type: 'judge', kn: 'K231', lv: 2, imp: 2, prof: true, stem: '管制刀具禁止随身携带，但可作为行李托运。', ans: true, tip: '锐器类禁止随身，可以托运；但部分机械加工刀具托运亦有限制，需按目录执行。' },
    { id: 'J9', type: 'judge', kn: 'K331', lv: 3, imp: 3, prof: true, stem: '发现疑似爆炸装置时，可由现场安检员自行拆解确认。', ans: false, tip: '严禁自行处置，应立即上报、疏散隔离并移交公安机关处置。' },
    { id: 'J10', type: 'judge', kn: 'K321', lv: 2, imp: 2, prof: true, stem: '开包检查应当在旅客在场的情况下进行。', ans: true, tip: '开包须旅客在场、当面开启，检查后复述结论并记录。' },
    { id: 'J11', type: 'judge', kn: 'K312', lv: 2, imp: 3, prof: true, stem: '判图过程中出现疑点但通道排队的旅客较多时，可以先放行以保证通行效率。', ans: false, tip: '有疑点必查：应调整物品位置、要求复核或开包检查，不得以效率为由放行。' },
    /* ---- 单选题 ---- */
    { id: 'S1', type: 'single', kn: 'K112', lv: 1, imp: 3, prof: true, stem: '伪彩图像中，绿色通常代表哪类物质？', opts: ['有机物', '混合物', '金属', '高密度厚重金属'], ans: 1, tip: '橙=有机物，绿=混合物，蓝=金属，深蓝=高密度 / 厚重。' },
    { id: 'S2', type: 'single', kn: 'K121', lv: 3, imp: 3, prof: true, stem: '区分金属外壳伪装打火机与管状化妆品，最可靠的依据是？', opts: ['整体体积大小', '长径比与内部空腔结构', '在包内的摆放位置', '图像亮度'], ans: 1, tip: '打火机外壳致密且内部有燃油腔与点火装置，需看长径比与内部结构。' },
    { id: 'S3', type: 'single', kn: 'K123', lv: 2, imp: 2, prof: false, stem: '双视角（双通道）设备的主要作用是？', opts: ['提高通过率', '消除单视角下物品叠加造成的误判与漏检', '降低辐射剂量', '减少设备成本'], ans: 1, tip: '双视角可从两个方向成像，解决叠加遮挡带来的误判与漏检。' },
    { id: 'S4', type: 'single', kn: 'K221', lv: 1, imp: 3, prof: true, stem: '旅客随身携带锂电池的额定能量上限为？', opts: ['80Wh', '100Wh', '160Wh', '不限'], ans: 1, tip: '≤100Wh 可随身；100–160Wh 需航空公司批准且限带 2 块；充电宝禁止托运。' },
    { id: 'S5', type: 'single', kn: 'K232', lv: 3, imp: 2, prof: true, stem: '额定能量 100–160Wh 的备用锂电池应当如何处理？', opts: ['一律禁止运输', '经航空公司批准后方可携带且每人限带 2 块', '可直接随身携带不限量', '仅可托运'], ans: 1, tip: '100–160Wh 属需批准携带，限 2 块并要求做好防短路保护。' },
    { id: 'S6', type: 'single', kn: 'K322', lv: 2, imp: 3, prof: true, stem: '人身检查应当由谁实施？', opts: ['任意安检员', '与旅客同性别的安检员', '班组长', '由旅客自行触摸'], ans: 1, tip: '人身检查须由同性安检员实施，覆盖全身重点部位并尊重旅客隐私。' },
    { id: 'S7', type: 'single', kn: 'K332', lv: 3, imp: 3, prof: true, stem: '发现疑似爆炸装置后的第一步应当是？', opts: ['自行拆解', '启动应急预案并上报、疏散隔离', '让旅客继续通过', '关闭设备断电即可'], ans: 1, tip: '立即上报、疏散隔离、维持现场，移交专业力量处置。' },
    { id: 'S8', type: 'single', kn: 'K411', lv: 2, imp: 2, prof: false, stem: '开机生产前首先应当确认？', opts: ['传送带速度已调到最高', '安全联锁、急停与射线防护正常', '显示器亮度', '旅客排队情况'], ans: 1, tip: '射线类设备开机前必须确认安全联锁、急停与警示装置完好。' },
    { id: 'S9', type: 'single', kn: 'K412', lv: 2, imp: 1, prof: false, stem: '图像难判时可切换的处理模式是？', opts: ['灰度模式', '增强模式 / 伪彩模式', '反向色模式', '透视模式'], ans: 1, tip: '增强模式提升色彩饱和度与边界对比，帮助辨识低密度有机物轮廓。' },
    { id: 'S10', type: 'single', kn: 'K421', lv: 2, imp: 1, prof: false, stem: '下列哪项不属于常见图像伪影来源？', opts: ['探测器噪声', '行李叠加造成的密度堆积', '传送带速度过快造成的拖影', '旅客姓名'], ans: 3, tip: '伪影来自设备与成像过程，与旅客身份信息无关。' },
    /* ---- 多选题 ---- */
    { id: 'M1', type: 'multi', kn: 'K311', lv: 1, imp: 3, prof: true, stem: '「判图三看」包括下列哪些内容？（多选）', opts: ['看颜色', '看轮廓', '看位置', '看旅客表情'], ans: [0, 1, 2], tip: '颜色定类别、轮廓定形状、位置定摆放，三者缺一不可。' },
    { id: 'M2', type: 'multi', kn: 'K213', lv: 2, imp: 3, prof: true, stem: '下列属于禁止随身携带的物品有？（多选）', opts: ['打火机', '匕首', '弹药', '折叠伞'], ans: [0, 1, 2], tip: '折叠伞属日常用品可携带；打火机禁带且禁托运，匕首禁随身可托运，弹药禁带。' },
    { id: 'M3', type: 'multi', kn: 'K221', lv: 2, imp: 3, prof: true, stem: '关于锂电池 / 充电宝的规定，正确的有？（多选）', opts: ['≤100Wh 可随身携带', '充电宝禁止托运', '100–160Wh 需航空公司批准', '数量不限'], ans: [0, 1, 2], tip: '数量与备案均有要求，超限必须报批，不得无限量携带。' },
    { id: 'M4', type: 'multi', kn: 'K332', lv: 3, imp: 3, prof: true, stem: '发现疑似爆炸物时应当？（多选）', opts: ['立即上报值班领导', '疏散并隔离现场', '移交公安机关', '自行拆解确认'], ans: [0, 1, 2], tip: '严禁自行拆解，处置权在专业力量。' },
    { id: 'M5', type: 'multi', kn: 'K113', lv: 2, imp: 2, prof: false, stem: '下列物品在图像中常呈蓝色的有？（多选）', opts: ['钥匙串', '折叠伞骨架', '不锈钢保温杯', '衣物织物'], ans: [0, 1, 2], tip: '衣物织物属有机物呈橙色，金属类呈蓝色。' },
    { id: 'M6', type: 'multi', kn: 'K422', lv: 2, imp: 2, prof: false, stem: '下列哪些操作有助于提高判读准确性？（多选）', opts: ['切换伪彩 / 增强模式', '使用双视角对照', '结合实物图对照', '调高传送带速度以缩短判图时间'], ans: [0, 1, 2], tip: '提高速度会降低判图时间，反而增加漏检风险。' },
    /* ---- 连线题（左右两列配对） ---- */
    { id: 'L1', type: 'match', kn: 'K111', lv: 1, imp: 3, prof: true, stem: '将伪彩颜色与其代表的物质类别连线。', tip: '橙=有机物，绿=混合物，蓝=金属，深蓝=高密度 / 厚重。',
      left: [{ k: 'l1', t: '橙色' }, { k: 'l2', t: '绿色' }, { k: 'l3', t: '蓝色' }, { k: 'l4', t: '深蓝色' }],
      right: [{ k: 'r1', t: '有机物' }, { k: 'r2', t: '混合物' }, { k: 'r3', t: '金属' }, { k: 'r4', t: '高密度 / 厚重' }],
      map: { l1: 'r1', l2: 'r2', l3: 'r3', l4: 'r4' } },
    { id: 'L2', type: 'match', kn: 'K21', lv: 2, imp: 3, prof: true, stem: '将物品与其携带规定连线。', tip: '禁带≠禁托运：火种类两头禁，锐器禁随身可托运，充电宝禁托运可随身。',
      left: [{ k: 'l1', t: '打火机' }, { k: 'l2', t: '匕首（管制刀具）' }, { k: 'l3', t: '充电宝 ≤100Wh' }, { k: 'l4', t: '超量液体' }],
      right: [{ k: 'r1', t: '随身与托运均禁止' }, { k: 'r2', t: '禁止随身，可托运' }, { k: 'r3', t: '可随身，禁止托运' }, { k: 'r4', t: '禁止随身，可托运' }],
      map: { l1: 'r1', l2: 'r2', l3: 'r3', l4: 'r4' } },
    { id: 'L3', type: 'match', kn: 'K33', lv: 2, imp: 3, prof: true, stem: '将处置环节与其对应要求连线。', tip: '流程顺序：发现可疑→停机复核；确认违禁→开包检查；疑似爆炸→疏散上报；移交→记录归档。',
      left: [{ k: 'l1', t: '发现可疑图像' }, { k: 'l2', t: '确认藏有违禁品' }, { k: 'l3', t: '疑似爆炸装置' }, { k: 'l4', t: '移交公安机关' }],
      right: [{ k: 'r1', t: '停机并要求复核 / 开复查', }, { k: 'r2', t: '旅客在场当面开包检查' }, { k: 'r3', t: '疏散隔离并逐级上报' }, { k: 'r4', t: '填写处置记录并归档' }],
      map: { l1: 'r1', l2: 'r2', l3: 'r3', l4: 'r4' } },
    { id: 'L4', type: 'match', kn: 'K41', lv: 1, imp: 1, prof: false, stem: '将设备部件与其用途连线。', tip: '射线源发射 X 射线，探测器接收并转换为图像信号，传送带输送行李，急停用于紧急断电。',
      left: [{ k: 'l1', t: 'X 射线源' }, { k: 'l2', t: '探测器阵列' }, { k: 'l3', t: '传送带' }, { k: 'l4', t: '急停按钮' }],
      right: [{ k: 'r1', t: '发射 X 射线' }, { k: 'r2', t: '接收射线并成像' }, { k: 'r3', t: '输送被检行李' }, { k: 'r4', t: '紧急切断设备电源' }],
      map: { l1: 'r1', l2: 'r2', l3: 'r3', l4: 'r4' } },
    /* ---- 配对题（词条 ↔ 真实包裹图像卡片；素材 id 见 xray-cases.js） ---- */
    { id: 'P1', type: 'pair', kn: 'K13', lv: 2, imp: 3, prof: true, stem: '将判读结论与对应的真实包裹图像配对（点选上方结论，再点下方图像）。', tip: '火种＝小型致密金属壳 + 内部燃油腔；锐器＝细长刀刃的长径比；弹药＝排列柱体；无违禁品＝仅衣物织物等无异常密度堆积。',
      terms: [{ k: 't1', t: '火种' }, { k: 't2', t: '锐器' }, { k: 't3', t: '弹药' }, { k: 't4', t: '无违禁品' }],
      cards: [{ k: 'c1', caseId: 'xrc-01' }, { k: 'c2', caseId: 'xrc-16' }, { k: 'c3', caseId: 'xrc-17' }, { k: 'c4', caseId: 'xrc-06' }],
      map: { t1: 'c1', t2: 'c2', t3: 'c3', t4: 'c4' } },
    { id: 'P2', type: 'pair', kn: 'K135', lv: 2, imp: 2, prof: true, stem: '将判读结论与对应的真实包裹图像配对（不同处理版本可切换观察）。', tip: '有机物呈橙色团块（衣物、水果、膏体）；金属 / 高密度呈蓝色（链条、锁具、电池）；伪彩下形状与密度共同决定判读。',
      terms: [{ k: 't1', t: '火种' }, { k: 't2', t: '锐器' }, { k: 't3', t: '无违禁品' }, { k: 't4', t: '火种' }],
      cards: [{ k: 'c1', caseId: 'xrc-03' }, { k: 'c2', caseId: 'xrc-18' }, { k: 'c3', caseId: 'xrc-09' }, { k: 'c4', caseId: 'xrc-07' }],
      map: { t1: 'c1', t2: 'c2', t3: 'c3', t4: 'c4' } },
    { id: 'P3', type: 'pair', kn: 'K133', lv: 3, imp: 3, prof: true, stem: '将危险物品类别与其真实判图图像配对。', tip: '弹药呈规则排列的柱状金属体；锐器呈细长刀刃；火种壳体小、内部空腔带燃油；注意与同类金属日用品的区分。',
      terms: [{ k: 't1', t: '弹药' }, { k: 't2', t: '锐器' }, { k: 't3', t: '火种' }],
      cards: [{ k: 'c1', caseId: 'xrc-17' }, { k: 'c2', caseId: 'xrc-16' }, { k: 'c3', caseId: 'xrc-05' }],
      map: { t1: 'c1', t2: 'c2', t3: 'c3' } }
  ];
  /* X 光图像题：直接由真实素材库生成（判断题＝旧系统「快速判断」，单选题＝违禁品归类），
   * 题目答案取自素材的真实判读结论（XRay.truth），不再由前端随机搭配物品 */
  const KIND_KN = { 火种: 'K131', 锐器: 'K132', 弹药: 'K133', 爆炸装置: 'K134' };
  function imgQuestions() {
    const CASES = (typeof XRay !== 'undefined' && XRay.cases) ? XRay.cases : [];
    if (!CASES.length) return [];
    const out = [];
    CASES.forEach((c, i) => {
      const kn = c.threat ? (KIND_KN[c.name] || 'K131') : 'K136';
      /* 判断题：是否存在危险物品（对应旧系统「快速判断」题型） */
      out.push({
        id: 'IJ-' + c.id, type: 'judge', kn: kn, lv: c.threat ? 2 : 1, imp: c.threat ? 3 : 1, prof: !!c.threat,
        img: { caseId: c.id, seed: 2600 + i * 137 },
        stem: '【快速判断】判读该 X 光包裹图像：其中是否存在危险 / 限制物品？',
        ans: !!c.threat,
        tip: c.threat
          ? `真实判读结论：存在危险物品——${c.cls}。判读要点：先看伪彩定类别（橙有机 / 绿混合 / 蓝金属 / 深蓝高密度），再看轮廓与摆放位置。`
          : '真实判读结论：未发现危险物品，属可放行包裹；注意与易混的金属日用品区分。'
      });
      /* 单选题：违禁品归类（仅含违禁品的包裹） */
      if (c.threat) {
        const right = c.name;
        const arr = [right].concat(CASE_KINDS.filter(k => k !== right && k !== '无违禁品').concat(['爆炸装置']).slice(0, 3));
        const opts = arr.sort((a, b) => hash(c.id + a) - hash(c.id + b));
        out.push({
          id: 'IG-' + c.id, type: 'single', kn: kn, lv: 2, imp: 3, prof: true,
          img: { caseId: c.id, seed: 2700 + i * 137 },
          stem: '该包裹图像中的危险物品属于下列哪一类？',
          opts: opts, ans: opts.indexOf(right),
          tip: `真实判读结论：${c.cls}。判定要点＝先看伪彩定类别，再看轮廓 / 长径比定物，必要时切「有机物剔除」复审。`
        });
      } else {
        const opts = ['正常放行', '扣留并按规定处置', '开包检查后放行', '移交公安机关'];
        out.push({
          id: 'IG-' + c.id, type: 'single', kn: kn, lv: 1, imp: 2, prof: false,
          img: { caseId: c.id, seed: 2700 + i * 137 },
          stem: '该包裹图像的判读结论应是？',
          opts: opts, ans: 0,
          tip: '真实判读结论：未发现危险物品，图像无异常密度堆积与可疑轮廓，可正常放行。'
        });
      }
    });
    return out;
  }
  function qbank() { return QB_TEXT.concat(imgQuestions()); }

  /* ============ 培训班练习（教员配置 → 学员端「本班练习」） ============
     练习有两种形式（都由教员创建，学员端同一张列表展示）：
       ① 练习试卷（mode: 'paper'，默认）：题型含判断题、单选题、多选题、连线题、配对题五种；
          X 光图像题作为题目素材融入其中，不再单列练习形式。它又有两种出题来源：
          · 规则组卷（rule.fixed 为空）：由「设置规则」自动组卷（题数 / 题型 / 难度 / 重要性 / 知识点 /
            职业技能鉴定 / AI 自适应 / 限时），每次开练按规则现抽题，卷面不同、可反复刷；
          · 固定卷面（rule.fixed=true + rule.qids）：由「组卷」页（paper.html）选择用途＝练习时组出并
            下发到培训班，题目清单与题序固定，与教员预览 / 导出的卷面一致，可反复练。
       ② 场景判图训练（mode: 'scene'）：需求「场景化的专项训练（集中判图等、考试场景）」的落地形态——
          不组卷，按真实现场还原约束（场景 / 判图张数 / 限时），连续判图、逐张即时判定，
          一轮结束给正确率、漏检项与平均耗时；成绩不入库考核，错题进练习错题集。
     两者同属训练域但入口分开：练习＝培训班的一项配置（学员端「本班练习」），
     场景判图训练＝独立菜单「专项训练」（train.html，学员开练与教员创建都在该页）。 */
  const SCENE_TPL = [
    { id: 'rush', t: '早高峰 · 集中判图', d: '大客流批量过机，练吞吐与稳定率', count: 12, limitSec: 20 },
    { id: 'exam', t: '考试场景模拟 · 限时判图', d: '按正式考核的题量与节奏做模拟训练（成绩不入库考核）', count: 20, limitSec: 15 },
    { id: 'night', t: '夜间通道 · 持续判图', d: '低流量长时段，练持续注意力（不限时）', count: 10, limitSec: 0 },
    { id: 'freight', t: '货运 / 邮政小件集中判图', d: '小件密集堆叠，练遮挡与重叠识别', count: 15, limitSec: 25 }
  ];
  function sceneTpl(id) { return SCENE_TPL.filter(s => s.id === id)[0] || SCENE_TPL[0]; }
  /* caseIds：专项训练指定的包裹清单（空 = 按场景随机抽）。
     指定了清单时张数从「清单长度」起算，下限也不再是 5 —— 只想练 3 个包裹是合理诉求 */
  function sceneRule(t, count, limitSec, caseIds) {
    const base = t || SCENE_TPL[0];
    const ids = (caseIds || []).filter(id => !!id).slice(0, 60);
    return {
      mode: 'scene', sceneId: base.id, scene: base.t,
      count: ids.length
        ? Math.min(Math.max(+count || ids.length, 1), 60)
        : Math.min(Math.max(+count || base.count, 5), 60),
      limitSec: limitSec == null ? base.limitSec : Math.max(+limitSec || 0, 0),
      caseIds: ids,
      img: true
    };
  }
  const PRAC_TPL = [
    { title: '火种类专项 · 图像提炼练习', rule: { total: 10, types: ['single', 'judge'], levels: [1, 2, 3], imps: [1, 2, 3], kns: ['K131', 'K211'], prof: null, ai: false, img: true, limitSec: 0 }, desc: '重点：金属外壳伪装打火机与管状化妆品的区分（长径比 + 内部空腔）' },
    { title: '典型违禁品 · 综合演练（AI 自适应）', rule: { total: 12, types: ['judge', 'single', 'multi'], levels: [2, 3], imps: [2, 3], kns: ['K131', 'K132', 'K133', 'K134', 'K135'], prof: true, ai: true, img: true, limitSec: 0 }, desc: '答错后自动追加同知识点题目，强化薄弱项' },
    { title: '早高峰限时压力练习', rule: { total: 12, types: ['judge', 'single'], levels: [1, 2, 3], imps: [1, 2, 3], kns: [], prof: null, ai: false, img: true, limitSec: 20 }, desc: '模拟早高峰批量判图，限时 20s / 题' },
    { title: '安检法规与处置流程 · 理论自测', rule: { total: 8, types: ['judge', 'single', 'multi'], levels: [1, 2], imps: [1, 2, 3], kns: ['K21', 'K22', 'K23', 'K33'], prof: true, ai: false, img: false, limitSec: 0 }, desc: '禁限带目录、携带规定与处置流程' },
    { title: '图像基础 · 连线与配对训练', rule: { total: 6, types: ['match', 'pair'], levels: [1, 2], imps: [1, 2, 3], kns: ['K111', 'K112', 'K113', 'K114', 'K13'], prof: false, ai: false, img: false, limitSec: 0 }, desc: '颜色 ↔ 物质类别、物品 ↔ 图像的对应关系练习' },
    /* 场景化专项训练（需求「场景化的专项训练（集中判图等、考试场景）」）作为练习的一种形式，不再单设入口 */
    { title: '早高峰 · 集中判图（场景训练）', rule: sceneRule(SCENE_TPL[0]), desc: SCENE_TPL[0].d },
    { title: '考试场景模拟 · 限时判图（场景训练）', rule: sceneRule(SCENE_TPL[1]), desc: SCENE_TPL[1].d }
  ];
  /* 试卷模板：「创建培训班」页配置考核时挑选。给一张新的班级卷面时按所选模板在 LMS.addExam 里落地成一次具体考核。 */
  const PAPER_TPL = [
    { gid: 'PT-01', name: 'X 射线图像判读基础 · 结课考核', apply: '结课', kn: 'K1',
      types: ['单选', '判图', '多选'], total: 50, time: 60, pass: 80, diff: '均衡', coverage: '92%', status: '已发布',
      desc: '覆盖 K1 全章；难度 1:2:3 = 4:4:2' },
    { gid: 'PT-02', name: '火种类违禁品专项考核', apply: '专项', kn: 'K131',
      types: ['判图', '单选'], total: 30, time: 30, pass: 85, diff: '拔高', coverage: '88%', status: '已发布',
      desc: '覆盖 K131-K135；难度 1:2:3 = 2:5:3' },
    { gid: 'PT-03', name: '安检法规与处置流程 · 理论考核', apply: '结课', kn: 'K21',
      types: ['单选', '多选', '判断'], total: 40, time: 45, pass: 80, diff: '夯实', coverage: '95%', status: '已发布',
      desc: '覆盖 K21-K23；难度 1:2 = 7:3' },
    { gid: 'PT-04', name: '新员工取证 · 综合卷', apply: '结课', kn: 'K1',
      types: ['单选', '多选', '判图', '实操'], total: 80, time: 90, pass: 80, diff: '均衡', coverage: '90%', status: '草稿',
      desc: '覆盖 K1-K3 全章节；难度 1:2:3 = 3:5:2' },
    { gid: 'PT-05', name: '班组长复训 · 模拟卷', apply: '单章', kn: 'K3',
      types: ['单选', '案例分析'], total: 25, time: 40, pass: 75, diff: '拔高', coverage: '80%', status: '已发布',
      desc: '重点考核班组管理 / 现场处置' }
  ];
  function ensureRule(p) {
    if (p.rule && p.rule.mode === 'scene') return p.rule;
    if (p.rule && p.rule.fixed) return p.rule;   /* 固定卷面：题目由 qids 决定，不再按规则抽题 */
    if (p.rule && p.rule.types && p.rule.types.length) return p.rule;
    return {
      total: p.count || 10, types: ['single', 'judge'], levels: [1, 2, 3], imps: [1, 2, 3], kns: [],
      prof: null, ai: false, img: p.type !== '理论', limitSec: p.limitSec || 0
    };
  }
  function pracRule(p) { return ensureRule(p); }
  function pracOf(cls, t, i, by, created, deadline) {
    const rule = JSON.parse(JSON.stringify(t.rule));
    const scene = rule.mode === 'scene';
    return {
      gid: 'PR-' + String(cls).replace(/^CL-/, '') + '-' + (i + 1),
      cls: cls, title: t.title, rule: rule,
      count: scene ? rule.count : rule.total, limitSec: rule.limitSec || 0,
      type: scene ? '场景判图' : (rule.img ? '图像' : '理论'),
      desc: t.desc || '', status: '进行中', deadline: deadline || '',
      created: created || today(), by: by || (DB.me && DB.me.name) || '吴明'
    };
  }
  function seedPrac() {
    const out = [];
    classes().forEach((c, ci) => {
      PRAC_TPL.forEach((t, i) => {
        out.push(pracOf(c.gid, t, i, null, '2026-10-0' + (6 + (ci % 3)), c.end || ''));
      });
    });
    return out;
  }
  function practices() {
    let list = load(K.prac, null);
    if (!list) { list = seedPrac(); save(K.prac, list); return list; }
    /* 场景化专项训练并入练习体系后，已存在的班级补一套默认场景训练（早高峰 · 集中判图），保证学员端可直接开练 */
    if (!list.some(p => p.rule && p.rule.mode === 'scene')) {
      classes().forEach(c => {
        if (!list.some(p => p.cls === c.gid)) return;
        const t = { title: SCENE_TPL[0].t + '（场景训练）', rule: sceneRule(SCENE_TPL[0]), desc: SCENE_TPL[0].d };
        const p = pracOf(c.gid, t, list.length, null, today(), c.end || '');
        p.gid = uid('PR');
        list.push(p);
      });
      if (list.some(p => p.rule && p.rule.mode === 'scene')) save(K.prac, list);
    }
    return list;
  }
  function clsPractices(cls) { return practices().filter(p => p.cls === cls); }
  /* 已下发：审核通过才对学员可见（没有 audit 字段的历史 / 预置数据按已发布算） */
  function isPracOpen(p) { return !p.audit || p.audit === '已发布'; }
  function myPractices() {
    const gids = myClasses().map(c => c.gid);
    return practices().filter(p => gids.indexOf(p.cls) >= 0 && isPracOpen(p));
  }
  function findPrac(gid) { return practices().find(p => p.gid === gid); }
  function addPrac(o) {
    const list = practices();
    const isScene = !!(o.rule && o.rule.mode === 'scene');
    let rule;
    if (isScene) {
      const t = sceneTpl(o.rule.sceneId);
      rule = sceneRule(t, o.rule.count != null ? o.rule.count : (o.count || t.count),
        o.rule.limitSec != null ? o.rule.limitSec : o.limitSec, o.rule.caseIds || o.caseIds);
    } else {
      rule = o.rule ? JSON.parse(JSON.stringify(o.rule)) : { total: +o.count || 10, types: ['single', 'judge'], levels: [1, 2, 3], imps: [1, 2, 3], kns: [], prof: null, ai: false, img: (o.type !== '理论'), limitSec: +o.limitSec || 0 };
      if (rule.fixed) {
        /* 固定卷面（组卷下发）：题量＝清单长度，题序与题目都按卷面走 */
        rule.qids = (rule.qids || []).slice(0, 200);
        rule.total = rule.qids.length;
        rule.img = true;
      } else if (!rule.types || !rule.types.length) rule.types = ['single', 'judge'];
      if (!rule.levels || !rule.levels.length) rule.levels = [1, 2, 3];
      if (!rule.imps || !rule.imps.length) rule.imps = [1, 2, 3];
    }
    const p = {
      gid: uid('PR'), cls: o.cls || '', title: o.title || '未命名练习', rule: rule,
      count: isScene ? rule.count : rule.total, limitSec: rule.limitSec || 0,
      type: isScene ? '场景判图' : (rule.fixed ? '固定卷面' : (rule.img ? '图像' : '理论')),
      desc: o.desc || '', deadline: o.deadline || '',
      /* audit：审核状态（未提交 / 审核中 / 已发布 / 未通过）。空 = 预置与历史数据，按已发布处理 */
      audit: o.audit || '',
      status: '进行中', created: today(), by: (DB.me && DB.me.name) || '吴明'
    };
    list.push(p); save(K.prac, list); return p;
  }
  function patchPrac(gid, patch) {
    const list = practices(); const p = list.find(x => x.gid === gid);
    if (p) Object.assign(p, patch);
    save(K.prac, list); return p;
  }
  function removePrac(gid) {
    save(K.prac, practices().filter(p => p.gid !== gid));
    save(K.pracLog, pracLogs().filter(l => l.gid !== gid));
  }
  /* 练习记录（学员本人；练习不入库考核，只用于进度展示与 AI 推荐） */
  function pracLogs() { return load(K.pracLog, []); }
  function myPracLogs() {
    const me = (DB.me && DB.me.name) || '李慕辰';
    return pracLogs().filter(l => l.name === me);
  }
  function pracStat(gid) {
    const rs = myPracLogs().filter(l => l.gid === gid);
    if (!rs.length) return null;
    const best = rs.reduce((a, b) => (b.acc > a.acc ? b : a));
    return { times: rs.length, best: best.acc, at: rs[rs.length - 1].at };
  }
  function savePracLog(gid, r) {
    const me = (DB.me && DB.me.name) || '李慕辰';
    const list = pracLogs();
    list.push({ gid: gid, name: me, right: r.right || 0, total: r.total || 0, acc: r.acc || 0, avg: r.avg || 0, at: now() });
    save(K.pracLog, list);
    return pracStat(gid);
  }

  /* ---------- 培训班考核：与练习对称，但成绩计入考核完成情况 ----------
   * 场次由教员在培训班里布置（初始按班级首门课程生成一场结课考核）；
   * 成绩只在学员交卷时写入，初始为空 —— 与练习记录一致，不做虚构。 */
  function examOf(clsGid, i, title, close) {
    return {
      gid: 'EX-' + clsGid + '-' + (i + 1), cls: clsGid, title: title,
      total: 50, pass: 80, open: today(), close: close || '',
      status: '进行中', created: today(), by: (DB.me && DB.me.name) || '吴明'
    };
  }
  function seedExam() {
    const out = [];
    classes().forEach(c => {
      if (c.status !== '进行中' && c.status !== '招生中') return;   /* 已结业 / 已结项班级不再安排考核 */
      const cs = clsCourses(c);
      const t = (cs[0] && cs[0].t) || c.name;
      out.push(examOf(c.gid, 0, t + ' · 结课考核', c.end || ''));
    });
    return out;
  }
  function exams() {
    let list = load(K.exam, null);
    if (!list) { list = seedExam(); save(K.exam, list); }
    return list;
  }
  function clsExams(cls) { return exams().filter(e => e.cls === cls); }
  function findExam(gid) { return exams().find(e => e.gid === gid); }
  function addExam(o) {
    const list = exams();
    const e = {
      gid: uid('EX'), cls: o.cls || '', title: o.title || '未命名考核',
      total: +o.total || 50, pass: +o.pass || 80, open: o.open || today(), close: o.close || '',
      /* 补考规则（文档第七章第 2 节）：课程加入试卷时设置；
         resitAfter 留空＝随时可补，填数字＝距正考满 N 天后才可申请 */
      resit: o.resit || '不允许补考',
      resitAfter: (o.resitAfter === '' || o.resitAfter == null) ? '' : +o.resitAfter,
      status: '未开始', created: today(), by: (DB.me && DB.me.name) || '吴明'
    };
    list.push(e); save(K.exam, list); return e;
  }
  function removeExam(gid) {
    save(K.exam, exams().filter(e => e.gid !== gid));
    save(K.examLog, examLogs().filter(l => l.gid !== gid));
  }
  function examLogs() { return load(K.examLog, []); }
  function myExamLogs() {
    const me = (DB.me && DB.me.name) || '李慕辰';
    return examLogs().filter(l => l.name === me);
  }
  /* 一场考核的完成情况：参考人次 / 及格人次 / 平均分 */
  function examStat(eid) {
    const rs = examLogs().filter(l => l.gid === eid);
    const sc = rs.map(l => +(l.score || 0)).filter(n => !isNaN(n));
    return {
      total: rs.length, pass: rs.filter(l => l.pass).length,
      avg: rs.length ? Math.round(rs.reduce((a, b) => a + b.acc, 0) / rs.length * 10) / 10 : 0,
      /* 按单元测试统计（文档第七章第 7 条）：查看某个测试情况时，
         需显示学员在该测试下的最高分、最低分与平均分（按实际得分 score 口径） */
      max: sc.length ? Math.max.apply(null, sc) : null,
      min: sc.length ? Math.min.apply(null, sc) : null,
      avgScore: sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length * 10) / 10 : null,
      full: rs.length ? +(rs[rs.length - 1].full || 0) : 0
    };
  }
  /* 按单元测试统计（文档第七章第 8 条）：教学管理—成绩统计—按单元测试统计，
     查看某个测试情况时显示学员在该测试下的最高分、最低分与平均分 */
  function examUnitStats() {
    return exams().map(e => {
      const s = examStat(e.gid);
      return { gid: e.gid, title: e.title || '—', cls: e.cls || '',
        total: s.total, pass: s.pass, max: s.max, min: s.min,
        avg: s.avgScore, full: s.full,
        rate: s.total ? Math.round(s.pass / s.total * 1000) / 10 : 0 };
    });
  }
  function saveExamLog(gid, r) {
    const me = (DB.me && DB.me.name) || '李慕辰';
    const list = examLogs();
    list.push({ gid: gid, name: me, score: r.score || 0, full: r.full || 0, acc: r.acc || 0, pass: !!r.pass, at: now() });
    save(K.examLog, list);
    return examStat(gid);
  }

  /* ============ 判图影像库（自建影像） ============
   * 影像不是凭空出现的：内置素材来自 assets/img/xray（xray-cases.js 登记，20 个包裹 ×4 处理版本）；
   * 单位自采影像通过「影像库」批量上传入库（gallery.html），由浏览器压缩后以 base64 存在本地。
   * 一条影像＝一个包裹：files 是同源的四个处理版本，threat / name / cls 是判读结论。
   * 状态机：待标注 → 已入库（可被题库抽中）→ 已归档（保留但不入题）。
   * 只有「已入库」的影像才会同步进 XRay.cases，因此未标注结论的影像不会被出成题。 */
  function xrayLib() { return load(K.img, []); }
  function saveLib(list) { return save(K.img, list); }
  function findImg(gid) { return xrayLib().filter(x => x.gid === gid)[0] || null; }
  function addImg(o) {
    const list = xrayLib();
    list.unshift(o);
    saveLib(list);
    return o;
  }
  function patchImg(gid, o) {
    const list = xrayLib();
    const it = list.filter(x => x.gid === gid)[0];
    if (!it) return null;
    Object.assign(it, o || {});
    saveLib(list);
    return it;
  }
  function removeImg(gid) {
    saveLib(xrayLib().filter(x => x.gid !== gid));
  }
  /* 指纹去重：同一张图重复上传时提示而不重复入库 */
  function imgByFp(fp) { return xrayLib().filter(x => x.fp && x.fp === fp)[0] || null; }
  /* 引用情况：题目 / 固定卷面 / 课程封面。有引用时不允许直接删除 */
  function imgUsage(gid) {
    const out = [];
    try {
      qbank().forEach(q => {
        if (q.img && q.img.caseId === gid) {
          out.push({ type: '题目', gid: q.id, title: (q.stem || '').slice(0, 28) });
        }
      });
    } catch (e) { }
    try {
      practices().forEach(p => {
        const ids = (p.rule && p.rule.qids) || [];
        if (ids.indexOf(gid) >= 0 || ids.some(id => id === 'IJ-' + gid || id === 'IG-' + gid)) {
          out.push({ type: '练习卷', gid: p.gid, title: p.title });
        }
      });
    } catch (e) { }
    try {
      courses().forEach(c => {
        if ((c.items || []).indexOf(gid) >= 0) out.push({ type: '课程封面', gid: c.gid, title: c.t });
      });
    } catch (e) { }
    return out;
  }
  function imgStats() {
    const list = xrayLib();
    const builtin = ((typeof window !== 'undefined' && window.XRayCases) || []).length;
    const m = today().slice(0, 7);
    return {
      builtin: builtin,
      mine: list.length,
      todo: list.filter(x => x.status === '待标注').length,
      ready: list.filter(x => x.status === '已入库').length,
      archived: list.filter(x => x.status === '已归档').length,
      threat: list.filter(x => x.threat === true).length,
      month: list.filter(x => (x.created || '').indexOf(m) === 0).length,
      bytes: list.reduce((a, x) => a + (x.bytes || 0), 0)
    };
  }

  /* ===================== 图库 / 图像包 / 图像试卷（对应菜单里的「图像管理」） =====================
     图库条目只存元数据（所属图库 / 大类 / 物品 / 采集设备 / 图像类型 / 随机种子），
     图像本体由 assets/js/xray.js 按「种子 + 物品 + 视角」程序化生成，与题库、考核、
     专项训练共用同一套看图能力，因此演示环境不存图片文件、也不占浏览器存储。 */

  /* 旧系统口径：违禁品图库 11 大类、日常用品图库按物品类别分组；采集设备为 6550 / 6040 两型 */
  /* 图库只留名字，用来给老数据/详情页显示出处；「固有类别」已合成一套统一口径 */
  const IMG_LIBS = [
    { k: 'ban', n: '违禁品图库' },
    { k: 'daily', n: '日常用品图库' }
  ];
  /* 固有类别：元素图像库「固有类别」字段的取值（与旧系统同一套） */
  const IMG_CATS = ['生活用品', '体育及运动用品', '刀具', '工具', '武器枪支&警用器材',
    '爆炸物质及装置', '可燃物质及装置', '食品', '办公/日常用品', '电子产品',
    '美妆/个护清洁', '母婴/医药保健', '穿戴物品', '安全-其他物品', '文娱类',
    '活体动物', '违禁品-其它类', '毒品', '邮政寄递'];
  /* 类别 → 物品（xray.js 的 LIB 元素 id） */
  const CAT_ELEM = {
    '生活用品': ['umbrella', 'bottle'], '体育及运动用品': ['tool', 'bottle'],
    '刀具': ['knife'], '工具': ['tool'], '武器枪支&警用器材': ['gun', 'ammo'],
    '爆炸物质及装置': ['explosive'], '可燃物质及装置': ['lighter', 'powder'],
    '食品': ['bottle'], '办公/日常用品': ['laptop', 'keys'], '电子产品': ['laptop', 'battery'],
    '美妆/个护清洁': ['cosmetics', 'aerosol'], '母婴/医药保健': ['bottle', 'cosmetics'],
    '穿戴物品': ['clothes'], '安全-其他物品': ['keys'], '文娱类': ['laptop', 'keys'],
    '活体动物': ['clothes'], '违禁品-其它类': ['powder', 'battery'], '毒品': ['powder'],
    '邮政寄递': ['umbrella']
  };
  /* 安全类归属：决定威胁标记与图像类型，其余按违禁品算 */
  const SAFE_CATS = ['生活用品', '体育及运动用品', '食品', '办公/日常用品', '电子产品',
    '美妆/个护清洁', '母婴/医药保健', '穿戴物品', '安全-其他物品', '文娱类', '活体动物', '邮政寄递'];
  /* 旧类别 → 新类别：老数据读出来就地改名，避免筛选里出现两套值 */
  const CAT_ALIAS = {
    '枪支武器': '武器枪支&警用器材', '弹药': '武器枪支&警用器材',
    '爆炸物品': '爆炸物质及装置', '烟火制品': '可燃物质及装置',
    '管制器具': '刀具', '危险物品': '违禁品-其它类', '火种': '可燃物质及装置',
    '锐器': '刀具', '钝器': '工具', '其他': '违禁品-其它类',
    '箱包': '生活用品', '衣物': '穿戴物品', '电子设备': '电子产品', '化妆品': '美妆/个护清洁'
  };
  const IMG_DEVICES = ['公安一所 6550', '同方威视 6040'];
  const IMG_VIEWS = [{ k: 'front', n: '正视角' }, { k: 'top', n: '顶视角' }, { k: 'side', n: '斜视角' }, { k: 'photo', n: '实物照片' }];
  const IMG_TYPES = ['违禁类 I / 禁止随身和托运', '违禁类 II / 禁止随身可托运', '安全类 / 可放行'];
  const IMG_MODES = [{ k: 'color', n: '伪彩' }, { k: 'gray', n: '黑白（BW）' }, { k: 'enhance', n: '高亮增强' }, { k: 'organic-off', n: '有机物剔除' }];
  /* ---------- 固有类别三级：大类 → 固有类别 → 物品 ----------
     一级就是图库归属（日常用品图库 / 违禁品图库），由二级类别反推（catLib），
     三级是 xray.js 的 LIB 元素（折叠伞 / 打火机 / 匕首…），即图上那件物品。
     IMG_CATS 与 CAT_ELEM 按老口径从这棵树派生，老数据、老调用都不受影响。 */
  const CAT_TREE = IMG_LIBS.map(function (lib) {
    return {
      k: lib.k, n: lib.n,
      subs: IMG_CATS.filter(c => catLib(c) === lib.k)
        .map(c => ({ n: c, els: (CAT_ELEM[c] || ['keys']).slice() }))
    };
  });
  function catTree() {
    return CAT_TREE.map(l => ({ k: l.k, n: l.n, subs: l.subs.map(s => ({ n: s.n, els: s.els.slice() })) }));
  }
  function catKinds() { return CAT_TREE.map(l => ({ k: l.k, n: l.n })); }
  /* 某个大类下的固有类别；没传大类就是全集 */
  function catSubs(k) {
    const l = CAT_TREE.filter(x => x.k === k)[0];
    return l ? l.subs.map(s => s.n) : imgCats();
  }
  function catKindOf(cat) { return catLib(cat); }
  function catKindName(cat) { return imgLibName(catLib(cat)); }
  function catElems(cat) { return imgElems('', cat); }
  /* 记录 → 一 / 三级：老数据只有 cat + elem，缺的两级就地派生（不回写，避免动老存储） */
  function cat1Of(o) { return (o && (o.cat1 || (o.cat ? imgLibName(catLib(o.cat)) : ''))) || ''; }
  function cat3Of(o) {
    if (!o) return '';
    if (o.cat3) return o.cat3;
    /* 元素的名字可能是「匕首 / 管制刀具」这种两段，三级只取前一段，路径里才不会多出一个斜杠 */
    if (o.elem) return String(elemName(o.elem) || '').split(' / ')[0];
    return (o && o.self) ? (o.name || '') : '';
  }
  /* 三级完整路径：'违禁品图库 / 刀具 / 匕首'，缺级就跳过不写分隔符 */
  function catText(o) {
    return [cat1Of(o), o && o.cat, cat3Of(o)].filter(Boolean).join(' / ');
  }
  function imgCats() { return IMG_CATS.slice(); }
  function imgLibName(k) { const x = IMG_LIBS.find(l => l.k === k); return x ? x.n : k; }
  function catLib(cat) { return SAFE_CATS.indexOf(cat) >= 0 ? 'daily' : 'ban'; }
  function imgElems(lib, cat) { return CAT_ELEM[cat] || ['keys']; }
  function elemName(id) {
    return (typeof XRay !== 'undefined' && XRay.LIB && XRay.LIB[id]) ? XRay.LIB[id].name : (id || '');
  }
  /* 生成一张图像的看图 HTML（xray.js 返回 .xray-shot 片段）：
     view 视角（正 / 顶 / 斜 / 实物照片）· mode 处理预设（伪彩 / 黑白 / 增强 / 有机物剔除） */
  function imgHtml(it, view, mode) {
    if (!it || typeof XRay === 'undefined' || !XRay.build) return '';
    return XRay.build({
      seed: it.seed || 1, items: [it.elem],
      view: view === 'side' ? 'side' : (view === 'top' ? 'top' : 'front'),
      mode: mode || 'color', label: it.name || ''
    });
  }
  let imgLazy = null;
  function imgItems() {
    if (imgLazy) return imgLazy;
    let arr = load(K.imgs, null);
    if (!arr) { arr = seedImgs(); save(K.imgs, arr); }
    else {
      let dirty = false;
      arr.forEach(function (x) {
        const nc = CAT_ALIAS[x.cat];
        if (nc) { x.cat = nc; x.lib = catLib(nc); dirty = true; }
      });
      if (dirty) save(K.imgs, arr);
    }
    imgLazy = arr; return arr;
  }
  function seedImgs() {
    const out = []; let n = 0;
    IMG_CATS.forEach(cat => {
      const lib = catLib(cat);
      const els = imgElems(lib, cat);
      const cnt = lib === 'ban' ? 6 + (hash(cat) % 4) : 6 + (hash(cat) % 3);
      for (let i = 0; i < cnt; i++) {
        const el = els[i % els.length]; n++;
        out.push({
          id: 'XW-' + (1000 + n), lib: lib, cat: cat, elem: el, name: elemName(el),
          seed: (hash(cat + i) % 9000) + 100,
          dev: IMG_DEVICES[(n + hash(cat)) % 2],
          type: lib === 'daily' ? IMG_TYPES[2] : (hash(cat + i) % 2 ? IMG_TYPES[0] : IMG_TYPES[1]),
          threat: lib === 'ban', views: 4, status: '已入库', by: '系统预置', created: today()
        });
      }
    });
    return out;
  }
  /* ---------- 包裹图像库：自建包裹的附加字段 ----------
     主图（正视角）走 XRayLib.ingest，四个处理版本与影像本体落在影像库（demo_xray_lib）；
     这里只存包裹专有的那些字段，按影像编号（caseId）挂靠，避免同一份图存两遍。 */
  let pkgLazy = null;
  function pkgList() { if (!pkgLazy) pkgLazy = load(K.pkg, []) || []; return pkgLazy; }
  function pkgFind(id) { return pkgList().filter(function (x) { return x.caseId === id; })[0] || null; }
  function pkgSave(id, o) {
    const l = pkgList();
    const i = l.findIndex(function (x) { return x.caseId === id; });
    if (i >= 0) l[i] = Object.assign(l[i], o);
    else l.push(Object.assign({ caseId: id }, o));
    save(K.pkg, l);
    return i >= 0 ? l[i] : l[l.length - 1];
  }
  function pkgDel(id) {
    const l = pkgList();
    const i = l.findIndex(function (x) { return x.caseId === id; });
    if (i < 0) return false;
    l.splice(i, 1); save(K.pkg, l);
    return true;
  }
  function imgFind(id) { return imgItems().find(x => x.id === id) || null; }
  function imgAdd(o) {
    const l = imgItems();
    const cat = o.cat || IMG_CATS[0], lib = o.lib || catLib(cat);
    const it = Object.assign({
      id: 'XW-' + (1000 + l.length + 1), lib: lib, cat: cat, elem: imgElems(lib, cat)[0],
      seed: (hash(now()) % 9000) + 100, dev: IMG_DEVICES[0],
      type: lib === 'daily' ? IMG_TYPES[2] : IMG_TYPES[0],
      views: 4, status: '已入库', by: (DB.me && DB.me.name) || '吴明', created: today()
    }, o);
    it.name = it.name || elemName(it.elem);
    it.threat = it.lib === 'ban';
    l.unshift(it); imgLazy = null; save(K.imgs, l); return it;
  }
  function imgPatch(id, patch) {
    const l = imgItems(); const it = l.find(x => x.id === id);
    if (it) { Object.assign(it, patch); if (it.cat) it.lib = catLib(it.cat); }
    imgLazy = null; save(K.imgs, l); return it;
  }
  function imgRemove(id) { imgLazy = null; save(K.imgs, imgItems().filter(x => x.id !== id)); }
  function imgLibStats() {
    const l = imgItems();
    const ban = l.filter(x => x.lib === 'ban'), daily = l.filter(x => x.lib === 'daily');
    return {
      total: l.length, ban: ban.length, daily: daily.length,
      cats: new Set(ban.map(x => x.cat)).size,
      dev: IMG_DEVICES.map(d => ({ d: d, n: l.filter(x => x.dev === d).length }))
    };
  }
  /* 按大类统计（图库首页的分类卡片用） */
  function imgCatStats() {
    return IMG_CATS.map(c => ({
      cat: c, n: imgItems().filter(x => x.cat === c).length
    }));
  }

  /* ---------- 图像包：把图库里的多视角图像按分类打包，供课程识图学习与图像试卷调用 ---------- */
  let packLazy = null;
  function imgPacks() {
    if (packLazy) return packLazy;
    let a = load(K.pack, null);
    if (!a) { a = seedPacks(); save(K.pack, a); }
    else {
      let dirty = false;
      a.forEach(function (x) { const nc = CAT_ALIAS[x.cat]; if (nc) { x.cat = nc; dirty = true; } });
      if (dirty) save(K.pack, a);
    }
    packLazy = a; return a;
  }
  function seedPacks() {
    const pick = (cat, n) => imgItems().filter(x => x.cat === cat).slice(0, n).map(x => x.id);
    return [
      { id: 'IP-2026-0002', no: 'IP-2026-0002', t: '10 月火种与易燃物判读包', lib: 'ban', cat: '可燃物质及装置',
        dev: '公安一所 6550', ids: pick('可燃物质及装置', 8), status: '审核中', by: '吴明', created: today(),
        note: '用于月度「火种类」专项训练与抽考' },
      { id: 'IP-2026-0001', no: 'IP-2026-0001', t: '管制器具多视角对照包', lib: 'ban', cat: '刀具',
        dev: '同方威视 6040', ids: pick('刀具', 10), status: '已发布', by: '郑丽', created: '2026-10-08',
        note: '已挂到《X 光图像判读基础》第 3 章识图学习' }
    ];
  }
  function findPack(id) { return imgPacks().find(x => x.id === id) || null; }
  function addPack(o) {
    const l = imgPacks();
    const p = Object.assign({
      id: uid('IP'), no: '', t: '', lib: 'ban', cat: '', dev: IMG_DEVICES[0], ids: [],
      status: '编制中', by: (DB.me && DB.me.name) || '吴明', created: stamp(), note: ''
    }, o);
    p.no = p.no || ('IP-' + today().slice(0, 4) + '-' + String(10000 + l.length + 1).slice(1));
    l.unshift(p); packLazy = null; save(K.pack, l); return p;
  }
  function patchPack(id, patch) {
    const l = imgPacks(); const p = l.find(x => x.id === id);
    if (p) Object.assign(p, patch);
    packLazy = null; save(K.pack, l); return p;
  }
  function removePack(id) { packLazy = null; save(K.pack, imgPacks().filter(x => x.id !== id)); }
  /* 包内图像：元素图像库条目 + 包裹图像库条目（包裹记 pkg，取真实照片） */
  function packImgs(p) {
    const cs = (typeof XRay !== 'undefined' && XRay.cases) ? XRay.cases : [];
    const out = [];
    (p.ids || []).forEach(function (id) {
      const it = imgFind(id);
      if (it) { out.push(it); return; }
      const c = cs.filter(x => x.id === id)[0];
      if (c) {
        const seg = String(c.cls || '').split(' / ');
        out.push(Object.assign({}, c, {
          pkg: true, dev: '包裹图像库',
          name: c.name || (c.threat === false ? '无违禁品' : '含违禁品'),
          cat: seg.length > 1 ? seg[seg.length - 1] : (c.threat === false ? '无违禁品' : ''),
          type: seg.length > 1 ? seg[0] + ' / ' + seg[1] : '安全类 / 可放行'
        }));
      }
    });
    return out;
  }

  /* ---------- 图像试卷：按规则从图库抽图组卷（菜单里的「图像试卷库」） ---------- */
  const IEX_QTYPE = ['快速判断', '指明位置', '指明位置及类型'];
  const IEX_SCORE = ['自动配分', '自定义配分'];
  const IEX_COUNT = ['默认计分', '按违禁品计分'];
  const IEX_STATUS = ['编制中', '审核中', '已发布', '未通过'];
  let iexLazy = null;
  function imgExams() {
    if (iexLazy) return iexLazy;
    let a = load(K.iex, null);
    if (!a) { a = seedExams(); save(K.iex, a); }
    iexLazy = a; return a;
  }
  function seedExams() {
    const ban = imgItems().filter(x => x.lib === 'ban');
    const mk = (qs, t) => qs.map(x => ({
      img: x.id, qtype: t, threat: !!x.threat, name: x.name, cat: x.cat, score: 5
    }));
    return [
      { id: 'IS-2026-0002', no: 'IS-2026-0002', t: '10 月图像判读抽考卷', range: '全国安检在岗人员',
        device: '同方威视 6040', minutes: 20, lv: '中', scoreRule: '自动配分', countRule: '按违禁品计分',
        qtypes: ['快速判断'], cnt: 12, qs: mk(ban.slice(0, 12), '快速判断'),
        status: '审核中', by: '吴明', created: today(), desc: '月度抽考：以火种、管制器具、液体为主，含 4 张可放行包裹作干扰项' },
      { id: 'IS-2026-0001', no: 'IS-2026-0001', t: '新入职人员图像判读摸底卷', range: '新入职在岗人员',
        device: '公安一所 6550', minutes: 30, lv: '易', scoreRule: '自动配分', countRule: '默认计分',
        qtypes: ['快速判断', '指明位置'], cnt: 20, qs: mk(ban.slice(12, 32), '快速判断'),
        status: '已发布', by: '郑丽', created: '2026-10-06', desc: '摸底用：只考快速判断与位置，不考类型细分' }
    ];
  }
  function findImgExam(id) { return imgExams().find(x => x.id === id) || null; }
  function addImgExam(o) {
    const l = imgExams();
    const e = Object.assign({
      id: uid('IS'), no: '', t: '', range: '', device: IMG_DEVICES[0], minutes: 20, lv: '中',
      scoreRule: IEX_SCORE[0], countRule: IEX_COUNT[0], qtypes: [IEX_QTYPE[0]], cnt: 20, qs: [],
      status: '编制中', by: (DB.me && DB.me.name) || '吴明', created: stamp(), desc: ''
    }, o);
    e.no = e.no || ('IS-' + today().slice(0, 4) + '-' + String(10000 + l.length + 1).slice(1));
    l.unshift(e); iexLazy = null; save(K.iex, l); return e;
  }
  function patchImgExam(id, patch) {
    const l = imgExams(); const e = l.find(x => x.id === id);
    if (e) Object.assign(e, patch);
    iexLazy = null; save(K.iex, l); return e;
  }
  function removeImgExam(id) { iexLazy = null; save(K.iex, imgExams().filter(x => x.id !== id)); }
  /* ---------- 判图题（「图像题库」那条线：QBank image）的读法 ----------
     图像试卷的题目就是图像题库里的题（按题 id 引用），题库页与试卷页要把它读成同一个样子，
     所以读法统一放在这里。题目有两种结构，读取时归一成一种：
       新 —— 图库页就地出的复合题 { img:{caseId,src,view,mode}, steps:[{t:'has'|'kind'|'zone'}] }
       旧 —— 早期的单选判图题 { caseId, view, mode, opts, ans } */
  const QB_STEP_NAME = { has: '判断有无', kind: '识别类型', zone: '定位位置' };
  const QB_FROM_NAME = { gallery: '元素图像库', self: '单位自采影像', pkg: '包裹图像库', old: '出厂题库' };
  const QB_STATUS = ['编制中', '审核中', '已发布', '未通过'];
  function qbEsc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  /* 题要有稳定 id：试卷按 id 引用题目，按数组下标引用的话题库里删一题、后面全错位。
     出厂题与老存档没写 id，这里读的时候补齐并落盘，题库页与试卷页拿到的就是同一批 id */
  /* 出厂预置的判图题早先没记固有类别，题库加三级筛选后按类别一条也抽不到。
     按素材编号补一次（幂等：只补缺的，不动用户自己出的题） */
  const CASE_CAT = {
    'xrc-01': ['违禁品图库', '可燃物质及装置', '打火机'],
    'xrc-03': ['违禁品图库', '可燃物质及装置', '打火机'],
    'xrc-05': ['违禁品图库', '可燃物质及装置', '打火机'],
    'xrc-08': ['违禁品图库', '可燃物质及装置', '打火机'],
    'xrc-11': ['违禁品图库', '可燃物质及装置', '打火机'],
    'xrc-16': ['违禁品图库', '刀具', '匕首'],
    'xrc-18': ['违禁品图库', '刀具', '匕首'],
    'xrc-17': ['违禁品图库', '武器枪支&警用器材', '弹药'],
    'xrc-06': ['日常用品图库', '办公/日常用品', '钥匙'],
    'xrc-09': ['日常用品图库', '办公/日常用品', '钥匙'],
    'xrc-14': ['日常用品图库', '办公/日常用品', '钥匙'],
    'xrc-19': ['日常用品图库', '办公/日常用品', '钥匙']
  };
  function qbList() {
    const a = QBank.get('image', (typeof DB !== 'undefined' && DB.arBank) || []);
    let max = 0, dirty = false;
    a.forEach(function (q) {
      const m = q.id ? /(\d+)$/.exec(q.id) : null;
      if (m) max = Math.max(max, +m[1]);
    });
    a.forEach(function (q) {
      if (!q.id) { max++; q.id = 'IQ-' + String(1000 + max).slice(1); dirty = true; }
      if (!q.cat1 && !q.cat) {
        const c = CASE_CAT[q.caseId];
        if (c) { q.cat1 = c[0]; q.cat = c[1]; q.cat3 = c[2]; dirty = true; }
      }
    });
    if (dirty) QBank.save('image', a);
    return a;
  }
  function qbFind(id) {
    if (!id) return null;
    return qbList().filter(function (q) { return q.id === id; })[0] || null;
  }
  function qbImg(q) {
    if (!q) return {};
    if (q.img) return q.img;
    return { caseId: q.caseId, view: q.view, mode: q.mode, seed: q.seed, items: q.items, src: '' };
  }
  function qbSteps(q) {
    if (!q) return [];
    if (q.steps && q.steps.length) return q.steps;
    return [{ t: 'kind', opts: q.opts || [], ans: q.ans || 0 }];
  }
  /* 只画图本身，容器由调用方给 —— 试卷预览要往图上叠定位圈，列表缩略图只要一张图 */
  function qbShotHTML(im) {
    if (im.src) return '<img src="' + qbEsc(im.src) + '" alt="">';
    if (typeof XRay === 'undefined' || !XRay.build) return '<span class="small muted">—</span>';
    return XRay.build({ caseId: im.caseId, seed: im.seed, items: im.items,
      view: im.view, mode: im.mode || 'color', label: '' });
  }
  function qbAnsText(q) {
    return qbSteps(q).map(function (s) {
      if (s.t === 'has') return s.ans ? '有危险物品' : '无危险物品';
      if (s.t === 'kind') return (s.opts && s.opts[s.ans]) || '—';
      if (s.t === 'zone') return '标出 ' + ((s.zones || []).length) + ' 处';
      return '—';
    }).join(' + ');
  }
  /* 题型：一步就是那一步的题型名，多步算综合（与图像题库列表同一套口径） */
  function qbTypeNames(q) {
    const out = [];
    qbSteps(q).forEach(function (s) {
      const n = QB_STEP_NAME[s.t];
      if (n && out.indexOf(n) < 0) out.push(n);
    });
    return out;
  }
  function qbTypeName(q) { const t = qbTypeNames(q); return !t.length ? '—' : (t.length === 1 ? t[0] : '综合'); }
  /* 来源 = 这道題是打哪儿来的：带 from 的按 from 走，没带的就是出厂预置那批 */
  function qbFrom(q) { return q.from || 'old'; }
  function qbCat(q) { return [q.cat1, q.cat, q.cat3].filter(Boolean).join(' / ') || '未分类'; }
  function qbStatus(q) { return q.status || '已发布'; }
  /* 按种子洗牌：同一个种子出同一批（「换一批」换个种子即可）。
     别用 hash(id + seed) 排序 —— hash 是 31 进制滚动和，id 与 seed 只要拼接，
     两两差值就与 seed 无关，排序永远不变；就算掺进去了，相邻编号的 hash 也相邻，
     抽出来是连号一段，等于把题库从头切了一段 */
  function qbShuffle(arr, seed) {
    let t = hash(String(seed || '')) >>> 0;
    const rnd = () => {
      t = (t + 0x6D2B79F5) >>> 0;
      let x = Math.imul(t ^ (t >>> 15), t | 1);
      x = (x ^ (x + Math.imul(x ^ (x >>> 7), x | 61))) >>> 0;
      return x / 4294967296;
    };
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }
  /* 从图像题库里按条件抽题：条件逐层过滤，剩下的洗牌取足量。
     默认只抽已发布的题 —— 编制中 / 未通过的题答案还可能改，进了卷子就是给自己埋雷 */
  function drawImgExamQs(r) {
    const key = String(r.key || '').trim().toLowerCase();
    let pool = qbList().filter(function (q) {
      if (r.onlyPub !== false && qbStatus(q) !== '已发布') return false;
      if (r.types && r.types.length
        && !qbTypeNames(q).some(function (t) { return r.types.indexOf(t) >= 0; })) return false;
      /* 固有类别按三级筛：一级是图库归属（老数据没存的由类别反推）、二级是类别、三级是物品 */
      if (r.cat1 && (cat1Of(q) || '') !== r.cat1) return false;
      if (r.cat2 && (q.cat || '') !== r.cat2) return false;
      if (r.cat3 && (cat3Of(q) || '') !== r.cat3) return false;
      /* 来源只分两个图像库。出厂预置那批题没记 from，但它们本来就是元素图像库的单件物品图，
         归到「元素图像库」里 —— 否则按来源筛时这一档一条都抽不到 */
      if (r.src && (r.src === 'gallery'
        ? !(qbFrom(q) === 'gallery' || !q.from)
        : qbFrom(q) !== r.src)) return false;
      if (r.lv && String(q.level || '') !== String(r.lv)) return false;
      if (r.imp && String(q.imp || '') !== String(r.imp)) return false;
      if (r.exclude && r.exclude.length && r.exclude.indexOf(q.id) >= 0) return false;
      if (key && ((q.nm || '') + ' ' + (q.caseId || '') + ' ' + qbCat(q)).toLowerCase().indexOf(key) < 0) return false;
      return true;
    });
    qbShuffle(pool, r.seed);
    const n = Math.max(1, Math.min(+r.cnt || 20, 200, pool.length));
    return pool.slice(0, n).map(function (q) { return { qid: q.id, score: 0 }; });
  }

  /* ---------- 审核：创建者提交 → 单位管理员审核（通过 / 驳回） ----------
     状态流转：编制中 / 草稿 →（创建者提交审核）审核中 →（单位管理员）已发布 / 未通过（驳回）
     驳回必须填原因，创建者改完可再次提交；每次提交与审核都写入审核流水。 */
  const REVIEW_KINDS = ['课件', '课程', '试题', '试卷', '图像试卷', '图像包', '判图题'];
  const REVIEW_OPEN = ['审核中', '未通过', '驳回待改'];
  function meName() { return (DB.me && DB.me.name) || '当前用户'; }

  /* ---------- 知识题库的题目（question.html） ----------
     和课件 / 图像包一样以本地存储为准：首次用内置演示题初始化，之后增删改都落盘。
     这样「教员提交审核 → 管理员在「我的审核」里通过 / 驳回」这条链路才成立——
     否则题目状态只活在当前页面的内存里，换页面或换角色刷新就回到初始值，管理员永远看不到待审的题目。 */
  let queLazy = null;
  function ques() {
    if (!queLazy) {
      const saved = load(K.que, null);
      /* 出厂题库 = DB.queBank.list（原生图像 / 理论题）+ DB.queBank.extra（理论知识题库 27 题多题型）。
         extra 是后加的，已经存过盘的演示环境若只判「有没有存档」就不再重播种，
         新题库会永远进不来，所以这里按 id 补缺：缺什么补什么，已有的原样保留，
         教员改过的状态、被引用次数都不会丢。 */
      const base = ((DB.queBank && DB.queBank.list) || []).map(q => Object.assign({}, q));
      const extra = ((DB.queBank && DB.queBank.extra) || []).map(q => Object.assign({}, q));
      const have = (saved || []).map(function (q) { return q.id; });
      const miss = base.concat(extra).filter(function (q) { return have.indexOf(q.id) < 0; });
      const first = base.concat(extra);
      queLazy = miss.length === first.length ? first : (saved || []).concat(miss);
      save(K.que, queLazy);
    }
    return queLazy;
  }
  function patchQue(id, patch) {
    if (patch == null) return null;
    const q = ques().find(x => x.id === id);
    if (q) Object.assign(q, patch);
    save(K.que, ques());
    return q;
  }
  function addQue(q) { ques().unshift(q); save(K.que, ques()); return q; }

  /* ---------- 图像题库（QBank 'image'，元素 / 包裹图像库就地出的那些题） ----------
     同样存在 localStorage、按 id 定位。这里只做「找」和「改完落盘」，
     供审核框架（reviewObj / reviewSet）复用，出题与列表那两处不直接碰本地存储。 */
  function bankImgs() {
    return (typeof QBank !== 'undefined' && QBank.get) ? (QBank.get('image', []) || []) : [];
  }
  function findQuiz(id) {
    if (!id) return null;
    return bankImgs().find(q => q.id === id) || null;
  }
  function patchQuiz(id, patch) {
    const l = bankImgs(), q = l.find(x => x.id === id);
    if (!q) return null;
    Object.assign(q, patch || {});
    if (typeof QBank !== 'undefined' && QBank.save) QBank.save('image', l);
    return q;
  }
  function removeQue(id) { queLazy = ques().filter(x => x.id !== id); save(K.que, queLazy); return queLazy; }

  function reviewObj(kind, id) {
    if (kind === '专项训练') return findPrac(id);
    if (kind === '判图题') return findQuiz(id);
    if (kind === '课件') return findMat(id);
    if (kind === '课程') return courses().find(c => c.gid === id);
    if (kind === '试题') return ques().find(q => q.id === id);
    if (kind === '试卷') return ((DB.paper && DB.paper.list) || []).find(x => x.no === id);
    if (kind === '图像包') return findPack(id);
    return findImgExam(id);
  }
  function reviewSet(kind, id, status, extra) {
    const o = reviewObj(kind, id);
    if (!o) return null;
    const patch = Object.assign({ status: status }, extra || {});
    if (kind === '专项训练') patchPrac(id, Object.assign({}, extra || {}, { audit: status }));
    else if (kind === '判图题') patchQuiz(id, patch);
    else if (kind === '课件') patchMat(id, patch);
    else if (kind === '课程') patchCourse(id, patch);
    else if (kind === '图像包') patchPack(id, patch);
    else if (kind === '图像试卷') patchImgExam(id, patch);
    else if (kind === '试题') patchQue(id, patch);
    else Object.assign(o, patch);
    return o;
  }
  /* 审核流水：提交 / 通过 / 驳回都留痕，供「我的提交」与「已处理」查看 */
  let revLazy = null;
  function reviewLog() { if (!revLazy) revLazy = load(K.review, []); return revLazy; }
  function logReview(kind, id, t, act, reason) {
    const l = reviewLog();
    l.unshift({ kind: kind, id: id, t: t, act: act, reason: reason || '', by: meName(), at: today() });
    revLazy = null; save(K.review, l.slice(0, 200));
  }
  /* 全量审核对象（课件 / 课程 / 试题 / 试卷 / 图像包 / 图像试卷） */
  function reviewAll() {
    const out = [];
    (materials() || []).forEach(m => out.push({
      kind: '课件', id: m.gid, t: m.t, by: m.by, at: m.created, status: m.status || '已发布', reason: m.reason || '',
    }));
    (courses() || []).forEach(c => out.push({
      kind: '课程', id: c.gid, t: c.t, by: c.teacher, at: c.created, status: c.status || '草稿', reason: c.reason || '',
    }));
    (ques() || []).forEach(q => out.push({
      kind: '试题', id: q.id, t: q.stem, by: q.author, at: q.upd, status: q.status || '已发布', reason: q.reason || '',
    }));
    ((DB.paper && DB.paper.list) || []).forEach(p => out.push({
      kind: '试卷', id: p.no, t: p.n, by: p.author, at: p.upd, status: p.status || '草稿', reason: p.reason || '',
    }));
    imgPacks().forEach(p => out.push({
      kind: '图像包', id: p.id, t: p.t, by: p.by, at: p.created, status: p.status || '编制中', reason: p.reason || '',
    }));
    imgExams().forEach(e => out.push({
      kind: '图像试卷', id: e.id, t: e.t, by: e.by, at: e.created, status: e.status || '编制中', reason: e.reason || '',
    }));
    bankImgs().forEach(q => out.push({
      kind: '判图题', id: q.id, t: q.nm, by: q.by, at: q.created, status: q.status || '已发布', reason: q.reason || '',
    }));
    practices().filter(p => p.rule && p.rule.mode === 'scene').forEach(p => out.push({
      kind: '专项训练', id: p.gid, t: p.title, by: p.by, at: p.created,
      status: p.audit || '已发布', reason: p.reason || ''
    }));
    return out;
  }
  /* 待我审核（单位管理员视角） */
  function reviewList() { return reviewAll().filter(x => x.status === '审核中'); }
  /* 我的提交（创建者视角）：审核中 + 被打回的 */
  function reviewMine() { return reviewAll().filter(x => REVIEW_OPEN.indexOf(x.status) >= 0); }
  /* 已处理：审核流水里的通过 / 驳回记录 */
  function reviewDone() { return reviewLog().filter(x => x.act === '通过' || x.act === '驳回'); }
  /* 创建者提交审核 */
  function reviewSubmit(kind, id) {
    const o = reviewObj(kind, id);
    if (!o) return null;
    reviewSet(kind, id, '审核中', { reason: '', submitBy: meName(), submitAt: today() });
    logReview(kind, id, o.t || o.n || o.title || id, '提交审核', '');
    return o;
  }
  /* 单位管理员审核：pass=true 通过（发布）；pass=false 驳回（必填原因） */
  function reviewDo(kind, id, pass, reason) {
    const o = reviewObj(kind, id);
    if (!o) return null;
    reviewSet(kind, id, pass ? '已发布' : (kind === '试题' ? '驳回待改' : '未通过'), {
      reason: pass ? '' : (reason || ''), reviewBy: meName(), reviewAt: today()
    });
    logReview(kind, id, o.t || o.n || o.title || id, pass ? '通过' : '驳回', reason);
    return o;
  }

  /* ---------- 学情（班级视角） ---------- */
  function classProgress(cls) {
    /* 只有学员视角才把「自己」单列、取真实学习进度；
       教员 / 管理员视角下所有学员统一按模拟进度，避免把登录者误算成滞后学员
       （DB.me 固定为学员李慕辰，教员视角下他没有学习记录，否则会显示 0%） */
    const me = App.getRole && App.getRole() === 'student' ? ((DB.me && DB.me.name) || '') : '';
    const real = (function () {
      const arr = learnable().map(c => c.pr);
      return arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;
    })();
    const list = (cls.students || []).map(s => {
      const h = hash(cls.gid + s.name);
      const pr = (me && s.name === me) ? real : 55 + (h % 45);
      return {
        name: s.name, post: s.post, pr: pr,
        hours: Math.round(pr / 100 * 40 * 10) / 10,
        rate: 68 + (h % 28), risk: pr < 60 ? 'red' : (pr < 80 ? 'amber' : 'green')
      };
    });
    const avg = list.length ? Math.round(list.reduce((a, b) => a + b.pr, 0) / list.length) : 0;
    return { avg: avg, list: list, risk: list.filter(x => x.risk !== 'green').length };
  }

  /* ---------- 今日任务（与工作台共用） ---------- */
  function addToday(t, from, extra) {
    let arr = load(K.today, []);
    if (arr.some(x => x.t === t)) return false;
    arr.unshift(Object.assign({ t: t, from: from || '课程学习', hour: 0 }, extra || {}));
    save(K.today, arr.slice(0, 20));
    return true;
  }
  /* 简单的 CSV 文本拼接，便于导出花名册 / 成绩单 / 大纲 */
  function csv(rows) {
    return '\ufeff' + rows.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  }

  /* ---------- 各类统计管理表格：适用范围三级树 / 员工培训档案 / 证书 / 开岗放权 ----------
     这些台账都是「演示数据播种一次，之后一律以本地存储为准」，与题库 ques() 同口径 */
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function ledger(key, seedFn) {
    let lz = null;
    const all = () => {
      if (lz) return lz;
      const saved = load(key, null);
      if (saved) { lz = saved; return lz; }
      lz = clone(seedFn() || []);
      save(key, lz);
      return lz;
    };
    const flush = () => save(key, lz);
    return {
      all: all,
      find: id => all().filter(x => x.id === id)[0] || null,
      patch(id, patch) { const x = all().filter(y => y.id === id)[0]; if (x) { Object.assign(x, patch); flush(); } return x; },
      add(obj) { all().unshift(obj); flush(); return obj; },
      remove(id) { const i = all().map(x => x.id).indexOf(id); if (i >= 0) { all().splice(i, 1); flush(); } },
      /* 按条件清一批（如某人被删时连带清他的证书与放权记录），返回清掉几条 */
      removeBy(fn) { const keep = all().filter(x => !fn(x)); const n = all().length - keep.length; if (n) { lz = keep; flush(); } return n; }
    };
  }

  const staffRec = ledger(K.staff, () => DB.staff);
  const certRec = ledger(K.cert, () => DB.certLedger);
  const relRec = ledger(K.rel, () => DB.release);
  const trainRec = ledger(K.train, () => DB.trainLog);

  const staffAll = () => staffRec.all();
  const findStaff = id => staffRec.find(id);
  const patchStaff = (id, p) => staffRec.patch(id, p);
  const addStaff = obj => staffRec.add(obj);
  /* 删员工要连带清他的证书与放权记录，否则台账里会留下孤儿数据 */
  const removeStaff = id => {
    staffRec.remove(id);
    certRec.removeBy(c => c.staffId === id);
    relRec.removeBy(r => r.staffId === id);
  };

  const certAll = () => certRec.all();
  const findCert = id => certRec.find(id);
  const patchCert = (id, p) => certRec.patch(id, p);
  const addCert = obj => certRec.add(obj);
  const removeCert = id => certRec.remove(id);
  const certsOf = staffId => certRec.all().filter(c => c.staffId === staffId);

  const trainLogs = staffId => trainRec.all().filter(x => x.staffId === staffId);
  const trainLogsKind = (staffId, kind) => trainLogs(staffId).filter(x => x.kind === kind);
  const addTrainLog = obj => trainRec.add(obj);

  const relAll = () => relRec.all();
  const relOf = staffId => relRec.all().filter(r => r.staffId === staffId)[0] || null;
  const patchRelease = (id, p) => relRec.patch(id, p);
  const addRelease = obj => relRec.add(obj);

  const LEVEL_ORDER = ['无', '五级（初级）', '四级（中级）', '三级（高级）', '二级（技师）'];
  /* 员工档案的「安全职鉴等级」按文档取自证书管理模块的当前最高等级，不重复录一遍 */
  function topLevel(staffId) {
    return certsOf(staffId).filter(c => c.kind === '职鉴证书')
      .reduce((mx, c) => (LEVEL_ORDER.indexOf(c.level) > LEVEL_ORDER.indexOf(mx) ? c.level : mx), '无');
  }

  /* 个人信息里性别 / 年龄 / 出生日期 / 安检工龄不录入，按文档口径从身份证号与安检上岗时间派生 */
  function yearsFrom(d) {
    const s = String(d || '');
    if (s.length < 10) return 0;
    const y = +s.substr(0, 4), m = +s.substr(5, 2), dy = +s.substr(8, 2);
    const n = new Date();
    let a = n.getFullYear() - y;
    if (n < new Date(n.getFullYear(), m - 1, dy)) a--;
    return Math.max(0, a);
  }
  function birthOf(idNo) {
    const s = String(idNo || '');
    return s.length >= 14 ? (s.substr(6, 4) + '-' + s.substr(10, 2) + '-' + s.substr(12, 2)) : '';
  }
  /* 身份证第 17 位奇数为男、偶数为女 */
  function sexOf(idNo) {
    const c = String(idNo || '').substr(16, 1);
    return /[0-9]/.test(c) ? (parseInt(c, 10) % 2 ? '男' : '女') : '';
  }
  const ageOf = idNo => yearsFrom(birthOf(idNo));
  /* 安检从业工龄：从首次按安检岗录入的时间起算，每年累计 +1 */
  const seniorityOf = s => (String(s.post || '') === '安检岗' ? yearsFrom(s.secHire || s.hire) : 0);

  /* 放权状态从记录派生，不额外存字段：没放过权 → 待放权；当前还在某段停岗期内 → 停岗；其余 → 放权 */
  function relStatus(rec) {
    const today = new Date().toISOString().slice(0, 10);
    const posts = (rec && rec.posts) || [], stops = (rec && rec.stops) || [];
    if (!posts.length) return { t: '待放权', c: 'tag-blue' };
    /* 停岗结束当天即视为恢复权限，所以用 > 而不是 >=，否则复权当天仍显示停岗 */
    if (stops.filter(s => !s.to || String(s.to) > today).length) return { t: '停岗', c: 'tag-gray' };
    return { t: '放权', c: 'tag-green' };
  }
  /* 放权状态按文档写成「最早放权时间 + 停岗次数」 */
  function relSummary(rec) {
    const posts = (rec && rec.posts) || [], stops = (rec && rec.stops) || [];
    if (!posts.length) return '待放权';
    const first = posts.map(p => p.time).sort()[0];
    return first + (stops.length ? '（停岗 ' + stops.length + ' 次）' : '');
  }

  /* 适用范围三级目录树：建立培训班的必填项，三级叶子才是实际取值 */
  function scopeTree() {
    let lz = load(K.scope, null);
    if (!lz) { lz = clone(DB.scopeTree || []); save(K.scope, lz); }
    return lz;
  }
  /* 三级叶子拉平（带一二级名），下拉直接拿这组值 */
  function scopeFlat() {
    const out = [];
    scopeTree().forEach(a => (a.ch || []).forEach(b => (b.ch || []).forEach(c =>
      out.push({ id: c.id, t: c.t, p1: a.t, p2: b.t }))));
    return out;
  }
  const scopeLeaves = () => scopeFlat().map(x => x.t);
  const scopeName = id => { const f = scopeFlat().filter(x => x.id === id)[0]; return f ? f.p1 + ' / ' + f.p2 + ' / ' + f.t : ''; };
  /* 单位自定义：在指定的二级分类下追加一个三级节点 */
  function addScopeLeaf(p1Id, p2Id, name) {
    const tree = scopeTree();
    const a = tree.filter(x => x.id === p1Id)[0];
    if (!a) return null;
    const b = (a.ch || []).filter(x => x.id === p2Id)[0];
    if (!b) return null;
    const node = { id: 'SC' + Date.now().toString(36), t: name };
    (b.ch = b.ch || []).push(node);
    save(K.scope, tree);
    return node;
  }

  /* 证书有效期状态：复审日即有效期（职鉴三年一复审）。证书台账与开岗放权页共用一份判断 */
  function certStateOf(c) {
    const d = (c && c.review) || '';
    if (!d) return { t: '无期限', c: 'tag-gray' };
    const today = new Date().toISOString().slice(0, 10);
    if (d < today) return { t: '已过期', c: 'tag-red' };
    const soon = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
    return d <= soon ? { t: '30 天内到期', c: 'tag-amber' } : { t: '有效', c: 'tag-green' };
  }
  /* 放权的前置条件：必须持有未过期的职鉴证书 */
  function certValid(staffId) {
    const zw = certsOf(staffId).filter(c => c.kind === '职鉴证书');
    if (!zw.length) return { ok: false, msg: '未持有职鉴证书', lv: '无' };
    const live = zw.filter(c => certStateOf(c).t !== '已过期');
    if (!live.length) return { ok: false, msg: '职鉴证书已过期：' + zw.map(c => c.level).join('、'), lv: topLevel(staffId) };
    return { ok: true, msg: live.map(c => c.level).join('、'), lv: topLevel(staffId) };
  }

  /* ---------- 第五章：各级行政角色的管理统计表 ----------
     单位负责人 > 培训部门 / 科室 > 业务部门 > 业务科队 > 业务班组。
     差别只在统计范围：培训部门管全公司，业务部门及以下只看辖下。
     凡与"当年"相关的口径（新招 / 转岗 / 晋级 / 降岗 / 培训班 / 缺训）都按 year 取，可查往年。 */
  const ORG_LEVELS = [
    { k: 'unit', n: '单位负责人', short: '单位', field: null },
    { k: 'train', n: '培训部门 / 科室', short: '培训部门', field: null },
    { k: 'biz', n: '业务部门', short: '业务部门', field: 'dept' },
    { k: 'section', n: '业务科队', short: '业务科队', field: 'section' },
    { k: 'group', n: '业务班组', short: '业务班组', field: 'group' }
  ];
  /* 文档：五级安检员证书＝验证、手检、引导、维序；四 / 三 / 二级＝开机、开包、验证、手检、引导、维序 */
  const POSTS_BY_LEVEL = {
    '五级（初级）': ['验证', '手检', '引导', '维序'],
    '四级（中级）': ['开机', '开包', '验证', '手检', '引导', '维序'],
    '三级（高级）': ['开机', '开包', '验证', '手检', '引导', '维序'],
    '二级（技师）': ['开机', '开包', '验证', '手检', '引导', '维序']
  };
  const PROMOTE = [['五级（初级）', '无晋五'], ['四级（中级）', '五晋四'],
    ['三级（高级）', '四晋三'], ['二级（技师）', '三晋二']];
  const SEC_MAJORS = ['安全检查', '民航安全技术管理'];
  const pct2 = (a, b) => (b ? Math.round(a / b * 1000) / 10 : 0);
  const uniq2 = arr => arr.filter((v, i, a) => a.indexOf(v) === i);
  const yrOf = d => String(d || '').slice(0, 4);
  const todayISO = () => new Date().toISOString().slice(0, 10);

  function orgValues(levelKey) {
    const lv = ORG_LEVELS.filter(x => x.k === levelKey)[0];
    if (!lv || !lv.field) return [];
    const seen = [];
    staffAll().forEach(s => { const v = s[lv.field]; if (v && seen.indexOf(v) < 0) seen.push(v); });
    return seen;
  }
  /* 可查年份：近五年，补上证书与培训记录里出现过的年份 */
  function statYears() {
    const set = {};
    const now = new Date().getFullYear();
    for (let y = now; y >= now - 4; y--) set[y] = 1;
    certRec.all().forEach(c => { if (yrOf(c.issue)) set[yrOf(c.issue)] = 1; });
    trainRec.all().forEach(x => { if (yrOf(x.from)) set[yrOf(x.from)] = 1; });
    return Object.keys(set).map(Number).sort((a, b) => b - a);
  }

  function statOf(levelKey, org, year) {
    const lv = ORG_LEVELS.filter(x => x.k === levelKey)[0] || ORG_LEVELS[0];
    const y = String(year || new Date().getFullYear());
    const allStaff = staffAll();
    const staff = (lv.field && org) ? allStaff.filter(s => s[lv.field] === org) : allStaff;
    const ids = staff.map(s => s.id);
    const has = id => ids.indexOf(id) >= 0;
    const relOf = id => relRec.all().filter(r => r.staffId === id)[0] || { posts: [], stops: [] };
    const certsOfId = id => certRec.all().filter(c => c.staffId === id);
    const logsY = trainRec.all().filter(x => yrOf(x.from) === y);

    /* 1. 人员构成：各级别人数及占比（分母＝参加安检培训的人数） */
    const byLevel = LEVEL_ORDER.map(L => ({ t: L, n: staff.filter(s => topLevel(s.id) === L).length }));
    const trained = staff.filter(s => trainRec.all().some(x => x.staffId === s.id)).length;

    /* 2. 等级 × 开岗权限交叉人数——文档各章反复出现的那张核心表 */
    const matrix = LEVEL_ORDER.map(L => {
      const need = POSTS_BY_LEVEL[L] || [];
      const grp = staff.filter(s => topLevel(s.id) === L);
      return { lv: L, n: grp.length,
        cols: need.map(p => ({ post: p, have: grp.filter(s => (relOf(s.id).posts || []).some(x => x.post === p)).length })) };
    });

    /* 3. 晋级（按证书发放时间）/ 降岗 / 转安检岗 / 新招 */
    const promote = PROMOTE.map(p => ({ t: p[1], lv: p[0],
      n: staff.filter(s => certsOfId(s.id).some(c => c.kind === '职鉴证书' && c.level === p[0] && yrOf(c.issue) === y)).length }));
    const demote = staff.filter(s => (relOf(s.id).stops || []).some(x => yrOf(x.from) === y)).length;
    const transfer = staff.filter(s => yrOf(s.secHire) === y).length;
    const hired = staff.filter(s => yrOf(s.hire) === y).length;

    /* 4. 符合晋级培训条件人数（含学历与安检工龄规则） */
    const secY = s => { const t = yrOf(s.secHire); return t ? (+y - +t) : 0; };
    const eduOk = (s, kind) => {
      const edu = s.edu || '', mj = SEC_MAJORS.indexOf(s.major) >= 0;
      return kind === 'mjUp' ? mj && ['中专', '大专', '本科', '硕士'].indexOf(edu) >= 0
        : !mj && ['大专', '本科', '硕士'].indexOf(edu) >= 0;
    };
    const eligible = [
      { t: '符合五晋四', n: staff.filter(s => topLevel(s.id) === '五级（初级）'
          && secY(s) >= (eduOk(s, 'mjUp') || eduOk(s, 'collNon') ? 1 : 2)).length,
        rule: '持五级证 + 安检岗满 2 年；中专以上本专业、大专以上非本专业为 1 年' },
      { t: '符合四晋三', n: staff.filter(s => topLevel(s.id) === '四级（中级）'
          && (secY(s) >= 3 || (eduOk(s, 'mjUp') && secY(s) >= 1))).length,
        rule: '持四级证 + 安检岗满 3 年；大专以上本专业为 1 年' },
      { t: '符合三晋二', n: staff.filter(s => topLevel(s.id) === '三级（高级）' && secY(s) >= 9).length,
        rule: '持三级证 + 安检岗满 9 年' }
    ];

    /* 5. 缺训（当年完全没培训，已补训的不算）/ 补训 */
    const noTrain = staff.filter(s => !logsY.some(x => x.staffId === s.id)).length;
    const resit = staff.filter(s => logsY.some(x => x.staffId === s.id && x.kind === '补训记录')).length;
    /* 晋级未通过：参加了当年晋级培训但证书等级没变 */
    const promoteFail = staff.filter(s => {
      const got = certsOfId(s.id).filter(c => c.kind === '职鉴证书' && yrOf(c.issue) === y);
      const learner = logsY.some(x => x.staffId === s.id && /晋级|取证|晋/.test(x.course || ''));
      return learner && !got.length;
    }).length;

    /* 6. 培训班完成情况：计划开班＝当年录入的培训班数，完成开班＝已结课数 */
    const names = staff.map(s => s.name);
    const cls = classes().filter(c => yrOf(c.start) === y
      && (c.students || []).some(s => names.indexOf(s.name) >= 0));
    let planHour = 0, doneHour = 0;
    const clsRows = cls.map(c => {
      const cs = clsCourses(c) || [];
      const ph = cs.reduce((a, x) => a + (+x.hour || 0), 0);
      const pg = (classProgress(c) || {}).avg || 0;
      planHour += ph; doneHour += ph * pg / 100;
      const cnt = (c.students || []).length;
      const ws = clsWeights(c);
      return { name: c.name, teacher: c.teacher || '—', start: String(c.start || '').slice(0, 10),
        end: String(c.end || '').slice(0, 10),
        status: c.status, courses: cs.length, courseT: cs.map(x => x.t).join('、'),
        planH: ph, prog: pg, cnt: cnt, scope: scopeName(c.scopeId),
        passed: Math.round(cnt * pg / 100),
        score: clsScore(c).score, wsum: clsWeightSum(c),
        wtxt: ws.map(x => x.t + ' ' + x.w + '%').join('、') };
    });
    const clsDone = cls.filter(c => c.status === '已结业').length;

    /* 7. 教学完成情况：按教员汇总授课人次 / 负责班数 / 课时 / 课程数 / 通过率 */
    const teachBy = {};
    logsY.filter(x => has(x.staffId)).forEach(x => {
      const k = x.teacher || '—';
      const g = teachBy[k] = teachBy[k] || { teacher: k, n: 0, hours: 0, pass: 0, courses: [], cls: [] };
      g.n++; g.hours += parseFloat(x.hours) || 0;
      if (x.result === '合格') g.pass++;
      if (x.course && g.courses.indexOf(x.course) < 0) g.courses.push(x.course);
      if (x.cls && g.cls.indexOf(x.cls) < 0) g.cls.push(x.cls);
    });
    const teachRows = Object.keys(teachBy).map(k => { const g = teachBy[k];
      return { teacher: k, n: g.n, hours: Math.round(g.hours * 10) / 10, clsN: g.cls.length,
        courseN: g.courses.length, courses: g.courses.join('、'), cls: g.cls.join('、'), pass: pct2(g.pass, g.n) }; });

    /* 8. 复审复训：概况按等级 + 危险品；明细为当前最高级别证书的复审情况 */
    const review = LEVEL_ORDER.map(L => ({ t: L, n: staff.filter(s => topLevel(s.id) === L).length,
      retrained: staff.filter(s => topLevel(s.id) === L && logsY.some(x => x.staffId === s.id)).length }))
      .concat([{ t: '危险品', n: staff.filter(s => certsOfId(s.id).some(c => c.kind === '危险品证书')).length, retrained: 0 }]);
    const reviewRows = staff.map(s => {
      const zw = certsOfId(s.id).filter(c => c.kind === '职鉴证书');
      if (!zw.length) return null;
      const L = topLevel(s.id);
      const top = zw.filter(c => c.level === L)[0] || zw[0];
      const lg = logsY.filter(x => x.staffId === s.id)[0];
      return { staff: s.name, lv: L, no: top.no, issue: top.issue, review: top.review,
        st: certStateOf(top), retrained: !!lg, op: lg ? opTotal(L, lg) : null };
    }).filter(Boolean);

    /* 9. 开岗放权：已放权 / 待放权（有资格未放单）/ 停岗 */
    const powerRows = staff.map(s => {
      const rec = relOf(s.id);
      const posts = rec.posts || [];
      const need = POSTS_BY_LEVEL[topLevel(s.id)] || [];
      const missing = need.filter(p => posts.map(x => x.post).indexOf(p) < 0);
      const stopping = (rec.stops || []).filter(x => !x.to || String(x.to) > todayISO());
      /* 文档口径：「待放权」＝持有岗位资格但尚未开岗放单，所以只看有没有放过单；
         放了部分岗位的仍算已放权，未放齐的岗位记在 missing 里单独提示 */
      const t = !posts.length ? '待放权' : stopping.length ? '停岗' : '已放权';
      return { staff: s.name, lv: topLevel(s.id), posts: posts, missing: missing,
        stopN: (rec.stops || []).length, t: t };
    });
    const powerCount = { done: powerRows.filter(p => p.t === '已放权').length,
      wait: powerRows.filter(p => p.t === '待放权').length,
      stop: powerRows.filter(p => p.t === '停岗').length };

    /* 10. 学员本年度学习进度（班组概览用） */
    const progress = staff.map(s => {
      const own = logsY.filter(x => x.staffId === s.id);
      const hours = own.reduce((a, x) => a + (parseFloat(x.hours) || 0), 0);
      return { staff: s.name, lv: topLevel(s.id), clsN: uniq2(own.map(x => x.cls)).length,
        hours: Math.round(hours * 10) / 10,
        pass: pct2(own.filter(x => x.result === '合格').length, own.length),
        t: !own.length ? '未开始' : own.every(x => x.result === '合格') ? '已完成' : '进行中' };
    });

    return { level: lv, org: org || lv.short, year: y, staff: staff, allCount: allStaff.length,
      byLevel: byLevel, trained: trained, trainedPct: pct2(trained, staff.length),
      matrix: matrix, promote: promote, promoteTotal: promote.reduce((a, p) => a + p.n, 0),
      promoteFail: promoteFail, demote: demote, transfer: transfer, hired: hired,
      eligible: eligible, noTrain: noTrain, resit: resit,
      clsTotal: cls.length, clsDone: clsDone, clsRate: pct2(clsDone, cls.length),
      clsRows: clsRows, planHour: Math.round(planHour * 10) / 10,
      doneHour: Math.round(doneHour * 10) / 10, hourRate: pct2(doneHour, planHour),
      teachRows: teachRows, review: review, reviewRows: reviewRows,
      powerCount: powerCount, powerRows: powerRows, progress: progress };
  }

  /* 实操合计成绩：文档第七部分第 5 节。初级（五级）＝ 验证 + 人身 + 开包；
     中级 / 高级（四级 / 三级）＝（图像 + 验证 + 人身 + 开包）/ 2；合计超过 70 分方为合格 */
  function opTotal(level, s) {
    const n = k => (s[k] === '' || s[k] == null ? null : +s[k]);
    const primary = /五级|初级/.test(level || '');
    const keys = primary ? ['verify', 'body', 'bag'] : ['image', 'verify', 'body', 'bag'];
    /* 四科 / 三科缺一科就不出分，避免把没录的分当 0 算进去 */
    if (keys.filter(k => n(k) != null).length !== keys.length) return null;
    const sum = keys.reduce((a, k) => a + n(k), 0);
    /* 文档公式在各科满分时的取值：初级三项累加满 300；中级 / 高级四项累加再除以 2 满 200。
       录入用的是百分制，所以要归一回百分制——否则初级算出 240 分，跟「超过 70 分合格」根本不是一把尺子 */
    return Math.round((primary ? sum : sum / 2) / (primary ? 300 : 200) * 1000) / 10;
  }
  const OP_PASS = 70;

  /* 补考：课程加试卷时可设允许补考与补考时效；补考通过后不能再补考；
     有补考试卷用补考试卷，无补考试卷用正考试卷 */
  const RESIT_KIND = ['允许补考', '不允许补考'];
  function resitable(exam) { return String((exam && exam.resit) || '不允许补考') === '允许补考'; }

  /* ---------- 补考记录（文档第七章第 2 节）----------
     规则：① 是否允许补考 + 补考时效在课程加入试卷时设置；
           ② 补考次数不限制，但补考成绩通过后不能再补考；
           ③ 有补考试卷用补考试卷，无补考试卷用正考试卷；
           ④ 记录补考通过的时间、科目和成绩；
           ⑤ 实操成绩补考由系统人为录入。 */
  function resitLogs() { return load(K.resit, []); }
  function myResitLogs(name) {
    const me = name || (DB.me && DB.me.name) || '李慕辰';
    return resitLogs().filter(l => l.name === me);
  }
  /* 某场考核我是否已补考通过——通过后不能再补 */
  function resitPassed(gid, name) {
    const me = name || (DB.me && DB.me.name) || '李慕辰';
    return resitLogs().some(l => l.gid === gid && l.name === me && l.pass);
  }
  /* 补考试卷：有补考卷用补考卷，没有就退回正考卷 */
  function resitPaper(exam) {
    return (exam && exam.resitPaper) || (exam && exam.title) || '正考试卷';
  }
  function addResitLog(o) {
    const list = resitLogs();
    const r = { gid: o.gid || '', name: o.name || ((DB.me && DB.me.name) || '李慕辰'),
      subject: o.subject || '', score: (o.score === '' || o.score == null) ? null : +o.score,
      pass: !!o.pass, at: o.at || now() };
    list.push(r); save(K.resit, list); return r;
  }
  /* 补考时效：留空＝随时可补；填了天数＝正考结束满 N 天后才可申请 */
  function resitReady(exam, firstAt) {
    if (!resitable(exam)) return false;
    const d = +exam.resitAfter || 0;
    if (!d) return true;
    const t0 = new Date(String(firstAt || '').slice(0, 19).replace(' ', 'T')).getTime();
    if (isNaN(t0)) return true;
    return (Date.now() - t0) >= d * 86400000;
  }
  /* 最早可补考的日期（正考时间 + 时效天数）；随时可补时返回空串 */
  function resitOpenAt(exam, firstAt) {
    const d = +exam.resitAfter || 0;
    if (!d) return '';
    const t0 = new Date(String(firstAt || '').slice(0, 19).replace(' ', 'T')).getTime();
    if (isNaN(t0)) return '';
    return new Date(t0 + d * 86400000).toISOString().slice(0, 10);
  }

  /* ---------- 培训班期限与重新开放（文档第七章第 4 节）----------
     培训班有固定期限（cls.end），超期后本班课程关闭；因休假等原因缺训的人员可申请重新开放：
     ① 学员提交申请（写明原因）→ ② 系统以短信＋站内消息通知培训班负责人
     → ③ 负责人审批 → ④ 通过后该班所有课程对申请人重新开放，且保留原来的学习记录
     → ⑤ 培训结束后，该学员的记录不再进培训记录，只进补训记录。 */
  function clsExpired(cls) {
    const e = String((cls && cls.end) || '').slice(0, 10);
    return !!e && e < today();
  }
  /* 距截止还剩几天（负数＝已超期）；无期限（end 为空）返回 null */
  function clsDaysLeft(cls) {
    const e = String((cls && cls.end) || '').slice(0, 10);
    if (!e) return null;
    const d = new Date(e).getTime() - new Date(today()).getTime();
    return isNaN(d) ? null : Math.round(d / 86400000);
  }
  function reopenReqs() { return load(K.reopen, []); }
  function clsReopenReqs(gid) {
    return reopenReqs().filter(r => r.cls === gid)
      .sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  }
  function myReopenReqs(staffId) {
    const me = staffId || (DB.me && DB.me.id) || '';
    return reopenReqs().filter(r => r.staffId === me)
      .sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  }
  /* 我在这班的申请记录（取最新一条），没有则返回 null */
  function reopenOf(gid, staffId) {
    const me = staffId || (DB.me && DB.me.id) || '';
    const rs = reopenReqs().filter(r => r.cls === gid && r.staffId === me);
    return rs.length ? rs[rs.length - 1] : null;
  }
  function addReopenReq(o) {
    const list = reopenReqs();
    const r = { id: uid('RO'), cls: o.cls || '',
      staffId: o.staffId || ((DB.me && DB.me.id) || ''),
      staff: o.staff || ((DB.me && DB.me.name) || '李慕辰'),
      reason: o.reason || '', state: '待审批', at: now(), by: '', atD: '' };
    list.push(r); save(K.reopen, list); return r;
  }
  /* 负责人审批：ok=true 通过（课程重新开放），ok=false 驳回 */
  function decideReopen(id, ok, by) {
    const list = reopenReqs(), i = list.findIndex(x => x.id === id);
    if (i < 0) return null;
    list[i].state = ok ? '已通过' : '已驳回';
    list[i].by = by || ((DB.me && DB.me.name) || '吴明');
    list[i].atD = now();
    save(K.reopen, list); return list[i];
  }
  /* 该培训班是否对某人开放：未超期，或已批准重新开放 */
  function clsOpenTo(cls, staffId) {
    if (!cls) return false;
    if (!clsExpired(cls)) return true;
    const r = reopenOf(cls.gid, staffId);
    return !!(r && r.state === '已通过');
  }

  /* ---------- 培训班类别字典（文档第七章第 1 / 3 条）----------
     「增加培训班类别（不分行业）」「允许单位自定义培训类别」：
     类别不再写死在代码里，改为可维护的字典，单位可自行增删改。
     删除已被引用的类别时会被拦下，避免既有培训班失去类别。 */
  /* 培训班类别按岗位序列分：建班时直接选「这批人是什么岗」，不再按培训性质分 */
  const CLS_TYPE_DEF = ['安检员', '高级安检员', '指挥员', '高级指挥员', '教员'];
  function clsTypes() {
    const l = load(K.clsType, null);
    return (l && l.length) ? l : CLS_TYPE_DEF.slice();
  }
  function setClsTypes(list) {
    save(K.clsType, (list || []).map(s => String(s || '').trim()).filter(Boolean));
    return clsTypes();
  }
  /* 各类别被多少培训班引用（字典删除时用于拦截） */
  function clsTypeUsed() {
    const m = {};
    classes().forEach(c => { const t = String(c.type || ''); if (t) m[t] = (m[t] || 0) + 1; });
    return m;
  }

  /* ---------- 站内消息落盘（文档第七章第 4 节：平台消息告知负责人）----------
     DB.messages 是 data.js 里的静态演示数据、没有持久化；运行时产生的通知
     （如「重新开放申请待审批」）单独存在 localStorage，读取时与静态数据合并。 */
  function extraMsgs() { return load(K.msg, []); }
  function pushMsg(m) {
    const list = extraMsgs();
    list.unshift(m); save(K.msg, list); return list;
  }
  function allMsgs() { return (DB.messages || []).concat(extraMsgs()); }

  /* ---------- 租户管理（平台运营侧：tenant.html 与 admin.html 共用同一份） ----------
     DB.admin.tenants 是内置的只读台账，任何「编辑」「授权」「开通」都落到 localStorage，
     读取时叠加覆盖层。两页共用，避免运营月报导出的是改之前的旧数据。 */
  const K_ADD = 'demo_tenants', K_EDIT = 'demo_tenant_edit', K_MODS = 'demo_tenant_mods';
  const TENANT_TAG = { '正常': 'tag-green', '试用': 'tag-blue', '已停用': 'tag-gray' };
  /* 平台运营 / 系统管理是平台侧自身的功能（运营总览、租户管理…），
     把「租户管理」开放给租户本身没有意义，标了 plat 的组只参与清单展示，不进可勾选清单。
     二级菜单的父项（教学管理 / 图像管理）本身也是一个可勾选的一级模块：勾它等于整块开通，
     此时只记父项一个 key；单独勾其中一部分时，退化为按子项逐个记。 */
  const LEAVES = [];      // 叶子：一个具体页面
  const PARENTS = [];     // 带 subs 的父项：一个一级模块
  const ORDER = [];       // 菜单里的完整顺序，父项排在其子项之前
  DB.admin.modules.forEach(g => {
    if (g.plat) return;
    (g.items || []).forEach(it => {
      if (it.subs) {
        PARENTS.push({ n: it.n, k: it.k, g: g.g, children: it.subs.map(s => s.k),
                       childrenName: it.subs.map(s => s.n) });
        ORDER.push(it.k);
        it.subs.forEach(s => { LEAVES.push({ n: s.n, k: s.k, h: s.h, g: g.g, parent: it.k, dft: !!s.dft }); ORDER.push(s.k); });
      } else { LEAVES.push({ n: it.n, k: it.k, h: it.h, g: g.g, parent: '', dft: !!it.dft }); ORDER.push(it.k); }
    });
  });
  const MOD_NAME = {};
  LEAVES.forEach(l => { MOD_NAME[l.k] = l.n; });
  PARENTS.forEach(p => { MOD_NAME[p.k] = p.n; });
  const parentOf = k => PARENTS.filter(p => p.k === k)[0];
  const childOf = k => PARENTS.filter(p => p.children.indexOf(k) >= 0)[0];
  /* 所有可授权单元：能被单独勾选的最小粒度 —— 父项 + 不属于任何父项的叶子 */
  const ALL_KEYS = ORDER.filter(k => parentOf(k) || !childOf(k));
  /* 子项全部勾上时收敛为父项一个 key，避免「教学管理」和它的三个子页面在授权文件里重复出现 */
  function normalizeMods(keys) {
    let out = keys.filter(k => MOD_NAME[k]);
    PARENTS.forEach(p => {
      if (out.indexOf(p.k) >= 0 || p.children.every(c => out.indexOf(c) >= 0)) {
        out = out.filter(k => p.children.indexOf(k) < 0 && k !== p.k);
        out.push(p.k);
      }
    });
    return ORDER.filter(k => out.indexOf(k) >= 0);
  }
  /* 展开成叶子，用于「勾了教学管理」时知道实际开通哪几个页面 */
  function expandMods(keys) {
    const out = [];
    keys.forEach(k => {
      const p = parentOf(k);
      if (p) p.children.forEach(c => { if (out.indexOf(c) < 0) out.push(c); });
      else if (out.indexOf(k) < 0) out.push(k);
    });
    return ORDER.filter(k => out.indexOf(k) >= 0);
  }
  /* 默认开通项 + 套餐。套餐只用于内置租户的默认勾选（data.js 的 pack）与开通向导的初始勾选 */
  const BASE_KEYS = LEAVES.filter(l => l.dft).map(l => l.k);
  const STD_EXTRA = ['contest', 'teacherHome', 'teach', 'question', 'paper', 'img',
                     'org', 'clock', 'report', 'roster', 'archive', 'cert-mg', 'sched', 'notice'];
  /* game：定制套餐 —— 中国国际货运航空只买游戏板块（游戏中心 + 游戏管理） */
  const PACKS = { base: BASE_KEYS, std: BASE_KEYS.concat(STD_EXTRA), game: ['contest', 'gm'], all: ALL_KEYS.slice() };
  function packKeys(p) { return PACKS[p] || PACKS.base; }

  function tenants() {
    const patch = load(K_EDIT, {});
    /* 新开通的排在最前，否则开完看不到自己刚建的那条 */
    const list = load(K_ADD, []).map((t, i) => Object.assign({ id: 'N' + i, i: '—', u: 0, s: '试用', c: 'tag-blue' }, t))
      .concat(DB.admin.tenants.map((t, i) => Object.assign({ id: 'T' + i }, t)));
    list.forEach(t => { if (patch[t.id]) Object.assign(t, patch[t.id]); });
    return list;
  }
  function tenantById(id) { return tenants().filter(t => t.id === id)[0]; }
  /* 模块清单调整过（旧的 AI 助理 / AR VR / 人身检查等已下线），
     本地记录里若还留着已不存在的 key，这里过滤掉，避免勾选状态和模块清单对不上 */
  function tenantMods(t) {
    const saved = load(K_MODS, {})[t.id];
    return saved ? normalizeMods(saved) : normalizeMods(packKeys(t.pack));
  }
  function patchTenant(id, fields) { const p = load(K_EDIT, {}); p[id] = Object.assign({}, p[id], fields); save(K_EDIT, p); }
  function setTenantMods(id, keys) { const m = load(K_MODS, {}); m[id] = keys; save(K_MODS, m); }
  function tenantTag(s) { return TENANT_TAG[s] || 'tag-gray'; }
  /* 表格「已开通模块」列宽度有限，全开通时几十项铺不下，超过 4 项折叠成「等 N 项」 */
  function modsText(keys) {
    if (!keys.length) return '未开通';
    const names = keys.map(k => MOD_NAME[k] || k);
    return names.length <= 4 ? names.join('、') : names.slice(0, 3).join('、') + ' 等 ' + names.length + ' 项';
  }
  /* keys 由调用方按所选套餐算好传进来 */
  function addTenant(rec, keys) { const a = load(K_ADD, []); a.unshift(rec); save(K_ADD, a); setTenantMods(rec.id, keys || packKeys(rec.pack)); }

  return {

    tenants: tenants, tenantById: tenantById, tenantMods: tenantMods, patchTenant: patchTenant,
    setTenantMods: setTenantMods, tenantTag: tenantTag, modsText: modsText, addTenant: addTenant,
    PACKS: PACKS, packKeys: packKeys, LEAVES: LEAVES, MOD_NAME: MOD_NAME, PARENTS: PARENTS,
    normalizeMods: normalizeMods, expandMods: expandMods,

    K: K, load: load, save: save, uid: uid, now: now, today: today, hash: hash, itemMeta: itemMeta,
    courses: courses, learnable: learnable, find: find, addCourse: addCourse, patchCourse: patchCourse, removeCourse: removeCourse,
    auditStatus: auditStatus, pubStatus: pubStatus, courseStatus: courseStatus,
    syllabus: syllabus, lessonsOf: lessonsOf, lessonPool: lessonPool, flatLessons: flatLessons, totalSec: totalSec,
    modMediaOf: modMediaOf, modHasMedia: modHasMedia, setModMedia: setModMedia, useMatOnMod: useMatOnMod,
    MEDIA: MEDIA, mediaMeta: mediaMeta, mediaOf: mediaOf, hasMedia: hasMedia, setMedia: setMedia, saveSyl: saveSyl,
    storeChars: storeChars, canStore: canStore,
    putFile: putFile, getFile: getFile, delFiles: delFiles, fileUrl: fileUrl,
    materials: materials, findMat: findMat, addMat: addMat, patchMat: patchMat, removeMat: removeMat, updateMat: updateMat,
    matUsage: matUsage, useMat: useMat,
    /* 图库 / 图像包 / 图像试卷 / 我的审核 */
    IMG_LIBS: IMG_LIBS, IMG_CATS: IMG_CATS, CAT_ELEM: CAT_ELEM, catLib: catLib, IMG_DEVICES: IMG_DEVICES, IMG_VIEWS: IMG_VIEWS, IMG_TYPES: IMG_TYPES, IMG_MODES: IMG_MODES,
    CAT_TREE: CAT_TREE, catTree: catTree, catKinds: catKinds, catSubs: catSubs,
    catKindOf: catKindOf, catKindName: catKindName, catElems: catElems, cat1Of: cat1Of, cat3Of: cat3Of, catText: catText,
    imgCats: imgCats, imgLibName: imgLibName, imgElems: imgElems, elemName: elemName, imgHtml: imgHtml,
    imgItems: imgItems, imgFind: imgFind, imgAdd: imgAdd, imgPatch: imgPatch, imgRemove: imgRemove,
    imgLibStats: imgLibStats, imgCatStats: imgCatStats,
    imgPacks: imgPacks, findPack: findPack, addPack: addPack, patchPack: patchPack, removePack: removePack, packImgs: packImgs,
    IEX_QTYPE: IEX_QTYPE, IEX_SCORE: IEX_SCORE, IEX_COUNT: IEX_COUNT, IEX_STATUS: IEX_STATUS,
    imgExams: imgExams, findImgExam: findImgExam, addImgExam: addImgExam, patchImgExam: patchImgExam, removeImgExam: removeImgExam,
    drawImgExamQs: drawImgExamQs,
    QB_STEP_NAME: QB_STEP_NAME, QB_FROM_NAME: QB_FROM_NAME, QB_STATUS: QB_STATUS,
    qbList: qbList, qbFind: qbFind, qbImg: qbImg, qbSteps: qbSteps, qbShotHTML: qbShotHTML,
    qbAnsText: qbAnsText, qbTypeNames: qbTypeNames, qbTypeName: qbTypeName,
    qbFrom: qbFrom, qbCat: qbCat, qbStatus: qbStatus,
    REVIEW_KINDS: REVIEW_KINDS, reviewAll: reviewAll, reviewList: reviewList, reviewMine: reviewMine,
    ques: ques, patchQue: patchQue, addQue: addQue, removeQue: removeQue,
    reviewDone: reviewDone, reviewLog: reviewLog, reviewObj: reviewObj, reviewSubmit: reviewSubmit, reviewDo: reviewDo, meName: meName,
    clsNotices: clsNotices, addNotice: addNotice,
    clsCourses: clsCourses, courseCls: courseCls, myClsStat: myClsStat,
    doneOf: doneOf, isDone: isDone, markDone: markDone, unDone: unDone, progressOf: progressOf, syncProgress: syncProgress,
    hours: hours, addHours: addHours, pushLog: pushLog, learnLog: learnLog,
    setWatch: setWatch, watchOf: watchOf, lastLearn: lastLearn, setLast: setLast,
    wrongList: wrongList, addWrong: addWrong,
    notes: notes, addNote: addNote, delNote: delNote,
    qas: qas, addQa: addQa, answerQa: answerQa, delQa: delQa,
    reviews: reviews, addReview: addReview, finish: finish, finishList: finishList,
    classes: classes, findCls: findCls, addCls: addCls, patchCls: patchCls, removeCls: removeCls,
    PLAN_KINDS: PLAN_KINDS, PLAN_STATUS: PLAN_STATUS, PLAN_NEXT: PLAN_NEXT,
    plans: plans, findPlan: findPlan, addPlan: addPlan, patchPlan: patchPlan, removePlan: removePlan,
    planCls: planCls, planProgress: planProgress, planYear: planYear,
    addStudent: addStudent, removeStudent: removeStudent, myClasses: myClasses,
    practices: practices, clsPractices: clsPractices, myPractices: myPractices,
    findPrac: findPrac, addPrac: addPrac, patchPrac: patchPrac, removePrac: removePrac,
    sceneRule: sceneRule, pracRule: pracRule, isPracOpen: isPracOpen,
    pracLogs: pracLogs, myPracLogs: myPracLogs, pracStat: pracStat, savePracLog: savePracLog, PRAC_TPL: PRAC_TPL,
    exams: exams, clsExams: clsExams, findExam: findExam, addExam: addExam, removeExam: removeExam, PAPER_TPL: PAPER_TPL,
    examUnitStats: examUnitStats,
    examLogs: examLogs, myExamLogs: myExamLogs, examStat: examStat, saveExamLog: saveExamLog,
    xrayLib: xrayLib, findImg: findImg, addImg: addImg, patchImg: patchImg, removeImg: removeImg,
    pkgList: pkgList, pkgFind: pkgFind, pkgSave: pkgSave, pkgDel: pkgDel,
    imgByFp: imgByFp, imgUsage: imgUsage, imgStats: imgStats,
    SCENE_TPL: SCENE_TPL, sceneTpl: sceneTpl, sceneRule: sceneRule,
    knowledge: knowledge, knFlat: knFlat, knName: knName, bindKn: bindKn,
    QTYPE: QTYPE, qbank: qbank, pracRule: pracRule,
    classProgress: classProgress, addToday: addToday, csv: csv,
    /* 各类统计管理表格：适用范围三级树 / 员工培训档案 / 证书 / 开岗放权 / 实操合计 */
    scopeTree: scopeTree, scopeFlat: scopeFlat, scopeLeaves: scopeLeaves, scopeName: scopeName, addScopeLeaf: addScopeLeaf,
    staffAll: staffAll, findStaff: findStaff, patchStaff: patchStaff, addStaff: addStaff, removeStaff: removeStaff,
    certAll: certAll, findCert: findCert, patchCert: patchCert, addCert: addCert, removeCert: removeCert, certsOf: certsOf,
    certStateOf: certStateOf, certValid: certValid,
    ORG_LEVELS: ORG_LEVELS, POSTS_BY_LEVEL: POSTS_BY_LEVEL,
    orgValues: orgValues, statYears: statYears, statOf: statOf,
    clsWeights: clsWeights, clsWeightSum: clsWeightSum,
    courseScore: courseScore, clsScore: clsScore, logScore: logScore,
    relAll: relAll, relOf: relOf, patchRelease: patchRelease, addRelease: addRelease, relStatus: relStatus, relSummary: relSummary,
    trainLogs: trainLogs, trainLogsKind: trainLogsKind, addTrainLog: addTrainLog,
    LEVEL_ORDER: LEVEL_ORDER, topLevel: topLevel, sexOf: sexOf, ageOf: ageOf, birthOf: birthOf, seniorityOf: seniorityOf,
    opTotal: opTotal, OP_PASS: OP_PASS, RESIT_KIND: RESIT_KIND, resitable: resitable,
    resitLogs: resitLogs, myResitLogs: myResitLogs, addResitLog: addResitLog,
    resitPassed: resitPassed, resitReady: resitReady, resitPaper: resitPaper, resitOpenAt: resitOpenAt,
    clsExpired: clsExpired, clsDaysLeft: clsDaysLeft, clsOpenTo: clsOpenTo,
    reopenReqs: reopenReqs, clsReopenReqs: clsReopenReqs, myReopenReqs: myReopenReqs,
    reopenOf: reopenOf, addReopenReq: addReopenReq, decideReopen: decideReopen,
    clsTypes: clsTypes, setClsTypes: setClsTypes, clsTypeUsed: clsTypeUsed,
    extraMsgs: extraMsgs, pushMsg: pushMsg, allMsgs: allMsgs,
    SYL: SYL
  };
})();
