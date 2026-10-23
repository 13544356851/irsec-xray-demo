/* ============================================================
   机考试卷与判分
   ------------------------------------------------------------
   PC 端机考页（exam.html）与微信小程序答题页共用这一份：
   题干与正确答案全部由真实素材的判读结论（XRay.truth）生成，
   保证「图所见」＝「题所答」；判分口径也只写在这里，两端口径一致。

   - 图像判读题 10 分，理论题 5 分
   - 满分 100 分制按「得分 / 卷面总分」折算正确率，≥80% 为合格
   ============================================================ */
(function (global) {
  'use strict';

  var FULL_IMG = 10, FULL_TXT = 5, PASS_RATE = 0.8, SEC = 10 * 60;

  /* 图像判读：是否存在危险 / 限制物品 */
  function judgeQ(caseId, seed) {
    var t = XRay.truth(seed, { caseId: caseId });
    return {
      type: 'img', caseId: caseId, seed: seed,
      q: '【快速判断】判读图中包裹的 X 光图像，是否存在危险 / 限制物品？',
      opts: [
        '存在危险物品，应结合物品类别按规定处置',
        '未发现危险物品，可正常放行',
        '图像密度不足，无法判读',
        '存在危险物品但无需处置'
      ],
      a: t && t.threat ? 0 : 1,
      tip: t && t.threat
        ? '真实判读结论：存在危险物品——' + t.cls + '。判读要点：先看伪彩定类别，再看轮廓 / 位置。'
        : '真实判读结论：未发现危险物品，图像无异常密度堆积与可疑轮廓，可放行。'
    };
  }

  /* 图像判读：违禁品类别 */
  function kindQ(caseId, seed) {
    var t = XRay.truth(seed, { caseId: caseId });
    var kinds = ['火种', '锐器', '弹药', '无违禁品'];
    var right = t && t.threat ? (t.name || '违禁品') : '无违禁品';
    var opts = kinds.indexOf(right) >= 0 ? kinds : ['火种', '锐器', '弹药', right];
    return {
      type: 'img', caseId: caseId, seed: seed,
      q: '图中包裹的危险物品属于下列哪一类？',
      opts: opts, a: opts.indexOf(right),
      tip: t && t.threat
        ? '真实判读结论：' + t.cls + '。可切「高亮增强 / 有机物剔除」复核该物品的密度与轮廓。'
        : '真实判读结论：未发现危险物品。'
    };
  }

  /* 本场试卷：3 道图像判读 + 3 道理论 */
  function build() {
    return [
      judgeQ('xrc-16', 1101),
      kindQ('xrc-01', 1102),
      {
        type: 'txt',
        q: '根据《民航安检工作手册》，旅客随身携带液态物品单体容器容积不得超过多少？',
        opts: ['50 mL', '100 mL', '150 mL', '200 mL'], a: 1,
        tip: '国内航班随身携带液态物品每件不超过 100 mL，需置于透明塑料袋中。'
      },
      kindQ('xrc-17', 1103),
      {
        type: 'txt',
        q: 'X 射线机安全联锁装置失效时的正确处置是？',
        opts: ['继续运行并加强观察', '立即停机、报告并悬挂故障标识', '调高射线剂量继续判图', '交由旅客自行处理'], a: 1,
        tip: '联锁失效属重大安全隐患，须立即停机报告并设置故障标识。'
      },
      {
        type: 'txt',
        q: '发现疑似爆炸物时的第一处置原则是？',
        opts: ['立即开包确认', '撤离无关人员、启动预案并上报', '直接搬离行李转盘', '通知旅客自行认领'], a: 1,
        tip: '先控制现场、疏散人员并上报，严禁非专业人员触碰。'
      }
    ];
  }

  /* 判分：answers[i] 是选项下标，-1 表示未作答；o 可带 title / sec / gid */
  function grade(list, answers, o) {
    o = o || {};
    var per = list.map(function (q, i) {
      var full = q.type === 'img' ? FULL_IMG : FULL_TXT;
      var ok = answers[i] === q.a;
      return {
        n: i + 1, type: q.type, kind: q.type === 'img' ? '图像判读题' : '理论题',
        full: full, got: ok ? full : 0, ok: ok,
        q: q.q, mineIdx: answers[i], rightIdx: q.a,
        mine: answers[i] >= 0 ? ('ABCD'[answers[i]] + '. ' + q.opts[answers[i]]) : '未作答',
        right: 'ABCD'[q.a] + '. ' + q.opts[q.a],
        opts: q.opts,                 /* 错题集按原题选项重练 */
        tip: q.tip || '',
        img: q.type === 'img' ? { caseId: q.caseId || '', seed: q.seed } : null
      };
    });
    var full = per.reduce(function (s, x) { return s + x.full; }, 0);
    var score = per.reduce(function (s, x) { return s + x.got; }, 0);
    var kind = {};
    per.forEach(function (x) {
      kind[x.kind] = kind[x.kind] || { n: 0, got: 0, full: 0 };
      kind[x.kind].n++; kind[x.kind].full += x.full; kind[x.kind].got += x.got;
    });
    return {
      key: 'EX' + Date.now().toString(36) + Math.floor(Math.random() * 900 + 100),
      gid: o.gid || '',
      title: o.title || '在线考核',
      at: new Date().toISOString(),
      sec: o.sec || 0,
      total: per.length,
      right: per.filter(function (x) { return x.ok; }).length,
      score: score, full: full,
      acc: Math.round(score / full * 1000) / 10,
      pass: score / full >= PASS_RATE,
      kind: kind, per: per
    };
  }

  global.ExamPaper = {
    build: build, grade: grade,
    SEC: SEC, FULL_IMG: FULL_IMG, FULL_TXT: FULL_TXT, PASS_RATE: PASS_RATE
  };
})(window);
