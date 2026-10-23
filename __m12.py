# -*- coding: utf-8 -*-
import io

p = 'stats.html'
s = io.open(p, encoding='utf-8').read()

def rep(a, b):
    global s
    assert a in s, '未匹配: ' + a[:70]
    s = s.replace(a, b, 1)

# ---------- 1 card() 由「独立卡片」改为「页签面板」----------
rep("""function card(title, sub, body) {
  return `<div class="card mt16"><div class="card-head"><h3>${title}</h3></div>`
    + `<div class="card-pad">${sub ? `<div class="st-sub">${sub}</div>` : ''}${body}</div></div>`;
}""",
"""/* 每个统计块不再自带卡片与卡头，标题交给页签条，这里只出内容 */
function card(title, sub, body) {
  return `<section class="tb-panel" data-title="${esc(title)}">`
    + `<div class="card-pad">${sub ? `<div class="st-sub">${sub}</div>` : ''}${body}</div></section>`;
}""")

# ---------- 2 结构：统计卡 + 人员明细 + 报表 合成一张带页签的卡 ----------
rep("""      <div id="allBox">
        <div id="boxes"></div>

        <!-- 人员台账并入：明细与上面的统计同一口径、同一范围，不再单开一个模块 -->
        <div class="card mt16">
          <div class="card-head">
            <h3>人员明细</h3>
            <div class="row" style="gap:8px">
              <input class="inp" style="width:190px" id="memSearch" placeholder="搜索姓名 / 部门">
              <button class="btn btn-sm btn-primary" id="btnBatch" data-act="confirm" data-title="批量开通" data-text="已生成批量开通二维码" data-done="批量开通完成">批量开通</button>
            </div>
          </div>
          <div class="st-scroll">
            <table class="tb" style="min-width:920px">
              <thead><tr>
                <th>姓名</th><th>部门 / 班组</th><th>职鉴等级</th><th>年内学时</th>
                <th>学习进度</th><th>证书</th><th>放权</th><th style="text-align:right">操作</th>
              </tr></thead>
              <tbody id="memBody"></tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card mt16">
        <div class="card-head"><h3>自动生成的报表 / 报告</h3>
          <div class="row" style="gap:8px">
            <button class="btn btn-sm btn-outline" id="btnGenReport">生成月度报告</button>
          </div>
        </div>
        <table class="tb"><thead><tr><th>名称</th><th>生成方式</th><th>格式</th><th>日期</th><th>状态</th><th>操作</th></tr></thead><tbody id="reportsTbody"></tbody></table>
      </div>""",
"""      <!-- 统计、人员明细、报表都在这一张卡里，用页签切换：
           原来纵向堆叠最多 9 张卡（科队视角 7 张统计 + 明细 + 报表），要滚很久 -->
      <div id="allBox">
        <div class="card mt16">
          <div class="tabs" id="tabBar" style="flex-wrap:wrap"></div>
          <div id="tabBody">
            <div id="boxes"></div>

            <!-- 人员台账并入：明细与上面的统计同一口径、同一范围，不再单开一个模块 -->
            <section class="tb-panel" data-title="人员明细">
              <div class="card-pad" style="padding-bottom:8px">
                <div class="row" style="justify-content:flex-end;gap:8px">
                  <input class="inp" style="width:190px" id="memSearch" placeholder="搜索姓名 / 部门">
                  <button class="btn btn-sm btn-primary" id="btnBatch" data-act="confirm" data-title="批量开通" data-text="已生成批量开通二维码" data-done="批量开通完成">批量开通</button>
                </div>
              </div>
              <div class="st-scroll">
                <table class="tb" style="min-width:920px">
                  <thead><tr>
                    <th>姓名</th><th>部门 / 班组</th><th>职鉴等级</th><th>年内学时</th>
                    <th>学习进度</th><th>证书</th><th>放权</th><th style="text-align:right">操作</th>
                  </tr></thead>
                  <tbody id="memBody"></tbody>
                </table>
              </div>
            </section>

            <section class="tb-panel" data-title="自动生成的报表 / 报告">
              <div class="card-pad" style="padding-bottom:8px">
                <div class="row" style="justify-content:flex-end;gap:8px">
                  <button class="btn btn-sm btn-outline" id="btnGenReport">生成月度报告</button>
                </div>
              </div>
              <table class="tb"><thead><tr><th>名称</th><th>生成方式</th><th>格式</th><th>日期</th><th>状态</th><th>操作</th></tr></thead><tbody id="reportsTbody"></tbody></table>
            </section>
          </div>
        </div>
      </div>""")

# ---------- 3 页签逻辑 ----------
rep("""function renderBoxes() {
  const st = LMS.statOf(S.lv, S.org, S.year);
  /* 范围已经在下拉里看得到，提示只留年份和人数（人数与下面明细的条数一致） */
  document.getElementById('scopeTip').textContent =
    `${S.year} 年 · 在册 ${st.staff.length} 人`;
  document.getElementById('boxes').innerHTML = (VIEWS[S.lv] || []).map(f => f(st)).join('');
  renderMembers(st);
}""",
"""/* ============ 页签 ============ */
/* 统计块的数量随视角变（全单位 4 个、科队 7 个、班组 2 个），
   所以页签每次渲染重建；原来看的那个页签还在就继续停在上面，不在了回到第一个 */
let curTab = '';
function buildTabs() {
  const panels = Array.prototype.slice.call(document.querySelectorAll('#tabBody [data-title]'));
  const names = [];
  panels.forEach(p => { if (names.indexOf(p.dataset.title) < 0) names.push(p.dataset.title); });
  if (names.indexOf(curTab) < 0) curTab = names[0] || '';
  document.getElementById('tabBar').innerHTML = names
    .map(n => `<button data-t="${esc(n)}"${n === curTab ? ' class="active"' : ''}>${esc(n)}</button>`).join('');
  document.querySelectorAll('#tabBar button').forEach(b => {
    b.addEventListener('click', () => { curTab = b.dataset.t; showTab(); });
  });
  showTab();
}
function showTab() {
  document.querySelectorAll('#tabBody [data-title]').forEach(p => {
    p.classList.toggle('hide', p.dataset.title !== curTab);
  });
  document.querySelectorAll('#tabBar button').forEach(b => {
    b.classList.toggle('active', b.dataset.t === curTab);
  });
}

function renderBoxes() {
  const st = LMS.statOf(S.lv, S.org, S.year);
  /* 范围已经在下拉里看得到，提示只留年份和人数（人数与下面明细的条数一致） */
  document.getElementById('scopeTip').textContent =
    `${S.year} 年 · 在册 ${st.staff.length} 人`;
  document.getElementById('boxes').innerHTML = (VIEWS[S.lv] || []).map(f => f(st)).join('');
  renderMembers(st);
  buildTabs();
}""")

# ---------- 4 导出：统计块现在是 tb-panel，标题在 data-title 上 ----------
rep("""  document.querySelectorAll('#boxes .card').forEach(c => {
    const t = (c.querySelector('h3') || {}).textContent || '';""",
"""  document.querySelectorAll('#boxes .tb-panel').forEach(c => {
    const t = c.dataset.title || '';""")

io.open(p, 'w', encoding='utf-8').write(s)
print('ok')