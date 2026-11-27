/* ================= 赛制表引擎（技术要求 2（9）/ 3（6）） =================
   单败淘汰 / 双败淘汰 / 小组循环积分，三种赛制共用一套对阵结构：
   match = { id, rd, grp, a, b, sa, sb, winner, loser, slotA, slotB, nextW, nextL, done, auto }
   slotX = { src, kind, side }：src 指向来源比赛 id，kind 取 winner/loser，side 落到目标场 a/b 位。
   advance() 录入比分后自动推进：胜者晋级填充下一场；
   单败败者直接淘汰（另设一场季军赛）；双败胜者组败者掉入败者组、败者组两败淘汰，
   最终胜者组第一对败者组第一争夺总冠军；循环积分累计积分榜取前三。
   轮空（BYE）自动晋级；g-admin（配置生成）与 g-hall（对阵图）共用本引擎。 */
window.Bracket = (function () {
  const BYE = '#BYE';                        /* 轮空占位，渲染层显示「轮空」 */
  function keyOf(kind) { return kind === 'team' ? 'demo_ca_team_bracket' : 'demo_ca_bracket'; }
  function load(kind) {
    try { return JSON.parse(localStorage.getItem(keyOf(kind)) || 'null'); } catch (e) { return null; }
  }
  function save(kind, o) { try { localStorage.setItem(keyOf(kind), JSON.stringify(o)); } catch (e) {} }
  function clear(kind) { try { localStorage.removeItem(keyOf(kind)); } catch (e) {} }

  function mk(o) {
    return Object.assign({ a: null, b: null, sa: null, sb: null, winner: null, loser: null,
      slotA: null, slotB: null, nextW: null, nextL: null, done: false, auto: false }, o);
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pow2(n) { let k = 1; while ((1 << k) < n) k++; return k; }
  function byId(o, id) { return o.matches.filter(function (m) { return m.id === id; })[0] || null; }

  /* 把就绪的轮空场自动打完并向下填充 */
  function settle(o) {
    let changed = true;
    while (changed) {
      changed = false;
      o.matches.forEach(function (m) {
        if (!m.done && m.a != null && m.b != null && (m.a === BYE || m.b === BYE)) {
          m.winner = m.a === BYE ? m.b : m.a;
          m.loser = BYE; m.done = true; m.auto = true; changed = true;
          fillNext(o, m, m.nextW, m.winner, 'winner');
          fillNext(o, m, m.nextL, m.loser, 'loser');
        }
      });
    }
  }
  /* kind 显式传入：轮空场（轮空 vs 轮空）胜败双方都是 BYE，靠比较 winner 判不出来 */
  function fillNext(o, m, nid, who, kind) {
    if (!nid || who == null) return;
    const t = byId(o, nid);
    if (!t) return;
    ['slotA', 'slotB'].forEach(function (sk) {
      const s = t[sk];
      if (s && s.src === m.id && s.kind === kind) t[s.side || 'a'] = who;
    });
  }

  /* —— 单败淘汰：抽签 1V1，胜者晋级败者淘汰，直至冠亚季军 —— */
  function genSingle(names, byOrder) {
    const ps = byOrder ? names.slice() : shuffle(names);
    const k = pow2(ps.length), total = 1 << k;
    const pad = ps.concat(Array(total - ps.length).fill(BYE));
    const ms = [];
    const wid = function (r, i) { return 'W' + r + 'M' + i; };
    /* 晋级轮 R1..R(k-1)；第 k 轮就是总决赛 F（slotA/B 来自半决赛 W(k-1)M0/M1） */
    const semi = k - 1;
    for (let r = 1; r <= semi; r++) {
      const cnt = total >> r;
      for (let i = 0; i < cnt; i++) {
        ms.push(mk({
          id: wid(r, i), rd: r, grp: 'W',
          a: r === 1 ? pad[i * 2] : null, b: r === 1 ? pad[i * 2 + 1] : null,
          slotA: r === 1 ? null : { src: wid(r - 1, i * 2), kind: 'winner', side: 'a' },
          slotB: r === 1 ? null : { src: wid(r - 1, i * 2 + 1), kind: 'winner', side: 'b' },
          nextW: r < semi ? wid(r + 1, Math.floor(i / 2)) : 'F',
          nextL: r === semi && k > 1 ? 'P3' : null
        }));
      }
    }
    if (k > 1) {
      ms.push(mk({ id: 'P3', rd: k, grp: '3',
        slotA: { src: wid(semi, 0), kind: 'loser', side: 'a' },
        slotB: { src: wid(semi, 1), kind: 'loser', side: 'b' } }));
      ms.push(mk({ id: 'F', rd: k, grp: 'F',
        slotA: { src: wid(semi, 0), kind: 'winner', side: 'a' },
        slotB: { src: wid(semi, 1), kind: 'winner', side: 'b' } }));
    } else {
      /* 2 人：直接一场决赛，无季军赛 */
      ms.push(mk({ id: 'F', rd: 1, grp: 'F', a: pad[0], b: pad[1] }));
    }
    const o = {
      mode: 'single', modeNm: '单败淘汰制',
      players: ps, byes: total - ps.length, matches: ms
    };
    settle(o);
    return o;
  }

  /* —— 双败淘汰：胜者组 / 败者组，胜者组二次落败降至败者组，败者组两败淘汰，
        胜者组第一对败者组第一争总冠军；败者组决赛败者为季军 —— */
  function genDouble(names, byOrder) {
    const ps = byOrder ? names.slice() : shuffle(names);
    const k = pow2(ps.length), total = 1 << k;
    const pad = ps.concat(Array(total - ps.length).fill(BYE));
    const ms = [];
    const wid = function (r, i) { return 'W' + r + 'M' + i; };
    const lid = function (m, i) { return 'L' + m + 'M' + i; };
    const lastL = 2 * k - 2;
    /* 胜者组：结构同单败，败者按轮次掉入败者组 */
    for (let r = 1; r <= k; r++) {
      const cnt = total >> r;
      for (let i = 0; i < cnt; i++) {
        /* R1 败者两两进败者组第 1 轮；R2 起败者进对应 bridge 轮的 b 位 */
        const nextL = (r === 1) ? lid(1, Math.floor(i / 2)) : lid(2 * r - 2, i);
        ms.push(mk({
          id: wid(r, i), rd: r, grp: 'W',
          a: r === 1 ? pad[i * 2] : null, b: r === 1 ? pad[i * 2 + 1] : null,
          slotA: r === 1 ? null : { src: wid(r - 1, i * 2), kind: 'winner', side: 'a' },
          slotB: r === 1 ? null : { src: wid(r - 1, i * 2 + 1), kind: 'winner', side: 'b' },
          nextW: r < k ? wid(r + 1, Math.floor(i / 2)) : 'GF', nextL: nextL
        }));
      }
    }
    /* 败者组：奇数轮「合并」（上轮胜者两两），偶数轮「接力」（上轮胜者 vs 胜者组败者） */
    for (let m = 1; m <= lastL; m++) {
      if (m % 2 === 1) {
        const t = (m - 1) / 2;
        const cnt = total >> (t + 2);
        for (let i = 0; i < cnt; i++) {
          ms.push(mk({
            id: lid(m, i), rd: m, grp: 'L',
            slotA: { src: m === 1 ? wid(1, i * 2) : lid(m - 1, i * 2), kind: m === 1 ? 'loser' : 'winner', side: 'a' },
            slotB: { src: m === 1 ? wid(1, i * 2 + 1) : lid(m - 1, i * 2 + 1), kind: m === 1 ? 'loser' : 'winner', side: 'b' },
            nextW: lid(m + 1, i)
          }));
        }
      } else {
        const t = m / 2;
        const cnt = total >> (t + 1);
        for (let i = 0; i < cnt; i++) {
          ms.push(mk({
            id: lid(m, i), rd: m, grp: 'L',
            slotA: { src: lid(m - 1, i), kind: 'winner', side: 'a' },
            slotB: { src: wid(t + 1, i), kind: 'loser', side: 'b' },
            nextW: m < lastL ? lid(m + 1, Math.floor(i / 2)) : 'GF'
          }));
        }
      }
    }
    ms.push(mk({ id: 'GF', rd: lastL + 1, grp: 'F',
      slotA: { src: wid(k, 0), kind: 'winner', side: 'a' },
      slotB: { src: lid(lastL, 0), kind: 'winner', side: 'b' } }));
    const o = {
      mode: 'double', modeNm: '双败淘汰制',
      players: ps, byes: total - ps.length, matches: ms
    };
    settle(o);
    return o;
  }

  /* —— 小组循环积分：每队互赛一场，胜 3 平 1 负 0，积分榜定冠亚季军 —— */
  function genRR(names, byOrder) {
    const ps = byOrder ? names.slice() : shuffle(names);
    const arr = ps.slice();
    if (arr.length % 2 === 1) arr.push(BYE);
    const m = arr.length, rounds = m - 1;
    const ms = [];
    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < m / 2; i++) {
        const A = arr[i], B = arr[m - 1 - i];
        if (A !== BYE && B !== BYE) {
          ms.push(mk({ id: 'C' + (r + 1) + 'M' + i, rd: r + 1, grp: 'C', a: A, b: B }));
        }
      }
      const fixed = arr[0];
      const rest = arr.slice(1);
      rest.unshift(rest.pop());
      for (let i = 0; i < rest.length; i++) arr[i + 1] = rest[i];
      arr[0] = fixed;
    }
    return { mode: 'rr', modeNm: '小组循环积分', players: ps, byes: 0, matches: ms };
  }

  function gen(kind, mode, names, byOrder) {
    const o = (mode === 'double' ? genDouble : mode === 'rr' ? genRR : genSingle)(names, byOrder);
    o.created = new Date().toISOString().slice(0, 10);
    o.byOrder = !!byOrder;
    save(kind, o);
    return o;
  }

  /* 录入比分：自动写胜者/败者并推进后续场（不允许平局，平局重录） */
  function advance(o, mid, sa, sb) {
    const m = byId(o, mid);
    if (!m || m.done || m.a == null || m.b == null || m.a === BYE || m.b === BYE) return o;
    sa = +sa; sb = +sb;
    if (isNaN(sa) || isNaN(sb) || sa === sb) return o;
    m.sa = sa; m.sb = sb;
    m.winner = sa > sb ? m.a : m.b;
    m.loser = sa > sb ? m.b : m.a;
    m.done = true;
    fillNext(o, m, m.nextW, m.winner, 'winner');
    fillNext(o, m, m.nextL, m.loser, 'loser');
    settle(o);
    return o;
  }

  function progress(o) {
    const done = o.matches.filter(function (m) { return m.done; }).length;
    return { total: o.matches.length, done: done };
  }
  function standings(o) {
    const tbl = {};
    o.players.forEach(function (n) { tbl[n] = { n: n, w: 0, d: 0, l: 0, pts: 0, played: 0 }; });
    o.matches.forEach(function (m) {
      if (!m.done || m.winner === BYE) return;
      const A = tbl[m.a], B = tbl[m.b];
      if (!A || !B) return;
      A.played++; B.played++;
      if (m.sa === m.sb) { A.d++; B.d++; A.pts++; B.pts++; }
      else { const W = m.sa > m.sb ? A : B, L = m.sa > m.sb ? B : A; W.w++; W.pts += 3; L.l++; }
    });
    return Object.keys(tbl).map(function (k) { return tbl[k]; })
      .sort(function (x, y) { return y.pts - x.pts || y.w - x.w || (x.n < y.n ? -1 : 1); });
  }
  function champOf(o) {
    if (o.mode === 'rr') {
      const p = progress(o);
      if (p.done < p.total) return null;
      const st = standings(o);
      return { champion: st[0] && st[0].n, runnerUp: st[1] && st[1].n, third: st[2] && st[2].n };
    }
    const F = byId(o, o.mode === 'single' ? 'F' : 'GF');
    if (!F || !F.done) return null;
    if (o.mode === 'single') {
      const P3 = byId(o, 'P3');
      return { champion: F.winner, runnerUp: F.loser, third: (P3 && P3.done) ? P3.winner : null };
    }
    const lbLast = o.matches.filter(function (m) { return m.grp === 'L'; })
      .sort(function (x, y) { return y.rd - x.rd; })[0];
    return { champion: F.winner, runnerUp: F.loser, third: (lbLast && lbLast.done) ? lbLast.loser : null };
  }

  return { BYE: BYE, load: load, save: save, clear: clear, gen: gen,
    advance: advance, progress: progress, standings: standings, champOf: champOf };
})();
