/* =========================================================
 *  通用前端逻辑：布局挂载、图标、图表、AI 助理、交互组件
 * ========================================================= */
(function (global) {
  /* ---------------- 图标 ---------------- */
  const ICONS = {
    home: '<path d="M3 11.2 12 4l9 7.2V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    book: '<path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v16H7.5A2.5 2.5 0 0 0 5 20.5z"/><path d="M5 4.5v16"/><path d="M9 7h6M9 11h6"/>',
    clipboard: '<rect x="6" y="4" width="12" height="4" rx="1.2"/><path d="M8 6H5.5A1.5 1.5 0 0 0 4 7.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19V7.5A1.5 1.5 0 0 0 18.5 6H16"/><path d="M8 11h8M8 15h5"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5.5H5.5V8a3 3 0 0 0 2.6 3M16 5.5h2.5V8A3 3 0 0 1 16.1 11"/><path d="M10 15h4v3.5h-4z"/><rect x="7.5" y="18.5" width="9" height="2.5" rx="1"/>',
    building: '<rect x="4" y="3" width="12" height="18" rx="1.2"/><path d="M16 8h4v13"/><path d="M8 7h1M12 7h1M8 11h1M12 11h1M8 15h1M12 15h1"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    cert: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M7 9h10M7 12.5h6"/><path d="M12 16.5V21l-2.2-1.1L7.6 21v-4.5"/>',
    game: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 11v3M6 12.5h3M15.5 11.5h.01M17.5 13.5h.01"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.8 20c0-3.2 2.8-5.6 6.2-5.6S15.2 16.8 15.2 20"/><path d="M16.2 5.2a3.4 3.4 0 0 1 0 6.6M17.4 14.2c2.3.7 3.8 2.7 3.8 5.8"/>',
    db: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5.9 1.2.9 1.9v.2h5.2v-.2c0-.7.3-1.4.9-1.9A6 6 0 0 0 12 3z"/>',
    teacher: '<path d="M3 7.5 12 4l9 3.5L12 11z"/><path d="M7 10v4.5c0 1.6 2.2 3 5 3s5-1.4 5-3V10"/><path d="M21 8v5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>',
    logout: '<path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H15"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
    fire: '<path d="M12 3s5 4.2 5 9a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5s.5 1.5 2 1.5c1.8 0 2-3.5 2-3.5 1 1.5 1.5 3 1.5 4.5"/>',
    cloud: '<path d="M7 18h9.5a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 6 9.6 4.2 4.2 0 0 0 7 18z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
    star: '<path d="M12 3.5l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.9l6.1-.8z"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0v5l1.5 3H4.5L6 14z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    file: '<path d="M14 3H7a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V7.5z"/><path d="M14 3v4.5h4.5"/><path d="M9 13h6M9 17h4"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    check: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M8.5 12.5l2.4 2.4 4.6-5"/>',
    key: '<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M16 16l2-2M18.5 13.5l2-2"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    train: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6"/>',
    img: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M4 17.2l4.6-4.3L13 15.8l3.1-2.5L20 17"/>',
    sign: '<path d="M4 18c4 0 3-9 8-9s4 9 8 9"/><circle cx="12" cy="7.5" r="2.5"/>'
  };

  function icon(name, size) {
    size = size || 18;
    const p = ICONS[name] || '';
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  }

  /* 顶栏当前登录账号：头像图标 + 下拉箭头（胶囊按钮用，不随角色变化） */
  const USER_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">'
    + '<circle cx="12" cy="8" r="4"/><path d="M12 13.6c-4.2 0-7.4 2.6-7.4 6.1 0 .7.5 1.3 1.2 1.3h12.4c.7 0 1.2-.6 1.2-1.3 0-3.5-3.2-6.1-7.4-6.1z"/></svg>';
  const CHEV_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="M6 9.5l6 6 6-6"/></svg>';

  /* ---------------- 菜单配置 ----------------
   * 一个页面只在「最对口」的角色菜单里出现一次，避免同一功能在多个角色下挂重复入口：
   *   train.html / gallery.html / paper.html       → 只在教员（教研生产侧）
   *   exam.html / cert.html / review.html / org.html → 只在单位管理员（组织与签发侧）
   *   question.html / class-manage.html             → 只在教员
   * 学员保留 train.html / exam.html / cert.html 是个人视角（train.take / exam.take / cert.self），
   * 与上面管理侧不是同一套功能，不算重复。
   * 消息中心 / 个人中心属于个人功能，四端都保留。
   * 注意：这里删的只是「菜单入口」，PERMS 里的权限没动 —— 权限本身是可配置的，
   * 给某个角色把入口配回来（或在页面内跳转）仍然能进。 */
  const MENUS = {
    /* 学员（在岗人员） */
    student: {
      home: 'workbench.html',
      groups: [
        { t: '学习与考核', items: [
          { k: 'workbench', n: '工作台', i: 'home', h: 'workbench.html' },
          { k: 'study', n: '学习中心', i: 'book', h: 'study.html' },
          { k: 'train', n: '专项训练', i: 'train', h: 'train.html' },
          { k: 'exam', n: '考核中心', i: 'clipboard', h: 'exam.html' },
          /* 错题集：练习错题与考核错题共用一个入口，进页后用页签分开看 */
          { k: 'wrong', n: '错题集', i: 'db', h: 'wrong.html' },
          { k: 'cert', n: '证书中心', i: 'cert', h: 'cert.html' }
        ]},
        { t: '拓展', items: [
          { k: 'contest', n: '游戏中心', i: 'trophy', h: 'contest.html' }
        ]},
        { t: '我的', items: [
          { k: 'messages', n: '消息中心', i: 'bell', h: 'messages.html' },
          /* 个人中心：学员端唯一的个人入口，培训档案与账号信息统一在这里 */
          { k: 'profile', n: '个人中心', i: 'users', h: 'profile.html' }
        ]}
      ]
    },
    /* 教员（授课 / 教研） */
    teacher: {
      home: 'teacher-home.html',
      groups: [
        { t: '教学教务', items: [
          { k: 'teachHome', n: '教学工作台', i: 'home', h: 'teacher-home.html' },
          { k: 'teach', n: '教学管理', i: 'clipboard', subs: [
            { k: 'teach-mat', n: '课件管理', i: 'book', h: 'material.html' },
            { k: 'teach-course', n: '课程管理', i: 'teacher', h: 'course.html' },
            { k: 'teach-cls', n: '培训班管理', i: 'users', h: 'class-manage.html' }
          ] },
          { k: 'question', n: '知识题库', i: 'db', h: 'question.html' },
          { k: 'paper', n: '知识试卷库', i: 'file', h: 'paper.html' },
          { k: 'train', n: '专项训练', i: 'train', h: 'train.html' },
          /* 游戏管理：配置玩法参数 / 题库 / 看板，学员端「游戏中心」的规则都由这里下发 */
          { k: 'gm', n: '游戏管理', i: 'trophy', h: 'game-admin.html' },
          /* 图像管理：元素图像库 / 包裹图像库 / 图像包管理 / 图像试卷库（与旧系统菜单一致） */
          { k: 'img', n: '图像管理', i: 'img', subs: [
            { k: 'gallery', n: '元素图像库', i: 'img', h: 'gallery.html' },
            /* 包裹图像库：整件行李包裹的真实 X 光图（多视角 × 四个处理版本），与元素图像库的单件物品图互补 */
            { k: 'pkg-lib', n: '包裹图像库', i: 'db', h: 'pkg.html' },
            { k: 'teach-pack', n: '图像包管理', i: 'db', h: 'img-pack.html' },
            { k: 'img-quiz', n: '图像题库', i: 'img', h: 'img-quiz.html' },
            { k: 'teach-iex', n: '图像试卷库', i: 'file', h: 'img-exam.html' }
          ] }
        ]},
        { t: '我的', items: [
          { k: 'messages', n: '消息中心', i: 'bell', h: 'messages.html' },
          { k: 'profile', n: '个人中心', i: 'users', h: 'profile.html' }
        ]}
      ]
    },
    /* 单位管理员（人事 / 培训主管） */
    org: {
      home: 'org.html',
      groups: [
        { t: '单位管理舱', items: [
          /* 四块内容各自一页。原先打卡 / 报表挤在 org.html 里靠 hash 切页签，
             侧栏菜单和页内页签成了两套指向同一页的重复入口 */
          { k: 'org', n: '培训总览', i: 'building', h: 'org.html' },
          /* 统计报表紧挨总览：两块都是看数的，先总览、后明细 */
          { k: 'stats', n: '统计报表', i: 'chart', h: 'stats.html' },
          { k: 'clock', n: '打卡管理', i: 'clock', h: 'clock.html' },
          { k: 'teach-review', n: '我的审核', i: 'clipboard', h: 'review.html' },
          { k: 'release', n: '开岗放权管理', i: 'key', h: 'release.html' },
          /* 培训计划：补上「计划侧」数据，开班挂到计划下才能算计划完成度 */
          { k: 'plan', n: '培训计划', i: 'calendar', h: 'plan.html' },
          /* 证书管理：单位管理员负责签发与台账，归在单位管理舱里 */
          { k: 'cert', n: '证书管理', i: 'cert', h: 'cert.html' }
        ]},
        /* 赛程管理原本挂在超级管理员的 system.html 页签里，
           实际是单位侧日常要用的功能，改归单位管理员并独立成页 */
        { t: '运维与配置', items: [
          { k: 'sched', n: '赛程管理', i: 'trophy', h: 'sched.html' }
        ]},
        /* 系统管理：权限 / 档案 / 字典 / 公告 / 日志 + 个人中心与消息中心，收进一个可折叠的二级菜单。
           原来散在「运维与配置」和「我的」两组里，这两组随之取消 */
        { t: '系统管理', items: [
          { k: 'sys', n: '系统管理', i: 'gear', subs: [
            /* 权限管理：调本单位学员 / 教员的功能权限，勾选结果真实作用于各页操作按钮 */
            { k: 'perm', n: '权限管理', i: 'key', h: 'perm.html' },
            /* 员工培训档案：文档里由科队培训教员维护、上级部门可查看 */
            { k: 'archive', n: '员工培训档案', i: 'users', h: 'archive.html' },
            { k: 'dict', n: '数据字典', i: 'gear', h: 'dict.html' },
            { k: 'notice', n: '系统公告', i: 'bell', h: 'notice.html' },
            { k: 'audit', n: '日志管理', i: 'eye', h: 'audit.html' },
            { k: 'profile', n: '个人中心', i: 'users', h: 'profile.html' },
            { k: 'messages', n: '消息中心', i: 'bell', h: 'messages.html' }
          ] }
        ]}
      ]
    },
    /* 超级管理员 = 业务侧的运营 + 技术侧的系统运维合并后的最高权限角色，
       因此菜单是全站并集：学员的学习考核、教员的教学教务与图像管理、
       单位管理舱的报表 / 打卡 / 放权 / 计划、平台运营、系统管理，全部在这一份清单里。
       同一页面在多角色菜单里重复出现的（专项训练 train.html、证书 cert.html、
       消息中心 / 个人中心）只留一份，按首次出现的分组归位。 */
    admin: {
      home: 'admin.html',
      groups: [
        { t: '平台运营', items: [
          { k: 'admin', n: '运营总览', i: 'chart', h: 'admin.html' },
          { k: 'tenant', n: '租户管理', i: 'shield', h: 'tenant.html' }
        ]},
        { t: '学习与考核', items: [
          { k: 'workbench', n: '工作台', i: 'home', h: 'workbench.html' },
          { k: 'study', n: '学习中心', i: 'book', h: 'study.html' },
          { k: 'train', n: '专项训练', i: 'train', h: 'train.html' },
          { k: 'exam', n: '考核中心', i: 'clipboard', h: 'exam.html' },
          { k: 'wrong', n: '错题集', i: 'db', h: 'wrong.html' },
          { k: 'cert', n: '证书管理', i: 'cert', h: 'cert.html' }
        ]},
        { t: '拓展', items: [
          { k: 'contest', n: '游戏中心', i: 'trophy', h: 'contest.html' }
        ]},
        { t: '教学教务', items: [
          { k: 'teachHome', n: '教学工作台', i: 'home', h: 'teacher-home.html' },
          { k: 'teach', n: '教学管理', i: 'clipboard', subs: [
            { k: 'teach-mat', n: '课件管理', i: 'book', h: 'material.html' },
            { k: 'teach-course', n: '课程管理', i: 'teacher', h: 'course.html' },
            { k: 'teach-cls', n: '培训班管理', i: 'users', h: 'class-manage.html' }
          ] },
          { k: 'question', n: '知识题库', i: 'db', h: 'question.html' },
          { k: 'paper', n: '知识试卷库', i: 'file', h: 'paper.html' },
          { k: 'gm', n: '游戏管理', i: 'trophy', h: 'game-admin.html' },
          { k: 'img', n: '图像管理', i: 'img', subs: [
            { k: 'gallery', n: '元素图像库', i: 'img', h: 'gallery.html' },
            { k: 'pkg-lib', n: '包裹图像库', i: 'db', h: 'pkg.html' },
            { k: 'teach-pack', n: '图像包管理', i: 'db', h: 'img-pack.html' },
            { k: 'img-quiz', n: '图像题库', i: 'img', h: 'img-quiz.html' },
            { k: 'teach-iex', n: '图像试卷库', i: 'file', h: 'img-exam.html' }
          ] }
        ]},
        { t: '单位管理舱', items: [
          { k: 'org', n: '培训总览', i: 'building', h: 'org.html' },
          { k: 'stats', n: '统计报表', i: 'chart', h: 'stats.html' },
          { k: 'clock', n: '打卡管理', i: 'clock', h: 'clock.html' },
          { k: 'teach-review', n: '我的审核', i: 'clipboard', h: 'review.html' },
          { k: 'release', n: '开岗放权管理', i: 'key', h: 'release.html' },
          { k: 'plan', n: '培训计划', i: 'calendar', h: 'plan.html' }
        ]},
        { t: '运维与配置', items: [
          { k: 'sched', n: '赛程管理', i: 'trophy', h: 'sched.html' }
        ]},
        { t: '系统管理', items: [
          { k: 'sys', n: '系统管理', i: 'gear', subs: [
            { k: 'perm', n: '权限管理', i: 'key', h: 'perm.html' },
            { k: 'archive', n: '员工培训档案', i: 'users', h: 'archive.html' },
            { k: 'dict', n: '数据字典', i: 'gear', h: 'dict.html' },
            { k: 'notice', n: '系统公告', i: 'bell', h: 'notice.html' },
            { k: 'audit', n: '日志管理', i: 'eye', h: 'audit.html' }
          ] }
        ]},
        { t: '我的', items: [
          { k: 'messages', n: '消息中心', i: 'bell', h: 'messages.html' },
          { k: 'profile', n: '个人中心', i: 'users', h: 'profile.html' }
        ]}
      ]
    },
    /* 租户账号：中国国际货运航空 —— 按合同定制开通，只买游戏板块（PC 端与小程序端同一份边界）。
       菜单即权限：pageAllowed 按这份清单拦页面，直接输网址访问未开通模块会落在「未开通」页 */
    caca: {
      home: 'g-hall.html',
      groups: [
        { t: '游戏板块', items: [
          { k: 'ghall', n: '游戏大厅', i: 'trophy', h: 'g-hall.html' },
          { k: 'gadmin', n: '游戏后台', i: 'gear', h: 'g-admin.html' },
          /* 游戏题目的三个来源库直接平铺在这一组里（不另起「游戏题目来源」父菜单）：
             消消乐出图靠元素图像库、判图对战靠图像题库、综合对战理论题靠知识题库，
             与主站共用同一份库（技术要求第 5 条），租户在这里改的图与题两端即时生效 */
          { k: 'g-gallery', n: '元素图像库', i: 'img', h: 'gallery.html' },
          { k: 'g-pkg', n: '包裹图像库', i: 'db', h: 'pkg.html' },
          { k: 'g-imgquiz', n: '图像题库', i: 'img', h: 'img-quiz.html' },
          { k: 'g-ques', n: '知识题库', i: 'db', h: 'question.html' }
        ]},
        /* 系统管理：整体搬主站这一组（父级 + 五个子项同一套结构与图标）。
           租户要自己管人来用（角色权限）、管自己公司的员工花名册（员工培训档案）、
           管基础字典与公告、出事查日志。租户管理 tenant.html 仍属平台侧，不搬 */
        { t: '系统管理', items: [
          { k: 'sys', n: '系统管理', i: 'gear', subs: [
            { k: 'perm', n: '权限管理', i: 'key', h: 'perm.html' },
            { k: 'archive', n: '员工档案', i: 'users', h: 'archive.html' },
            { k: 'dict', n: '数据字典', i: 'gear', h: 'dict.html' },
            { k: 'notice', n: '系统公告', i: 'bell', h: 'notice.html' },
            { k: 'audit', n: '日志管理', i: 'eye', h: 'audit.html' }
          ] }
        ]},
        { t: '我的', items: [
          { k: 'messages', n: '消息中心', i: 'bell', h: 'messages.html' },
          { k: 'profile', n: '个人中心', i: 'users', h: 'profile.html' }
        ]}
      ]
    }
  };

  /* ---------------- 角色权限 ----------------
   * perm 说明：
   *  learn        学习中心 / 课程与练习（仅学员：课程学习、笔记提问、错题本均为学员个人数据）
   *  train.take   本人参加专项训练（仅学员）
   *  train.manage 专项训练创建 / 下发 / 移除（教员 · 单位管理员 · 超级管理员，不参训）
   *  lib.view    查看判图影像库      lib.manage  影像上传 / 标注 / 归档 / 删除
   *  exam.take    本人参加考试        exam.view   查看考核安排与成绩
   *  ques.view    题库查看            ques.edit   题库编辑 / 审核 / 下线
   *  paper.compose组卷与发布考核（阅卷已取消，客观题由系统自动判分）
   *  org.manage   单位管理舱写动作（报告生成 / 推送 / 批量开通 / 考勤提醒与导出，仅单位管理员）
   *  review.do    审核中心：课件 / 课程 / 试题 / 试卷 / 图像包提交后的通过 / 驳回（单位管理员 · 超级管理员）
   *  cert.self    本人证书            cert.verify 证书查验
   *  cert.sign    证书签发（单位 / 平台）
   *  cert.manage  单位或平台发证台账、到期预警、撤销作废
   *  sys.user    用户 / 角色 / 权限矩阵
   *  sys.audit    日志管理            sys.config  公告 / 字典 / 参数 / 授权运维
   *  tenant.manage 租户管理
   * ----------------------------------------- */
  const PERMS = {
    student: ['learn', 'train.take', 'exam.take', 'cert.self', 'cert.verify', 'message', 'profile', 'contest'],
    teacher: ['train.manage', 'lib.manage', 'exam.view', 'ques.view', 'ques.edit', 'paper.compose',
      'cert.self', 'cert.verify', 'message', 'profile'],
    /* 游戏中心只给学员：org 原先也列了 contest，那是菜单时代的遗留，
       入口已经从它的侧栏移除，权限表里一并清掉，避免与实际可见功能不一致 */
    org: ['train.manage', 'lib.manage', 'exam.view', 'ques.view', 'paper.compose', 'org.manage', 'org.perm',
      'cert.self', 'cert.verify', 'cert.sign', 'cert.manage', 'message', 'profile', 'review.do'],
    /* 超级管理员：菜单是全站并集，权限跟着菜单全开（含学员侧的学习与考核、学员的 game 项），
       否则会出现「菜单里有、点进去按钮却因 App.can 被隐藏」的错位 */
    admin: ['learn', 'train.take', 'exam.take', 'cert.self', 'cert.verify', 'contest',
      'train.manage', 'lib.view', 'lib.manage', 'exam.view', 'ques.view', 'ques.edit',
      'paper.compose', 'org.manage', 'org.perm', 'cert.sign', 'cert.manage',
      'tenant.manage', 'sys.user', 'sys.audit', 'sys.config', 'message', 'profile', 'review.do'],
    /* 租户账号（中国国际货运航空）：游戏板块（含三个题目来源库的编辑权）+ 个人基本功能。
       不放开 lib/ques 权限的话，三个库能进但「新增图像 / 出题 / 新建题目」按钮会被 App.can 隐藏 */
    caca: ['contest', 'message', 'profile',
      'lib.view', 'lib.manage', 'ques.view', 'ques.edit',
      /* 系统管理：权限管理走 org.perm，数据字典 / 系统公告的保存按钮走 org.manage，
         员工培训档案的「编辑 / 授权」按钮走 train.manage */
      'org.perm', 'org.manage', 'train.manage']
  };

  /* 权限覆盖：单位管理员可在「权限管理」页按角色勾选，结果存 demo_perm，
     之后 can() 优先读覆盖值；某角色没有覆盖记录则仍走 PERMS 默认值。
     矩阵因此不是静态展示表——勾掉某功能，该页的操作按钮会随之消失。 */
  const K_PERM = 'demo_perm';
  function permList(role) {
    try {
      const ov = JSON.parse(localStorage.getItem(K_PERM) || '{}');
      if (Array.isArray(ov[role])) return ov[role];
    } catch (e) {}
    return PERMS[role] || PERMS.student;
  }
  function permOf(role) { return permList(role).slice(); }
  function setPerm(role, list) {
    let ov = {};
    try { ov = JSON.parse(localStorage.getItem(K_PERM) || '{}'); } catch (e) {}
    ov[role] = list;
    try { localStorage.setItem(K_PERM, JSON.stringify(ov)); } catch (e) {}
  }
  function resetPerm() { try { localStorage.removeItem(K_PERM); } catch (e) {} }

  /* 功能颗粒度权限判断 */
  function can(perm) {
    return permList(getRole()).indexOf(perm) >= 0;
  }

  const ROLE_TEXT = {
    student: { n: '学员', u: '首都机场 · 旅检一大队' },
    teacher: { n: '教员', u: '智慧航安教研中心' },
    org: { n: '单位管理员', u: '首都机场安检站' },
    admin: { n: '超级管理员', u: '智慧航安运营中心' },
    caca: { n: '租户管理员', u: '中国国际货运航空' }
  };

  /* ---------------- 用户 - 角色指派 ----------------
     员工档案页可给人员授予角色，结果存 demo_user_role（工号 → 角色编码）。
     可指派的角色 = 内置 4 个 + 权限管理页新建的自定义角色（demo_roles），
     两处共用同一份存储，因此在权限管理页建好的角色会出现在授权下拉里。
     当前登录身份仍由 demo_role 决定，不受这里的指派影响 */
  const K_USER_ROLE = 'demo_user_role';
  const K_CUSTOM_ROLE = 'demo_roles';

  function customRoleList() {
    try { return JSON.parse(localStorage.getItem(K_CUSTOM_ROLE) || '[]'); } catch (e) { return []; }
  }
  /* 全量角色：内置 4 个 + 自定义 */
  function allRoles() {
    const builtin = Object.keys(ROLE_TEXT).map(function (code) {
      return { code: code, n: ROLE_TEXT[code].n, d: '', builtin: true };
    });
    const custom = customRoleList().map(function (r) {
      return { code: r.code, n: r.n, d: r.d || '', builtin: false };
    });
    return builtin.concat(custom);
  }
  /* 可指派的角色。超级管理员是平台级身份，单位管理员不该有资格把人提成超管，
     所以只有当前登录身份本身就是超级管理员时才列出它 */
  function roleOptions() {
    const tenant = getRole() === 'caca';
    return allRoles().filter(function (r) {
      /* 租户视角：可指派的内置角色只有租户管理员（员工档案授权下拉同样生效） */
      if (tenant && r.builtin && r.code !== 'caca') return false;
      return r.code !== 'admin' || getRole() === 'admin';
    });
  }
  function roleMap() {
    try { return JSON.parse(localStorage.getItem(K_USER_ROLE) || '{}'); } catch (e) { return {}; }
  }
  function userRole(id) { return roleMap()[id] || ''; }
  function setUserRole(id, code) {
    const m = roleMap();
    if (code) m[id] = code; else delete m[id];
    try { localStorage.setItem(K_USER_ROLE, JSON.stringify(m)); } catch (e) {}
  }
  /* 编码转名称走全量：已经授过 admin 的人，列表标签仍要显示得出来 */
  function roleLabel(code) {
    const hit = allRoles().filter(function (r) { return r.code === code; })[0];
    return hit ? hit.n : '';
  }

  /* ---------------- Toast ---------------- */
  let toastTimer;
  function toast(msg) {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ---------------- 布局挂载 ---------------- */
  /* 每个角色有各自的登录身份。DB.me 原先固定是学员「李慕辰」，
     导致教员 / 单位管理员 / 超管在个人中心和各处操作人位置都显示学员的名字。
     统一在 mount 里按角色写一次，页面照常读 DB.me.name / unit / post / grade，不用改 */
  const ROLE_ME = {
    student: { name: '李慕辰', unit: '首都机场 · 旅检一大队', post: '安检员', grade: '初级安检员' },
    teacher: { name: '陈砚秋', unit: '智慧航安教研中心', post: '教员', grade: '高级教员' },
    org: { name: '赵怀安', unit: '首都机场安检站', post: '单位管理员', grade: '一级安检技师' },
    admin: { name: '周允', unit: '智慧航安运营中心', post: '超级管理员', grade: '高级工程师' },
    caca: { name: '林远航', unit: '中国国际货运航空', post: '游戏板块管理员', grade: '定制版租户' }
  };

  function mount(cfg) {
    cfg = cfg || {};
    // 登录角色是唯一数据来源：页面不得自行改写身份
    const role = MENUS[getRole()] ? getRole() : (cfg.role || 'student');
    const menu = MENUS[role] || MENUS.student;
    const active = cfg.active || '';

    /* data.js 里是 `const DB`，不挂在 window 上，只能用 typeof 判断是否存在 */
    if (typeof DB !== 'undefined' && ROLE_ME[role]) {
      DB.me = Object.assign({}, DB.me, ROLE_ME[role]);
    }

    const file = ((location.pathname.split('/').pop()) || '').split('?')[0] || 'index.html';
    if (cfg.guard !== false && !pageAllowed(role, file)) {
      buildShell(role, menu, active, cfg);
      denied(role, menu, file);
      return role;
    }

    buildShell(role, menu, active, cfg);
    /* 菜单裁剪后正文里可能残留指向无权页面的按钮，统一隐藏 */
    if (cfg.gate !== false) gateLinks(role);
    // 通用交互
    bindTabs();
    bindReveal();
    bindCounter();
    bindActions();
    autoBind();
    restoreTab();
    /* 版式统一：分栏底部对齐、长表格卡内滚动（渲染后再量一次） */
    const relayout = () => { alignCols(); clampTables(); };
    let rt = null;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(relayout, 120); });
    window.addEventListener('load', relayout);
    setTimeout(relayout, 300);
    if (cfg.ai !== false) ai(cfg.aiOpt || {});
    return role;
  }

  /* 当前角色是否有权打开该页面（以菜单可见性为权限边界）
     子页面继承父页面权限：lesson.html（课程学习页）属于学习中心 study.html */
  const SUB_PAGE = {
    'lesson.html': 'study.html', 'class.html': 'study.html', 'prac.html': 'study.html', 'prac-result.html': 'study.html',
    'exam-result.html': 'exam.html', 'class-detail.html': 'class-manage.html', 'course-detail.html': 'course.html',
    /* 专项训练的答题页不在菜单里，学员是从 train.html 点「开始训练」进来的 —— 按 train.html 的边界放行。
       漏了这条时 gateLinks 会把 6 个「开始训练」按钮全裁掉：卡片还在、按钮没了，看着就是专项训练进不去 */
    'train-take.html': 'train.html'
  };
  function pageAllowed(role, file) {
    const menu = MENUS[role] || MENUS.student;
    const target = SUB_PAGE[file] || file;
    const files = new Set();
    /* 二级菜单（subs）里的页面同样按所属角色的有效页面处理 */
    menu.groups.forEach(g => g.items.forEach(it => {
      /* 带二级菜单的父项本身没有 href；子项 href 可能带 ?tab=，统一取文件名部分 */
      const add = h => { if (h) files.add(h.split('#')[0].split('?')[0]); };
      add(it.h);
      (it.subs || []).forEach(s => add(s.h));
    }));
    return files.has(target);
  }

  /* 页面内跳转按钮用：当前角色能不能打开某页面（与 pageAllowed 同一套边界）。
     菜单删了某一项后，页面里的「去题库 / 去试卷」这类入口就不会再把人带到被拦截的页面上 */
  function canPage(file) {
    return pageAllowed(getRole(), file);
  }

  /* 页面内链接门禁：正文里的 <a href="xxx.html"> 如果指向当前角色无权访问的页，
     直接隐藏，避免菜单裁剪后留下点了就被拦的按钮。
     侧栏 / 顶栏 / 弹窗 / 权限提示蒙层自带渲染逻辑，跳过；
     页面脚本在 mount 之后才拼出来的按钮，用一次延迟补扫兜住 */
  function gateLinks(role) {
    const walk = () => {
      document.querySelectorAll('a[href]').forEach(a => {
        if (a.dataset.gate === '1') return;
        const raw = a.getAttribute('href') || '';
        if (!raw || raw.charAt(0) === '#') return;
        if (/^(https?:|mailto:|tel:|javascript:)/i.test(raw)) return;
        const file = raw.split('?')[0].split('#')[0];
        if (!/\.html$/.test(file)) return;
        if (file === 'index.html' || file === 'login.html') return;
        if (a.closest('.sidebar, .sheet, .sheet-mask, .guard-mask')) return;
        a.dataset.gate = '1';
        if (!pageAllowed(role, file)) a.style.display = 'none';
      });
    };
    walk();
    setTimeout(walk, 300);
    window.addEventListener('load', walk);
  }

  /* 无权限访问时的提示蒙层（演示权限边界） */
  function denied(role, menu, file) {
    const mask = document.createElement('div');
    mask.className = 'guard-mask';
    const fn = [];
    menu.groups.forEach(g => g.items.forEach(it => {
      if (it.h && fn.every(f => f.h !== it.h)) fn.push({ h: it.h, n: it.n, t: g.t });
    }));
    mask.innerHTML = `
      <div class="guard-card">
        <div class="row between">
          <span class="tag tag-red">访问受限</span>
          <span class="small muted">${file}</span>
        </div>
        <h3 class="mt16" style="font-size:20px">当前角色无权访问该功能页</h3>
        <p class="small muted mt8">您当前以「${ROLE_TEXT[role].n}」身份登录。该页面属于其他角色的业务范围，已按 RBAC 权限模型拦截。</p>
        <div class="mt16 small muted">「${ROLE_TEXT[role].n}」可使用的功能：</div>
        <div class="row wrap mt8" style="gap:6px">
          ${fn.slice(0, 10).map(f => `<a class="chip-btn" href="${f.h}">${f.n}</a>`).join('')}
        </div>
        <div class="row wrap center mt24" style="gap:10px">
          <a class="btn btn-primary btn-sm" href="${menu.home}">返回${ROLE_TEXT[role].n}首页</a>
          <select id="deniedRole" style="height:32px;border:1px solid var(--line);border-radius:8px;padding:0 10px;font-size:13px;color:var(--ink-700);background:var(--surface-2)">
            <option value="">换一种角色继续演示…</option>
            ${Object.keys(ROLE_TEXT).filter(k => k !== role).map(k => `<option value="${k}">${ROLE_TEXT[k].n}视角</option>`).join('')}
          </select>
          <a class="btn btn-outline btn-sm" href="index.html">返回官网</a>
        </div>
      </div>`;
    document.body.appendChild(mask);
    const sel = mask.querySelector('#deniedRole');
    if (sel) sel.addEventListener('change', () => {
      if (!sel.value) return;
      saveRole(sel.value);
      location.href = (MENUS[sel.value] || MENUS.student).home;
    });
  }

  function buildShell(role, menu, active, cfg) {
    const side = document.getElementById('sidebar');
    if (side) {
      /* 一级菜单；带 subs 的项渲染为「父标题 + 缩进子项」，父项与子项都能命中高亮 */
      side.innerHTML = `
        <a class="logo" href="index.html">
          <span class="fig"><img src="assets/img/brand-logo.png" alt="智慧航安"></span>
          <span>IRSEC 智慧航安<small>安检人员培训考核系统</small></span>
        </a>
        <nav>${menu.groups.map(g => `
          ${g.items.map(it => {
            if (it.subs && it.subs.length) {
              const on = active === it.k || it.subs.some(s => s.k === active);
              return `<div class="nav-parent${on ? ' open' : ''}" title="点击收起 / 展开"><span class="ic">${icon(it.i, 17)}</span>${it.n}<i class="caret">›</i></div>
                ${it.subs.map(s => `<a class="nav-sub ${active === s.k ? 'active' : ''}" href="${s.h}"><span class="ic">${icon(s.i || 'file', 15)}</span>${s.n}</a>`).join('')}`;
            }
            return `<a class="${active === it.k ? 'active' : ''}" href="${it.h}"><span class="ic">${icon(it.i, 17)}</span>${it.n}</a>`;
          }).join('')}
        `).join('')}</nav>
        <div class="side-foot">
          <div>当前角色：<b style="color:#6ee7ff">${ROLE_TEXT[role].n}</b></div>
          <select class="role-switch" id="roleSwitch" title="演示用：切换查看角色视角">
            ${Object.keys(ROLE_TEXT).map(k => `<option value="${k}" ${k === role ? 'selected' : ''}>${ROLE_TEXT[k].n}视角</option>`).join('')}
          </select>
          <div class="mt8">
            <a href="index.html" style="color:#6ee7ff">← 返回官网</a> ·
            <a href="login.html" style="color:#6ee7ff">切换账号</a>
          </div>
        </div>`;
      /* 二级菜单：父项点击收起 / 展开（当前页所在分组默认展开） */
      side.querySelectorAll('.nav-parent').forEach(p => {
        const subs = [];
        let el = p.nextElementSibling;
        /* 子项紧跟在父项后面连续输出，遇到非 .nav-sub 就是边界。
           原先靠分组标题 div.gt 当哨兵来停，标题去掉后哨兵也没了，
           这里改成按元素类型判断 —— 顺带修掉一个隐患：某组最后一项若是 nav-parent，
           少个哨兵就会把下一组的子项也收进本组，收起时连别人的一起藏了 */
        while (el && el.classList.contains('nav-sub')) { subs.push(el); el = el.nextElementSibling; }
        const apply = () => subs.forEach(s => s.classList.toggle('hide', !p.classList.contains('open')));
        apply();
        p.addEventListener('click', () => { p.classList.toggle('open'); apply(); });
      });
      const sw = document.getElementById('roleSwitch');
      if (sw) sw.addEventListener('change', () => {
        saveRole(sw.value);
        location.reload();
      });
    }

    const top = document.getElementById('topbar');
    if (top) {
      const rt = ROLE_TEXT[role];
      /* 面包屑：当前页 › 子页（不带头部的「首页」，末项即当前所在页面）
         只写页面自身的名称（取当前角色侧边菜单里该页的名字，如学员「学习中心」、单位端「课程资源」）；
         从该页点进下一级就依次往后加一级：学习中心 › 我的培训班。 */
      let pageName = '';
      menu.groups.some(g => g.items.some(it => {
        if (it.k === active) { pageName = it.n; return true; }
        /* 二级子页：面包屑显示「父菜单 › 子页」 */
        return (it.subs || []).some(s => { if (s.k === active) { pageName = it.n + '|' + s.n; return true; } return false; });
      }));
      let subName = '';
      if (pageName.indexOf('|') > 0) {
        const seg = pageName.split('|');
        pageName = seg[0]; subName = seg[1];
      }
      const name = pageName || cfg.title || '';
      const crumbParts = [];
      if (name) crumbParts.push(`<b>${name}</b>`);
      if (subName) crumbParts.push(`<b>${subName}</b>`);
      if (cfg.sub && cfg.sub !== name && cfg.sub !== subName) crumbParts.push(`<b>${cfg.sub}</b>`);
      const crumbHTML = '<div class="crumbs">' + crumbParts.join('<i>›</i>') + '</div>';
      top.innerHTML = `
        <div class="topbar">
          ${crumbHTML}
          <div class="right-side">
            <span class="tag tag-blue">${rt.u}</span>
            <button class="icon-btn" id="msgBtn" title="消息中心">${icon('bell', 17)}${(DB.messages ? DB.messages.filter(m => !m.read).length : 0) ? '<i class="dot"></i>' : ''}</button>
            <div class="user-menu">
              <button class="user-chip" id="userChip" aria-haspopup="menu" aria-expanded="false" title="${esc(DB.me.name)} · ${esc(rt.n)}">
                <span class="uav">${USER_SVG}</span>
                <span class="uname">${esc(DB.me.name)}</span>
                <span class="cv">${CHEV_SVG}</span>
              </button>
            </div>
          </div>
        </div>`;
      const mb = document.getElementById('msgBtn');
      if (mb) mb.addEventListener('click', () => toggleMsgPop(mb));
      const uc = document.getElementById('userChip');
      if (uc) uc.addEventListener('click', e => { e.stopPropagation(); toggleUserPop(); });
    }
  }

  /* ---------------- 右上角铃铛：小弹窗看最新 3 条消息 ----------------
     角色隔离与 messages.html 保持一致：成绩 / 证书 / 考勤 / 学习任务是学员个人消息，
     管理角色只看系统公告与考核安排类 */
  function msgList() {
    let ms = (DB.messages || []).map(m => Object.assign({}, m));
    const role = getRole();
    if (role !== 'student') {
      const skip = ['成绩提醒', '证书预警', '考勤提醒', '学习任务'];
      ms = ms.filter(m => skip.indexOf(m.ty) < 0);
    }
    return ms;
  }

  /* ---------------- 消息详情抽屉：铃铛弹窗 与 消息中心 共用同一套 ---------------- */
  const MSG_GO = {
    '考试通知': { text: '去考核中心 →', run: () => go('exam.html') },
    '成绩提醒': { text: '查看成绩与分析 →', run: () => go('exam-result.html') },
    '学习任务': { text: '去学习中心 →', run: () => go('study.html', { tab: 'course' }) },
    '证书预警': { text: '去证书中心续期 →', run: () => go('cert.html') },
    /* 学员端没有单位管理舱，打卡记录进工作台；管理端才进 org.html */
    '考勤提醒': { text: '查看打卡记录 →', run: () => go(getRole() === 'student' ? 'workbench.html' : 'org.html', { tab: 'clock' }) },
    '系统公告': null
  };
  /* 标记已读：同步回 DB.messages，让铃铛角标、弹窗、消息中心三处状态一致 */
  function markMsgRead(m) {
    m.read = true;
    (DB.messages || []).forEach(x => { if (x.t === m.t) x.read = true; });
    const mb = document.getElementById('msgBtn');
    if (mb && !(DB.messages || []).some(x => !x.read)) { const d = mb.querySelector('.dot'); if (d) d.remove(); }
  }
  /* 打开一条消息：详情 + 关联业务页跳转，两处入口表现完全一致 */
  function openMsg(m, onRead) {
    markMsgRead(m);
    if (onRead) onRead();
    const a = MSG_GO[m.ty] || null;
    sheet({
      title: m.t, tag: m.lv + '优先', tagCls: m.lv === '高' ? 'tag-red' : m.lv === '中' ? 'tag-amber' : 'tag-gray', width: 520,
      sections: [
        { t: 'kv', title: '消息信息', items: [['消息类型', m.ty], ['接收时间', m.d], ['优先级', m.lv], ['状态', '已读']] },
        { t: 'html', html: `<div class="sheet-sec"><h4>消息内容</h4><div style="font-size:13px;line-height:1.9">${m.b}</div></div>` }
      ],
      actions: [a
        ? { text: a.text, cls: 'btn-primary', on: x => { x.close(); a.run(); } }
        : { text: '知道了', cls: 'btn-primary', on: x => x.close() }]
    });
  }

  let msgPopEl = null;
  function onMsgDocDown(e) {
    if (!msgPopEl) return;
    if (msgPopEl.contains(e.target) || e.target.closest('#msgBtn')) return;
    closeMsgPop();
  }
  function onMsgEsc(e) { if (e.key === 'Escape') closeMsgPop(); }
  function closeMsgPop() {
    if (!msgPopEl) return;
    msgPopEl.remove(); msgPopEl = null;
    document.removeEventListener('mousedown', onMsgDocDown);
    document.removeEventListener('keydown', onMsgEsc);
    window.removeEventListener('resize', closeMsgPop);
    window.removeEventListener('scroll', closeMsgPop);
  }
  function toggleMsgPop(btn) {
    if (msgPopEl) return closeMsgPop();
    const list = msgList().slice(0, 3);
    const el = document.createElement('div');
    el.className = 'msg-pop';
    el.innerHTML = `
      <div class="msg-pop-head">
        <b>消息中心</b>
        <a class="msg-pop-more" href="messages.html">查看更多 →</a>
      </div>
      ${list.length ? list.map((m, i) => `
        <div class="msg-pop-item" data-msg="${i}" title="点击查看完整消息">
          <div class="t">${m.read ? '' : '<i class="udot"></i>'}${m.t}</div>
          <div class="b">${m.b}</div>
          <div class="d">${m.d} · ${m.ty}${m.read ? '' : ' · 未读'}</div>
        </div>`).join('') : '<div class="msg-pop-empty">暂无消息</div>'}`;
    document.body.appendChild(el);
    const r = btn.getBoundingClientRect();
    el.style.top = (r.bottom + 8) + 'px';
    el.style.right = Math.max(12, window.innerWidth - r.right) + 'px';
    msgPopEl = el;
    /* 弹窗内直接读完正文；点条目就在当前页展开详情抽屉（与消息中心一致），只有「查看更多」才进消息中心 */
    el.querySelectorAll('[data-msg]').forEach(x => x.addEventListener('click', () => {
      const m = list[+x.dataset.msg];
      closeMsgPop();
      openMsg(m);
    }));
    el.querySelector('.msg-pop-more').addEventListener('click', () => { location.href = 'messages.html'; });
    /* 延后一帧绑定，避免本次点击立刻把弹窗关掉 */
    setTimeout(() => {
      document.addEventListener('mousedown', onMsgDocDown);
      document.addEventListener('keydown', onMsgEsc);
      window.addEventListener('resize', closeMsgPop);
      window.addEventListener('scroll', closeMsgPop);
    }, 0);
  }

  /* ---------------- 顶栏账号下拉：修改密码 / 个人中心 / 退出登录 ---------------- */
  let userPopEl = null;
  function onUserDocDown(e) {
    if (!userPopEl) return;
    if (userPopEl.contains(e.target) || e.target.closest('#userChip')) return;
    closeUserPop();
  }
  function onUserEsc(e) { if (e.key === 'Escape') closeUserPop(); }
  function closeUserPop() {
    if (!userPopEl) return;
    userPopEl.remove(); userPopEl = null;
    const uc = document.getElementById('userChip');
    if (uc) uc.setAttribute('aria-expanded', 'false');
    document.removeEventListener('mousedown', onUserDocDown);
    document.removeEventListener('keydown', onUserEsc);
    window.removeEventListener('resize', closeUserPop);
    window.removeEventListener('scroll', closeUserPop);
  }
  function toggleUserPop() {
    if (userPopEl) return closeUserPop();
    const chip = document.getElementById('userChip');
    if (!chip) return;
    const el = document.createElement('div');
    el.className = 'user-pop';
    el.setAttribute('role', 'menu');
    el.innerHTML = `
      <button class="up-item" data-act="pwd" role="menuitem">${icon('key', 16)}<span>修改密码</span></button>
      <button class="up-item" data-act="profile" role="menuitem">${icon('users', 16)}<span>个人中心</span></button>
      <div class="up-sep"></div>
      <button class="up-item danger" data-act="logout" role="menuitem">${icon('logout', 16)}<span>退出登录</span></button>`;
    document.body.appendChild(el);
    const r = chip.getBoundingClientRect();
    el.style.top = Math.round(r.bottom + 8) + 'px';
    el.style.right = Math.round(Math.max(12, window.innerWidth - r.right)) + 'px';
    userPopEl = el;
    chip.setAttribute('aria-expanded', 'true');
    el.querySelector('[data-act="pwd"]').addEventListener('click', () => { closeUserPop(); changePwdSheet(); });
    /* 学员端「个人中心」已并入 archive.html（档案 + 账号与安全）；
       其余角色仍使用独立的 profile.html */
    el.querySelector('[data-act="profile"]').addEventListener('click', () => {
      closeUserPop();
      location.href = getRole() === 'student' ? 'archive.html' : 'profile.html';
    });
    el.querySelector('[data-act="logout"]').addEventListener('click', () => { closeUserPop(); logout(); });
    setTimeout(() => {
      document.addEventListener('mousedown', onUserDocDown);
      document.addEventListener('keydown', onUserEsc);
      window.addEventListener('resize', closeUserPop);
      window.addEventListener('scroll', closeUserPop);
    }, 0);
  }

  /* 修改密码：顶栏下拉直接弹窗改（不再跳个人中心页面） */
  function changePwdSheet() {
    sheet({
      title: '修改密码', width: 480,
      sections: [{
        t: 'form', title: '设置新密码', submit: '确认修改',
        fields: [
          { k: 'cur', label: '当前密码', type: 'password', value: 'demo1234' },
          { k: 'pwd', label: '新密码', type: 'password', ph: '8 位以上，含大小写与数字' },
          { k: 'cfm', label: '确认新密码', type: 'password' }
        ],
        onSubmit: (v, api) => {
          if (!v.pwd || v.pwd.length < 8) return toast('新密码需 8 位以上，且含大小写与数字');
          if (v.pwd !== v.cfm) return toast('两次输入的新密码不一致');
          api.close();
          toast('密码已更新，其他终端将重新登录');
        }
      }],
      actions: [{ text: '取消', cls: 'btn-outline', on: a => a.close() }]
    });
  }

  /* 退出登录：清掉本地登录态回到登录页（演示数据保留，便于下次进入继续看） */
  function logout() {
    try {
      localStorage.removeItem('demo_role');
      localStorage.removeItem('demo_token');
    } catch (e) { }
    location.replace('login.html');
  }

  function getRole() { return localStorage.getItem('demo_role') || 'student'; }

  /* 写入演示角色：localStorage 被禁用或写满时不抛错，保证角色切换 / 跳转仍能完成 */
  function saveRole(r) {
    try { localStorage.setItem('demo_role', r); } catch (e) { console.warn('[App] 演示角色未能保存：', e && e.name); }
    return r;
  }

  /* 演示用：切换登录角色（会重载当前页，权限即生效） */
  function setRole(r) {
    saveRole(r);
    location.reload();
  }

  /* ---------------- Tabs ---------------- */
  function bindTabs() {
    document.querySelectorAll('[data-tabs]').forEach(bar => {
      /* 幂等：页面脚本可能在 mount 之后动态渲染出新的页签组（比如证书管理的二级页签），
         那时会再次调用 bindTabs()。不加这层判断，同一个 bar 会被重复绑，
         点击时 blose/clamp 和 bindActions 都跑两遍，[data-act] 按钮也会跟着触发两次 */
      if (bar.dataset.tabsBound === '1') return;
      bar.dataset.tabsBound = '1';
      bar.querySelectorAll('button').forEach(b => {
        b.addEventListener('click', () => {
          bar.querySelectorAll('button').forEach(x => x.classList.remove('active'));
          b.classList.add('active');
          const group = bar.dataset.tabs;
          document.querySelectorAll(`[data-pane="${group}"]`).forEach(p => p.classList.add('hide'));
          const target = document.querySelector(`[data-pane="${group}"][data-key="${b.dataset.key}"]`);
          if (target) target.classList.remove('hide');
          bindActions(); // 页签切换后可能出现新的操作按钮
          /* 页签只是切 class，不产生 DOM 变更，需手动重排版式（对齐 / 长表格限高） */
          setTimeout(() => { alignCols(); clampTables(); }, 30);
          requestAnimationFrame(() => { alignCols(); clampTables(); });
        });
      });
    });
  }

  /* ---------------- 滚动动画 / 数字滚动 ---------------- */
  function bindReveal() {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  }
  function bindCounter() {
    document.querySelectorAll('[data-count]').forEach(el => {
      const end = +el.dataset.count;
      const dur = 1200, t0 = performance.now();
      const step = t => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString();
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------------- 轻量图表（Canvas） ---------------- */
  function setupCanvas(cv) {
    const dpr = window.devicePixelRatio || 1;
    const r = cv.getBoundingClientRect();
    // 画布隐藏（width/height 为 0）时使用兜底尺寸，避免绘制半径为负
    const w = r.width || cv.clientWidth || 400;
    const h = r.height || cv.clientHeight || 220;
    cv.width = w * dpr; cv.height = h * dpr;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  const chart = {
    bars(cv, data, opt) {
      opt = opt || {};
      const { ctx, w, h } = setupCanvas(cv);
      const pad = { l: 32, r: 8, t: 14, b: 26 };
      const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
      const max = Math.max.apply(null, data.map(d => d.v)) * 1.15 || 1;
      /* barMax：柱宽上限。项数少时柱会过胖，上限之外把间距拉开，默认 999 等于不限 */
      const bw = Math.min(iw / data.length * .5, opt.barMax || 999);
      ctx.clearRect(0, 0, w, h);
      // 网格
      ctx.strokeStyle = '#eef2f8'; ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + ih / 4 * i;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
        ctx.fillStyle = '#9aa8bf'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
        ctx.fillText(Math.round(max - max / 4 * i), pad.l - 6, y + 4);
      }
      data.forEach((d, i) => {
        const x = pad.l + iw / data.length * (i + .5);
        const bh = ih * (d.v / max);
        const g = ctx.createLinearGradient(0, pad.t + ih - bh, 0, pad.t + ih);
        g.addColorStop(0, opt.c1 || '#38bdf8'); g.addColorStop(1, opt.c2 || '#1552c9');
        ctx.fillStyle = g;
        const y = pad.t + ih - bh, rr = Math.min(6, bw / 2);
        ctx.beginPath();
        ctx.moveTo(x - bw / 2, y + bh); ctx.lineTo(x - bw / 2, y + rr);
        ctx.quadraticCurveTo(x - bw / 2, y, x - bw / 2 + rr, y);
        ctx.lineTo(x + bw / 2 - rr, y);
        ctx.quadraticCurveTo(x + bw / 2, y, x + bw / 2, y + rr);
        ctx.lineTo(x + bw / 2, y + bh); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#5a6b8a'; ctx.textAlign = 'center';
        ctx.fillText(d.l, x, h - 8);
      });
    },
    line(cv, data, opt) {
      opt = opt || {};
      const { ctx, w, h } = setupCanvas(cv);
      const pad = { l: 30, r: 10, t: 14, b: 24 };
      const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
      const max = Math.max.apply(null, data.map(d => d.v)) * 1.2 || 1;
      const px = i => pad.l + iw / (data.length - 1) * i;
      const py = v => pad.t + ih - ih * (v / max);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = '#eef2f8';
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + ih / 4 * i;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
        ctx.fillStyle = '#9aa8bf'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
        ctx.fillText(Math.round(max - max / 4 * i), pad.l - 6, y + 4);
      }
      const g = ctx.createLinearGradient(0, pad.t, 0, pad.t + ih);
      g.addColorStop(0, (opt.c1 || 'rgba(47,125,255,.35)')); g.addColorStop(1, 'rgba(47,125,255,0)');
      ctx.beginPath(); ctx.moveTo(px(0), py(data[0].v));
      data.forEach((d, i) => ctx.lineTo(px(i), py(d.v)));
      ctx.lineTo(px(data.length - 1), pad.t + ih); ctx.lineTo(px(0), pad.t + ih); ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); data.forEach((d, i) => i ? ctx.lineTo(px(i), py(d.v)) : ctx.moveTo(px(i), py(d.v)));
      ctx.strokeStyle = opt.c2 || '#1552c9'; ctx.lineWidth = 2.4; ctx.stroke();
      data.forEach((d, i) => {
        ctx.beginPath(); ctx.arc(px(i), py(d.v), 3.4, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
        ctx.strokeStyle = opt.c2 || '#1552c9'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#5a6b8a'; ctx.textAlign = 'center';
        ctx.fillText(d.l, px(i), h - 7);
      });
    },
    ring(cv, data) {
      const { ctx, w, h } = setupCanvas(cv);
      const cx = w / 2, cy = h / 2;
      const r = Math.max(6, Math.min(w, h) / 2 - 6), ir = r * .62;
      const total = data.reduce((s, d) => s + d.v, 0) || 1;
      let start = -Math.PI / 2;
      ctx.clearRect(0, 0, w, h);
      data.forEach(d => {
        const ang = d.v / total * Math.PI * 2;
        ctx.beginPath(); ctx.arc(cx, cy, r, start, start + ang); ctx.arc(cx, cy, ir, start + ang, start, true);
        ctx.closePath(); ctx.fillStyle = d.c; ctx.fill();
        start += ang;
      });
    },
    /* 扇形图（饼图）：与 ring 一样吃 { v, c }，只是不留中心孔 */
    pie(cv, data) {
      const { ctx, w, h } = setupCanvas(cv);
      const cx = w / 2, cy = h / 2;
      const r = Math.max(6, Math.min(w, h) / 2 - 6);
      const total = data.reduce((s, d) => s + d.v, 0) || 1;
      let start = -Math.PI / 2;
      ctx.clearRect(0, 0, w, h);
      data.forEach(d => {
        const ang = d.v / total * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, start, start + ang); ctx.closePath();
        ctx.fillStyle = d.c || '#2f7dff'; ctx.fill();
        start += ang;
      });
    }
  };

  /* ---------------- AI 助理（大模型） ---------------- */
  const AI_PRESET = [
    { kw: ['薄弱', '弱项', '推荐', '建议'], a: '基于你近 30 天 1,842 张判图记录分析：火种类（打火机/点烟器）识别率仅 61%，其中"伪装成金属外壳"的样本误判最多。建议先完成《火种类专项 30 图》微课程（约 12 分钟），再进入场景化训练，预计可把识别率提升到 85%以上。' },
    { kw: ['判图', '图像', '怎么看', '识别'], a: '判图三要点：一看颜色（橙＝有机物、绿＝混合物、蓝＝金属、深蓝＝高密度），二看轮廓（刀刃、枪管、雷管特征形），三看位置（夹层、底部、电器腔）。可开启双视角对照与伪彩/黑白切换辅助判断。' },
    { kw: ['学习', '计划', '怎么学'], a: '按当前持证到期日（2026-12-31）倒推，建议每周 3 次×25 分钟：① 5 分钟薄弱点微课 ② 15 分钟判图训练 ③ 5 分钟错题复盘。系统已为你生成周计划，可在工作台一键开启。' },
    { kw: ['考试', '考核', '分数', '及格'], a: '理论≥80 分、判图≥90 分、实操≥85 分视为合格；任一项不合格可在 7 天后补考一次。你上次判图 86 分，主要失分在"厚度大/Dirty bomb遮挡"类包裹。' },
    { kw: ['证书', '到期', '换证'], a: '你持有《初级安检员上岗资格证书》，有效期至 2027-09-14，需在到期前完成 40 学时培训并通过年度考核。当前已完成 26 学时，剩 14 学时。' },
    { kw: ['导出', '报表', '报告'], a: '单位月度培训报告已自动生成（含学时、达标率、薄弱知识点分布、未达标人员清单），可在「单位管理舱 → 报表报告」下载 Excel/PDF，也可对接单位 OA 自动推送。' },
    { kw: ['打卡', '签到'], a: '今日部门打卡 48/52 人，4 人未打卡。已自动向班组长推送提醒，15:00 前仍未打卡将计入月度考核扣分项。' },
    { kw: ['题库', '组卷', '试题'], a: '题库现有图像题 24,860 道、理论题 9,120 道，支持按行业/机型/知识点/难度自动组卷，组卷后 AI 会给出难度分布与知识点覆盖率建议。' }
  ];

  function ai(opt) {
    if (document.querySelector('.ai-panel')) return;
    opt = opt || {};
    const wrap = document.createElement('div');
    wrap.className = 'ai-panel';
    wrap.innerHTML = `
      <div class="ai-box hide">
        <div class="ai-head" data-toggle>
          <span class="pulse"></span> 航安 AI 学习助理
          <span style="margin-left:auto;font-size:11px;color:#6ee7ff">收起 ▾</span>
        </div>
        <div class="ai-body" id="aiBody">
          <div class="ai-msg bot"><span>${opt.welcome || '你好，我是大模型 AI 学习助理。我可以分析你的判图薄弱点、生成学习方案，也能协助教员组卷、导出单位培训报告。'}</span></div>
        </div>
        <div class="ai-quick">
          ${(opt.suggestions || ['我的薄弱点在哪？', '给我一份本周学习计划', '判图怎么看？', '证书什么时候到期？']).map(s => `<button>${s}</button>`).join('')}
        </div>
        <div class="ai-input">
          <input id="aiInput" placeholder="输入你的问题…" />
          <button class="btn btn-sm btn-cyan" id="aiSend">发送</button>
        </div>
      </div>
      <button class="ai-launcher" data-toggle>✦</button>`;
    document.body.appendChild(wrap);

    const box = wrap.querySelector('.ai-box');
    const launcher = wrap.querySelector('.ai-launcher');
    wrap.querySelectorAll('[data-toggle]').forEach(el => el.addEventListener('click', () => {
      box.classList.toggle('hide'); launcher.classList.toggle('hide');
    }));
    const body = wrap.querySelector('#aiBody');
    const input = wrap.querySelector('#aiInput');

    function push(text, who) {
      const d = document.createElement('div');
      d.className = 'ai-msg ' + who;
      d.innerHTML = `<span>${text}</span>`;
      body.appendChild(d);
      body.scrollTop = body.scrollHeight;
    }
    function answer(q) {
      setTimeout(() => {
        const hit = AI_PRESET.find(p => p.kw.some(k => q.includes(k)));
        push(hit ? hit.a : '我已收到你的问题：「' + q + '」。该功能在正式版本中由大模型结合你的学习画像实时生成答案，Demo 演示到此结束，可试试下方的推荐问题。', 'bot');
      }, 420);
    }
    wrap.querySelector('#aiSend').addEventListener('click', () => {
      const v = input.value.trim(); if (!v) return;
      push(v, 'user'); input.value = ''; answer(v);
    });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') wrap.querySelector('#aiSend').click(); });
    wrap.querySelectorAll('.ai-quick button').forEach(b => b.addEventListener('click', () => {
      push(b.textContent, 'user'); answer(b.textContent);
    }));
  }

  /* 页面级只读提示条：无编辑权限的角色看到「只读视图 / 数据范围」说明 */
  function note(text, opt) {
    const box = document.createElement('div');
    box.className = 'role-note' + ((opt && opt.warn) ? ' warn' : '');
    box.innerHTML = `<span class="ic">${icon((opt && opt.icon) || 'shield', 15)}</span><span>${text}</span>`;
    const main = document.querySelector('.main');
    if (main) main.insertBefore(box, main.firstChild);
    return box;
  }

  /* ---------------- 通用详情抽屉 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  /* 段落渲染：sections 支持 kv / progress / list / steps / table / html / form / xray */
  function secHTML(s, idx) {
    if (!s) return '';
    const t = s.t || 'html';
    if (t === 'kv') {
      return `<div class="sheet-sec"><h4>${esc(s.title || '基本信息')}</h4><dl class="kv">${
        (s.items || []).map(it => {
          const k = Array.isArray(it) ? it[0] : it.k, v = Array.isArray(it) ? it[1] : it.v;
          return `<dt>${esc(k)}</dt><dd>${v instanceof Object && v.html ? v.html : esc(v)}</dd>`;
        }).join('')}</dl></div>`;
    }
    if (t === 'progress') {
      return `<div class="sheet-sec"><h4>${esc(s.title || '进度')}</h4>${
        (s.items || []).map(p => `<div class="pg"><div class="pg-top"><span>${esc(p.label)}</span><span class="strong">${esc(p.text != null ? p.text : p.value + '%')}</span></div>
          <div class="pg-bar"><i class="${p.value >= 100 ? 'ok' : ''}" style="width:${Math.max(0, Math.min(100, p.value))}%"></i></div></div>`).join('')}</div>`;
    }
    if (t === 'list') {
      return `<div class="sheet-sec"><h4>${esc(s.title || '明细')}</h4><div class="sec-list">${
        (s.items || []).map((it, i) => `<div class="sec-item ${it.state || ''}" data-sec="${idx}" data-i="${i}">
          <span class="no">${it.state === 'done' ? '✓' : (it.no != null ? it.no : i + 1)}</span>
          <span class="t">${esc(it.title)}${it.meta ? `<span class="m"> · ${esc(it.meta)}</span>` : ''}</span>
          ${it.right ? `<span class="m">${esc(it.right)}</span>` : ''}
          ${it.st ? `<span class="st">${esc(it.st)}</span>` : ''}</div>`).join('')}</div></div>`;
    }
    if (t === 'steps') {
      return `<div class="sheet-sec"><h4>${esc(s.title || '处理流程')}</h4><div class="tl">${
        (s.items || []).map(it => `<div class="tl-i ${it.on ? 'on' : ''}"><div class="tm">${esc(it.time || '')}</div>
          <div class="strong">${esc(it.title)}</div>${it.desc ? `<div class="small muted">${esc(it.desc)}</div>` : ''}</div>`).join('')}</div></div>`;
    }
    if (t === 'table') {
      return `<div class="sheet-sec"><h4>${esc(s.title || '数据')}</h4><table class="tb"><thead><tr>${
        (s.head || []).map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${
        (s.rows || []).map(r => `<tr>${r.map(c => `<td>${c instanceof Object && c.html ? c.html : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    if (t === 'form') {
      /* layout:'grid' → 标签在左、字段两列（新建 / 配置类弹窗）；默认保持一行一字段 */
      const grid = s.layout === 'grid';
      /* kn = 知识点分类三级下拉 */
      /* type:'html' → 字段自带控件 HTML（日期区间之类非标控件），label 仍由栅格统一排 */
      const ctlOf = f => f.type === 'html'
        ? (f.html || '')
        : f.type === 'kn'
        ? `<div class="kn-pick">
            <select data-kn1 class="ph"><option value="">请选择一级分类</option></select>
            <select data-kn2 class="ph" disabled><option value="">请选择二级分类</option></select>
            <select data-kn3 class="ph" disabled><option value="">请选择三级分类</option></select>
          </div>`
        : f.type === 'select'
        ? `<select name="${esc(f.k)}">${(f.options || []).map(o => `<option${o === f.value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
        : f.type === 'textarea'
          ? `<textarea name="${esc(f.k)}" placeholder="${esc(f.ph || '')}">${esc(f.value || '')}</textarea>`
          : `<input name="${esc(f.k)}" type="${esc(f.type || 'text')}" value="${esc(f.value || '')}" placeholder="${esc(f.ph || '')}" />`;
      const body = (s.fields || []).map(f => grid
        ? `<div class="fg${f.wide ? ' wide' : ''}"><label class="lb">${f.req ? '<span class="req">*</span>' : ''}${esc(f.label)}</label>`
          + `<div class="fc">${ctlOf(f)}${f.hint ? `<div class="hint">${esc(f.hint)}</div>` : ''}</div></div>`
        : `<div class="form-control"><label>${esc(f.label)}</label>${ctlOf(f)}</div>`).join('');
      return `<div class="sheet-sec">${s.title === '' ? '' : `<h4>${esc(s.title || '填写信息')}</h4>`}<form data-form="${idx}">${
        grid ? `<div class="form-grid">${body}</div>` : body
        }${s.submit === false ? '' : `<button class="btn btn-primary btn-sm" type="submit">${esc(s.submit || '提交')}</button>`}</form></div>`;
    }
    if (t === 'xray') {
      return `<div class="sheet-sec"><h4>${esc(s.title || '图像')}</h4><div data-xray-sec="${idx}" style="background:#04101f;border-radius:10px;overflow:hidden"></div></div>`;
    }
    return `<div class="sheet-sec">${s.html || ''}</div>`;
  }

  let sheetZ = 151;
  function sheet(opt) {
    opt = opt || {};
    const mask = document.createElement('div');
    mask.className = 'sheet-mask';
    const el = document.createElement('aside');
    el.className = 'sheet' + (opt.center ? ' sheet-center' : '');
    if (opt.width) el.style.width = typeof opt.width === 'number' ? Math.max(opt.width, 640) + 'px' : opt.width;
    el.style.zIndex = mask.style.zIndex = ++sheetZ;
    document.body.appendChild(mask); document.body.appendChild(el);

    const api = {
      el, mask,
      close() {
        el.classList.remove('show'); mask.classList.remove('show');
        setTimeout(() => { el.remove(); mask.remove(); }, 260);
      },
      /* 重绘内容（用于学习进度推进等） */
      update(next) {
        Object.assign(opt, next || {});
        paint();
      }
    };

    function paint() {
      el.innerHTML = `
        <div class="sheet-head">
          <div>
            <h3>${esc(opt.title || '详情')}</h3>
          </div>
          ${opt.tag ? `<span class="tag ${opt.tagCls || 'tag-blue'}">${esc(opt.tag)}</span>` : ''}
          <button class="sheet-x" type="button">✕</button>
        </div>
        <div class="sheet-body">${(opt.sections || []).map(secHTML).join('')}</div>
        ${(opt.actions && opt.actions.length) ? `<div class="sheet-foot"></div>` : ''}`;
      const foot = el.querySelector('.sheet-foot');
      (opt.actions || []).forEach(a => {
        const b = document.createElement('button');
        b.className = 'btn btn-sm ' + (a.cls || 'btn-outline');
        b.textContent = a.text;
        b.addEventListener('click', () => {
          /* submit:true → 底部按钮提交弹窗里的表单（校验逻辑仍走 onSubmit） */
          if (a.submit) {
            const f = el.querySelector('form[data-form]');
            if (!f) return;
            if (f.requestSubmit) f.requestSubmit();
            else f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
            return;
          }
          a.on && a.on(api, b);
        });
        foot.appendChild(b);
      });
      el.querySelector('.sheet-x').addEventListener('click', api.close);

      // 清单点击
      el.querySelectorAll('.sec-item').forEach(it => {
        const s = (opt.sections || [])[+it.dataset.sec];
        const item = (s.items || [])[+it.dataset.i];
        if (item && item.on) it.addEventListener('click', () => item.on(api, item));
      });
      // 表单提交
      el.querySelectorAll('form[data-form]').forEach(f => {
        const s = (opt.sections || [])[+f.dataset.form];
        f.addEventListener('submit', e => {
          e.preventDefault();
          const vals = {};
          new FormData(f).forEach((v, k) => { vals[k] = v; });
          s.onSubmit && s.onSubmit(vals, api);
        });
      });
      // X 光图渲染：section 带 viewer 时使用公共查看组件（处理预设 / 对照 / 伪彩，融入各环节）
      // caseId 指向 assets/js/xray-cases.js 的真实判图素材，缺省时由 seed 决定用哪张真实图
      if (global.XRay) {
        el.querySelectorAll('[data-xray-sec]').forEach(d => {
          const s = (opt.sections || [])[+d.dataset.xraySec];
          if (s.viewer && global.XRay.viewer) {
            global.XRay.viewer(d, {
              seed: s.seed, caseId: s.caseId || '', items: s.items, dual: s.dual !== false,
              real: !!s.real, mode: s.mode, altView: s.altView, grid: s.grid, secure: !!s.secure
            });
          } else {
            global.XRay.render(d, { seed: s.seed, caseId: s.caseId || '', items: s.items, view: s.view, mode: s.mode, real: s.real });
          }
        });
      }
    }
    paint();
    requestAnimationFrame(() => { mask.classList.add('show'); el.classList.add('show'); });
    mask.addEventListener('click', api.close);
    document.addEventListener('keydown', function escClose(e) {
      if (e.key === 'Escape') { api.close(); document.removeEventListener('keydown', escClose); }
    });
    return api;
  }

  /* 轻量确认框：替代「只弹一句 toast」的操作型按钮 */
  function confirmBox(opt) {
    opt = opt || {};
    const mask = document.createElement('div');
    mask.className = 'sheet-mask';
    const el = document.createElement('div');
    el.className = 'confirm';
    el.innerHTML = `<h3>${esc(opt.title || '确认操作')}</h3><p>${esc(opt.text || '')}</p><div class="row"></div>`;
    document.body.appendChild(mask); document.body.appendChild(el);
    const close = () => { el.classList.remove('show'); mask.classList.remove('show'); setTimeout(() => { el.remove(); mask.remove(); }, 220); };
    const row = el.querySelector('.row');
    const mk = (text, cls, fn) => {
      const b = document.createElement('button');
      b.className = 'btn btn-sm ' + cls; b.textContent = text;
      b.addEventListener('click', () => { fn && fn(close); if (!fn || fn.length === 0) close(); });
      row.appendChild(b); return b;
    };
    mk(opt.cancel || '取消', 'btn-outline', () => close());
    mk(opt.ok || '确认', opt.danger ? 'btn-danger' : 'btn-primary', c => { opt.onOk && opt.onOk(c); });
    requestAnimationFrame(() => { mask.classList.add('show'); el.classList.add('show'); });
    mask.addEventListener('click', close);
    return { close, el };
  }

  /* 真实文件下载：把「导出/下载模板」变成可保存的文件 */
  /* 列表分页条：state = { page, size } 由调用方持有，rerender 为重新渲染该列表的函数 */
  function pageBar(box, state, total, rerender) {
    const el = typeof box === 'string' ? document.getElementById(box) : box;
    if (!el) return;
    const pages = Math.max(1, Math.ceil(total / state.size));
    state.page = Math.min(Math.max(1, state.page), pages);
    const from = total ? (state.page - 1) * state.size + 1 : 0;
    const to = Math.min(total, state.page * state.size);
    let nums = '';
    for (let i = 1; i <= pages; i++) nums += '<button class="' + (i === state.page ? 'on' : '') + '" data-pg="' + i + '">' + i + '</button>';
    el.innerHTML =
      '<span>共 ' + total + ' 条' + (total ? '，当前 ' + from + '-' + to + ' 条' : '') + '</span>' +
      '<select data-pgsize>' + [10, 20, 50].map(s => '<option value="' + s + '"' + (s === state.size ? ' selected' : '') + '>' + s + ' 条/页</option>').join('') + '</select>' +
      '<div class="pgs"><button data-pg="' + (state.page - 1) + '"' + (state.page <= 1 ? ' disabled' : '') + '>上一页</button>' +
      nums + '<button data-pg="' + (state.page + 1) + '"' + (state.page >= pages ? ' disabled' : '') + '>下一页</button></div>';
    el.querySelectorAll('[data-pg]').forEach(b => b.addEventListener('click', () => {
      const p = +b.dataset.pg;
      if (p < 1 || p > pages || p === state.page) return;
      state.page = p; rerender();
    }));
    const sel = el.querySelector('[data-pgsize]');
    sel.addEventListener('change', () => { state.size = +sel.value; state.page = 1; rerender(); });
  }

  /* 分页取当前页数据 */
  function pageSlice(list, state) {
    const pages = Math.max(1, Math.ceil(list.length / state.size));
    state.page = Math.min(Math.max(1, state.page), pages);
    const start = (state.page - 1) * state.size;
    return list.slice(start, start + state.size);
  }

  /* data 传字节数组且 type='pdf' 时按二进制下载；默认导出 Excel，显式传 type 才按 CSV / HTML / TXT 处理 */
  function saveBlob(name, blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  /* ---------- Excel（SheetJS）：按需加载，只有真要导出 / 解析时才拉这 861KB ---------- */
  const XLSX_SRC = 'assets/js/vendor/xlsx.full.min.js?v=20261014.515';
  let xlsxP = null;
  function xlsxReady() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (xlsxP) return xlsxP;
    xlsxP = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = XLSX_SRC;
      s.onload = () => res(window.XLSX);
      s.onerror = () => rej(new Error('xlsx load fail'));
      document.head.appendChild(s);
    });
    return xlsxP;
  }
  /* 下载名统一成 .xlsx（调用处写的还是 .csv 也照样换掉） */
  function xlsxName(name) {
    return String(name).replace(/\.(csv|xls|xlsx)$/i, '') + '.xlsx';
  }
  /* 二维数组 → 工作表；列宽按内容自适应，免得打开后一屏全是 #### */
  function toSheet(rows) {
    const grid = rows.map(r => (Array.isArray(r) ? r : [r]).map(c => (c == null ? '' : c)));
    const ws = XLSX.utils.aoa_to_sheet(grid);
    const w = [];
    grid.forEach(r => r.forEach((c, i) => {
      const n = String(c).replace(/[^\x00-\xff]/g, 'aa').length;
      if (n > (w[i] || 0)) w[i] = n;
    }));
    ws['!cols'] = w.map(n => ({ wch: Math.min(42, Math.max(8, n + 2)) }));
    return ws;
  }

  function download(name, data, type) {
    type = type || 'xlsx';
    if (type === 'pdf') {
      saveBlob(name, new Blob([data], { type: 'application/pdf' }));
      return;
    }
    if (type === 'csv' || type === 'html' || type === 'txt' || type === 'text') {
      let content = data;
      if (Array.isArray(data)) {
        content = data.map(r => r.map(c => {
          const s = String(c == null ? '' : c);
          return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        }).join(',')).join('\r\n');
        content = '\ufeff' + content; // Excel 中文 BOM
      }
      const mime = type === 'csv' ? 'text/csv;charset=utf-8'
        : type === 'html' ? 'text/html;charset=utf-8'
          : 'text/plain;charset=utf-8';
      saveBlob(name, new Blob([content], { type: mime }));
      toast('已下载：' + name);
      return;
    }
    /* 默认：导出 Excel */
    const nm = xlsxName(name);
    const rows = Array.isArray(data) ? data : [[String(data == null ? '' : data)]];
    xlsxReady().then(X => {
      const wb = X.utils.book_new();
      X.utils.book_append_sheet(wb, toSheet(rows), '导出数据');
      X.writeFile(wb, nm);
      toast('已下载：' + nm);
    }).catch(() => toast('Excel 组件加载失败，请刷新页面重试'));
  }

  /* 导入：读用户选的 Excel / CSV，统一回调二维数组（字符串，首行通常是表头） */
  function readTable(file, cb) {
    xlsxReady().then(X => {
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const wb = X.read(new Uint8Array(rd.result), { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = X.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '', blankrows: false });
          cb(rows.map(r => (Array.isArray(r) ? r : [r]).map(c => String(c == null ? '' : c).trim())));
        } catch (e) { cb([]); }
      };
      rd.onerror = () => cb([]);
      rd.readAsArrayBuffer(file);
    }).catch(() => { toast('Excel 组件加载失败，请刷新页面重试'); cb([]); });
  }

  /* 跨页跳转并可定位到指定页签 */
  function go(file, opt) {
    opt = opt || {};
    if (opt.tab) sessionStorage.setItem('demo_tab_' + file.split('#')[0], opt.tab);
    location.href = file + (opt.hash ? '#' + opt.hash : '');
  }

  /* 打开页面后按 sessionStorage 定位页签（配合 App.go） */
  function restoreTab() {
    const file = ((location.pathname.split('/').pop()) || 'index.html').split('?')[0];
    const k = sessionStorage.getItem('demo_tab_' + file);
    if (!k) return;
    sessionStorage.removeItem('demo_tab_' + file);
    const b = document.querySelector(`[data-tabs] button[data-key="${k}"]`);
    if (b && b.style.display !== 'none') { b.click(); b.scrollIntoView({ block: 'center' }); }
  }

  /* 演示用伪二维码：确定性图案，明确标注非可扫描，避免与真实证书服务混淆 */
  function qrHTML(text) {
    let h = 0; for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const n = 21; let cells = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const inCorner = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
      let on;
      if (inCorner) {
        const cx = x >= n - 7 ? x - (n - 7) : x, cy = y >= n - 7 ? y - (n - 7) : y;
        on = cx === 0 || cy === 0 || cx === 6 || cy === 6 || (cx >= 2 && cx <= 4 && cy >= 2 && cy <= 4);
      } else {
        h = (h * 1103515245 + 12345) >>> 0;
        on = ((h >>> 16) & 1) === 1;
      }
      if (on) cells += `<i style="grid-area:${y + 1}/${x + 1}"></i>`;
    }
    return `<div class="qr" style="grid-template-columns:repeat(21,1fr);grid-template-rows:repeat(21,1fr)">${cells}</div>`;
  }

  /* ---------------- 通用动作绑定：让「只有一句提示」的按钮具备真实行为 ----------------
     支持的 data-act：export（导出所在表格 / 卡片数据为 Excel）、detail（打开该行详情抽屉）、
     confirm（二次确认并标记已处理）、sheet（说明抽屉）、go（跳转并定位页签）          */
  function tableRows(tb) {
    const head = [...tb.querySelectorAll('thead th')].map(th => th.textContent.trim());
    const rows = [...tb.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.textContent.trim()));
    return [head].concat(rows);
  }
  function nearestTable(el) {
    return el.closest('table') || (el.closest('.card') && el.closest('.card').querySelector('table'));
  }
  function actExport(el) {
    const tb = nearestTable(el);
    const prefix = el.dataset.name || ((document.title || '数据').split(/[·|｜]/)[0].trim() + '-导出');
    const name = prefix.endsWith('.csv') ? prefix : prefix + '.csv';
    if (tb) return download(name, tableRows(tb));
    download(name, [['项目', '内容'], [el.dataset.title || '操作', el.dataset.text || '']]);
  }
  function actDetail(el) {
    const tr = el.closest('tr');
    const tb = tr ? tr.closest('table') : nearestTable(el);
    const items = [];
    if (tb && tr) {
      const head = [...tb.querySelectorAll('thead th')].map(th => th.textContent.trim());
      [...tr.children].forEach((td, i) => { if (head[i]) items.push([head[i], td.textContent.trim()]); });
    }
    const title = el.dataset.title || (tr ? tr.children[0].textContent.trim() : '详情');
    const sections = [];
    if (items.length) sections.push({ t: 'kv', title: '明细信息', items });
    if (el.dataset.text) sections.push({ t: 'html', html: `<div class="small muted">${esc(el.dataset.text)}</div>` });
    sheet({
      title, tag: el.dataset.tag || '详情', width: 540, sections,
      actions: [
        { text: '导出本条', cls: 'btn-outline', on: () => download(`${title}.csv`, [['字段', '值']].concat(items)) },
        { text: '关闭', cls: 'btn-primary', on: a => a.close() }
      ]
    });
  }
  function actConfirm(el) {
    const done = el.dataset.done || '已处理';
    confirmBox({
      title: el.dataset.title || '确认操作',
      text: el.dataset.text || '',
      ok: el.dataset.ok || '确认',
      danger: el.dataset.danger === '1',
      onOk: c => {
        el.textContent = done; el.disabled = true;
        el.className = 'btn btn-sm btn-outline';
        c(); toast(el.dataset.text || done);
      }
    });
  }
  function actSheet(el) {
    const body = (el.dataset.text || '').split('｜').filter(Boolean);
    sheet({
      title: el.dataset.title || '操作说明', tag: el.dataset.tag || '操作', width: 520,
      sections: [
        { t: 'kv', title: '操作信息', items: [
          ['操作', el.dataset.title || '—'], ['对象', el.dataset.sub || '当前记录'],
          ['执行人', (global.DB && DB.me && DB.me.name) || '当前用户'], ['时间', new Date().toLocaleString('zh-CN', { hour12: false })]] },
        { t: 'list', title: '执行结果', items: body.length ? body.map((t, i) => ({ no: i + 1, title: t, state: 'done' }))
          : [{ no: 1, title: el.dataset.text || '操作已完成', state: 'done' }] }
      ],
      actions: [{ text: '知道了', cls: 'btn-primary', on: a => a.close() }]
    });
  }
  /* 页面脚本动态渲染的按钮也能自动获得行为；同时重算版式（对齐 / 长表格限高） */
  function autoBind() {
    let t = null;
    new MutationObserver(() => {
      if (t) return;
      t = setTimeout(() => { t = null; bindActions(); alignCols(); clampTables(); }, 60);
    }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------------- 版式统一：左右分栏底部对齐 ----------------
     课程学习页用 JS 把大纲锁到舞台同高；这里把该规则通用化：
     两列内容底部不齐时，把较矮一列的最后一张卡片补高，避免页面底部参差。 */
  function alignCols() {
    document.querySelectorAll('.cols-2').forEach(box => {
      const cols = Array.from(box.children).filter(c => c.offsetParent !== null);
      if (cols.length !== 2) return;
      cols.forEach(c => {
        Array.from(c.children).forEach(x => { x.style.minHeight = ''; x.style.marginBottom = ''; });
      });
      const bottom = cols.map(c => {
        const last = c.lastElementChild;
        if (!last) return c.getBoundingClientRect().height;
        return last.getBoundingClientRect().bottom - c.getBoundingClientRect().top;
      });
      const target = Math.max(bottom[0] || 0, bottom[1] || 0);
      if (!target) return;
      cols.forEach((c, i) => {
        const gap = target - bottom[i];
        /* 差太小不必动；差太大说明是内容量本身不同，硬拉会出现大片空白 */
        if (gap < 8 || gap > 260) return;
        const kids = Array.from(c.children).filter(x => x.offsetParent !== null);
        const last = kids[kids.length - 1];
        if (!last) return;
        /* 补白优先摊到卡片间距上（每张最多 +60px），避免单张卡片内出现一大片空白 */
        let rest = gap;
        const gaps = Math.max(0, kids.length - 1);
        if (gaps) {
          const per = Math.min(60, Math.floor(gap / gaps));
          if (per > 6) {
            for (let j = 0; j < kids.length - 1; j++) kids[j].style.marginBottom = per + 'px';
            rest = gap - per * gaps;
          }
        }
        if (rest > 4) last.style.minHeight = (last.offsetHeight + rest) + 'px';
      });
    });
  }

  /* ---------------- 版式统一：长表格在卡内滚动 ----------------
     与课程学习页大纲一致：超长表格不把整页撑长，改为卡片内部滚动。 */
  const CLAMP_H = 420;
  function clampTables() {
    /* 页面标注 data-scroll 的长列表：统一卡内滚动 */
    document.querySelectorAll('[data-scroll]').forEach(el => el.classList.add('scroll-y'));
    /* 超长表格自动加滚动容器（弹窗内的表格由弹窗自身滚动，跳过） */
    document.querySelectorAll('.card-pad table').forEach(tb => {
      if (tb.closest('.sheet')) return;
      const box = tb.parentElement;
      if (!box || box.classList.contains('scroll-y')) return;
      if (tb.getBoundingClientRect().height <= CLAMP_H) return;   // 短表格不动
      const wrap = document.createElement('div');
      wrap.className = 'scroll-y';
      box.insertBefore(wrap, tb);
      wrap.appendChild(tb);
    });
  }

  /* ---------------- 兜底：本地存储写入失败不中断脚本 ----------------
     存储写满 / 被禁用时 setItem 会抛错，历史上表现为「点了跳转却是空白页」。
     统一包一层：失败只提示一次，页面继续跑。 */
  let storeWarned = false;
  function safeStore() {
    if (Storage.prototype.__safe) return;
    const raw = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      try { return raw.call(this, k, v); }
      catch (e) {
        if (!storeWarned) {
          storeWarned = true;
          console.warn('[App] 本地存储写入失败：' + ((e && e.name) || e));
          toast('本地存储空间不足或已被浏览器禁用，本次改动未保存');
        }
        return undefined;
      }
    };
    Storage.prototype.__safe = 1;
  }

  /* ---------------- 兜底：页面渲染异常不白屏 ----------------
     与课程学习页 showFail 一致：主内容没渲染出来时给出可操作提示卡。 */
  function failCard(msg, back) {
    return `<div class="card"><div class="card-pad" style="text-align:center;padding:60px 20px">
      <div class="strong" style="font-size:16px">页面内容加载失败</div>
      <div class="small muted mt8">${esc(String(msg || ''))}</div>
      <div class="small muted mt8">多为本地演示数据异常或浏览器存储已满导致，可清除本站数据后重试。</div>
      <a class="btn btn-primary mt16" href="${esc(back || (MENUS[getRole()] || MENUS.student).home)}">返回首页</a>
    </div></div>`;
  }
  /* 页面脚本用它包住主渲染：异常时不再留下半渲染的空白页 */
  function boot(fn, opt) {
    opt = opt || {};
    try { fn(); } catch (e) {
      console.error('[App] 页面渲染失败：', e);
      const main = document.querySelector('.main');
      if (main) main.insertAdjacentHTML('beforeend', failCard((e && e.message) || e, opt.back));
    }
  }
  /* 未捕获错误兜底：主内容几乎为空时才补提示卡，避免覆盖已渲染好的页面 */
  function guardGlobal() {
    const onErr = err => {
      const main = document.querySelector('.main');
      if (!main || main.dataset.failed) return;
      if ((main.innerText || '').trim().length > 120) return;
      main.dataset.failed = '1';
      main.insertAdjacentHTML('beforeend', failCard((err && err.message) || err));
    };
    window.addEventListener('error', ev => onErr(ev.error || ev.message));
    window.addEventListener('unhandledrejection', ev => onErr(ev.reason));
  }

  function bindActions(root) {
    (root || document).querySelectorAll('[data-act]').forEach(el => {
      if (el.dataset.bound === '1') return;
      el.dataset.bound = '1';
      el.addEventListener('click', () => {
        const a = el.dataset.act;
        if (a === 'export') actExport(el);
        else if (a === 'detail') actDetail(el);
        else if (a === 'confirm') actConfirm(el);
        else if (a === 'sheet') actSheet(el);
        else if (a === 'go') go(el.dataset.to, { tab: el.dataset.tab });
      });
    });
  }

  /* 筛选条里的知识点三级联动：选上级解锁并重建下级，同时把 change 派发出去让筛选条件跟着清空 */
  function knCascade(bar) {
    if (!bar) return;
    const s1 = bar.querySelector('[data-q="kn1"]');
    const s2 = bar.querySelector('[data-q="kn2"]');
    const s3 = bar.querySelector('[data-q="kn3"]');
    if (!s1 || !s2 || !s3) return;
    const tree = (typeof LMS !== 'undefined' && LMS.knowledge) ? LMS.knowledge() : [];
    const PH = ['请选择一级分类', '请选择二级分类', '请选择三级分类'];
    const opts = (list) => list.map(n => '<option value="' + esc(n.id) + '">' + esc(n.t) + '</option>').join('');
    const fill = (el, list, ph) => { el.innerHTML = '<option value="">' + ph + '</option>' + opts(list || []); };
    const emit = (el) => el.dispatchEvent(new Event('change', { bubbles: true }));
    fill(s1, tree, PH[0]); fill(s2, [], PH[1]); fill(s3, [], PH[2]);
    s2.disabled = true; s3.disabled = true;
    s1.addEventListener('change', () => {
      const a = tree.find(x => x.id === s1.value);
      fill(s2, a ? a.ch : [], PH[1]); s2.disabled = !s1.value;
      fill(s3, [], PH[2]); s3.disabled = true;
      emit(s2); emit(s3);
    });
    s2.addEventListener('change', () => {
      const a = tree.find(x => x.id === s1.value);
      const b = a && (a.ch || []).find(x => x.id === s2.value);
      fill(s3, b ? b.ch : [], PH[2]); s3.disabled = !s2.value;
      emit(s3);
    });
    /* 筛选条自己的重置会先清空值，这里把下级的选项也复位 */
    bar.querySelector('[data-reset]').addEventListener('click', () => {
      fill(s2, [], PH[1]); s2.disabled = true;
      fill(s3, [], PH[2]); s3.disabled = true;
    });
  }

  /* 全站兜底与版式统一：在脚本加载时即生效 */
  safeStore();
  guardGlobal();

  global.App = {
    icon, mount, toast, chart, ai, getRole, setRole, saveRole, can, canPage, note, denied,
    permOf: permOf, setPerm: setPerm, resetPerm: resetPerm,
    roleName, roleOptions: roleOptions, userRole: userRole, setUserRole: setUserRole,
    roleLabel: roleLabel, ICONS, PERMS, ROLE_TEXT, bindTabs, bindReveal, bindCounter,
    sheet, confirmBox, download, readTable, go, restoreTab, esc, bindActions, qrHTML,
    knCascade,
    pageBar, pageSlice,
    openMsg, msgList,
    boot, alignCols, clampTables, failCard
  };

  function roleName() { return (ROLE_TEXT[getRole()] || ROLE_TEXT.student).n; }
})(window);
