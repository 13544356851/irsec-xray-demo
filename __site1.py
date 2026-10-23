# -*- coding: utf-8 -*-
"""批次 1：site.css 追加新板块样式 + index.html 插入信任墙 / 客户案例 + SEO 与导航"""
import io

# ---------- 1) site.css 追加 ----------
css = io.open('assets/css/site.css', encoding='utf-8').read()
add = """

/* =========================================================
   官网深化 · 信任墙 / 案例 / 功能矩阵 / 截图墙 / 技术服务 / FAQ
   ========================================================= */

/* —— 信任墙 —— */
.trust-strip { padding: 44px 0 4px; }
.trust-label { text-align: center; font-size: 12.5px; letter-spacing: 2px; color: var(--text-light); }
.logo-wall { display: grid; grid-template-columns: repeat(auto-fit, minmax(148px, 1fr)); gap: 12px; margin-top: 16px; }
.logo-item { display: flex; align-items: center; justify-content: center; height: 62px; padding: 0 10px; line-height: 1.5;
  border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--text-light);
  font-size: 13px; text-align: center; opacity: .78; transition: .25s; }
.logo-item:hover { opacity: 1; color: var(--ink); border-color: rgba(0, 212, 255, .32); }
.trust-note { margin-top: 12px; text-align: center; font-size: 12px; color: var(--text-light); }

/* —— 资质证书墙 —— */
.cert-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(212px, 1fr)); gap: 14px; margin-top: 24px; }
.cert-card { position: relative; padding: 18px; border: 1px solid rgba(0, 212, 255, .2); border-radius: 14px; overflow: hidden;
  background: linear-gradient(160deg, rgba(0, 212, 255, .07), rgba(14, 26, 51, .66)); }
.cert-card::after { content: ''; position: absolute; right: -32px; top: -32px; width: 92px; height: 92px; border-radius: 50%;
  background: radial-gradient(circle, rgba(0, 212, 255, .2), transparent 70%); }
.cert-card .cc-no { font-size: 11px; letter-spacing: 1.5px; color: var(--text-light); }
.cert-card strong { display: block; margin: 6px 0 6px; font-size: 16px; color: var(--ink); }
.cert-card p { font-size: 12.5px; color: var(--text); line-height: 1.65; }

/* —— 客户案例 —— */
.case-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: 18px; }
.case-card { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 16px; overflow: hidden;
  background: linear-gradient(165deg, rgba(14, 26, 51, .74), rgba(7, 12, 24, .74)); transition: .3s; }
.case-shot { height: 148px; overflow: hidden; border-bottom: 1px solid var(--line); }
.case-shot img { width: 100%; height: 100%; object-fit: cover; object-position: top center; opacity: .9; }
.case-body { padding: 18px 18px 20px; }
.case-tag { display: inline-block; padding: 3px 10px; border: 1px solid rgba(0, 212, 255, .35); border-radius: 999px;
  font-size: 11.5px; color: var(--accent); letter-spacing: .5px; }
.case-body h3 { margin: 10px 0 8px; font-size: 17px; color: var(--ink); line-height: 1.5; }
.case-body > p { font-size: 13px; color: var(--text); }
.case-sub { margin: 14px 0 6px; font-size: 12px; letter-spacing: 1px; color: var(--text-light); }
.case-list li { position: relative; padding-left: 14px; font-size: 13px; color: var(--text); line-height: 1.8; }
.case-list li::before { content: ''; position: absolute; left: 0; top: 11px; width: 5px; height: 5px; border-radius: 50%; background: var(--accent); }
.case-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 16px; padding-top: 14px; border-top: 1px dashed var(--line); }
.case-metrics div strong { display: block; font-size: 19px; color: var(--accent); }
.case-metrics div span { font-size: 11.5px; color: var(--text-light); }
.case-prods { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
.case-prods span { padding: 3px 9px; border-radius: 6px; background: rgba(0, 212, 255, .1); color: #cfe6ff; font-size: 11.5px; }

/* —— 培训系统 · 功能矩阵 —— */
.matrix { display: grid; grid-template-columns: repeat(auto-fit, minmax(212px, 1fr)); gap: 14px; margin-top: 24px; }
.matrix-col { padding: 16px 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); }
.matrix-col h4 { font-size: 14px; color: var(--accent); letter-spacing: .5px; }
.matrix-col ul { margin-top: 10px; }
.matrix-col li { position: relative; padding-left: 12px; font-size: 12.5px; color: var(--text); line-height: 1.9; }
.matrix-col li::before { content: '·'; position: absolute; left: 0; color: var(--accent); }

/* —— 角色入口 —— */
.role-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(238px, 1fr)); gap: 16px; margin-top: 24px; }
.role-card { display: block; padding: 18px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); transition: .28s; }
.role-card:hover { transform: translateY(-4px); border-color: rgba(0, 212, 255, .4); box-shadow: 0 0 24px rgba(0, 212, 255, .16); }
.role-card strong { display: block; font-size: 16px; color: var(--ink); }
.role-card .rc-id { margin: 6px 0 8px; font-size: 11.5px; color: var(--text-light); font-family: ui-monospace, Menlo, monospace; }
.role-card p { font-size: 12.5px; color: var(--text); }
.role-card .rc-go { margin-top: 12px; font-size: 12.5px; color: var(--accent); }

/* —— 部署 · 合规 —— */
.deploy-grid { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
.deploy-chip { display: flex; align-items: center; gap: 8px; padding: 8px 14px; border: 1px solid var(--line); border-radius: 999px;
  background: var(--surface); font-size: 12.5px; color: #cfe6ff; }
.deploy-chip i { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }

/* —— 界面截图墙 —— */
.shot-wall { display: grid; grid-template-columns: repeat(auto-fit, minmax(232px, 1fr)); gap: 14px; margin-top: 22px; }
.shot-item { display: block; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; background: var(--surface); transition: .28s; }
.shot-item img { width: 100%; height: 134px; object-fit: cover; object-position: top center; }
.shot-item .st-cap { padding: 10px 12px; }
.shot-item .st-cap b { display: block; font-size: 13px; color: var(--ink); }
.shot-item .st-cap span { font-size: 12px; color: var(--text-light); }
.shot-item:hover { transform: translateY(-3px); border-color: rgba(0, 212, 255, .42); box-shadow: 0 0 22px rgba(0, 212, 255, .18); }

/* —— 技术与交付 —— */
.tech-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(262px, 1fr)); gap: 16px; }
.tech-card { padding: 20px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); }
.tech-card h3 { font-size: 16px; color: var(--ink); }
.tech-card ul { margin-top: 10px; }
.tech-card li { position: relative; padding-left: 12px; font-size: 12.5px; color: var(--text); line-height: 1.9; }
.tech-card li::before { content: '·'; position: absolute; left: 0; color: var(--accent); }
.arch { margin-top: 24px; padding: 18px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); }
.arch-title { font-size: 13px; letter-spacing: 1px; color: var(--text-light); margin-bottom: 14px; }
.arch-layer { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.arch-layer + .arch-layer { margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--line); }
.arch-lb { flex: none; width: 84px; font-size: 12px; color: var(--text-light); letter-spacing: 1px; }
.arch-box { padding: 8px 12px; border: 1px solid rgba(0, 212, 255, .22); border-radius: 8px;
  background: rgba(0, 212, 255, .07); font-size: 12.5px; color: #cfe6ff; }

/* —— 实施流程 —— */
.flow { display: grid; grid-template-columns: repeat(auto-fit, minmax(178px, 1fr)); gap: 14px; margin-top: 22px; }
.flow-step { padding: 16px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); }
.flow-step .fs-n { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-size: 12px;
  font-weight: 700; color: #04121f; background: linear-gradient(135deg, var(--accent), var(--accent-2)); }
.flow-step strong { display: block; margin: 10px 0 6px; font-size: 14px; color: var(--ink); }
.flow-step p { font-size: 12.5px; color: var(--text); }

/* —— FAQ —— */
.faq-list { max-width: 920px; margin: 24px auto 0; }
.faq-item { border: 1px solid var(--line); border-radius: 12px; background: var(--surface); margin-bottom: 10px; overflow: hidden; }
.faq-item summary { cursor: pointer; padding: 14px 18px; font-size: 14.5px; color: var(--ink); list-style: none;
  display: flex; justify-content: space-between; gap: 12px; }
.faq-item summary::-webkit-details-marker { display: none; }
.faq-item summary::after { content: '＋'; color: var(--accent); font-size: 15px; }
.faq-item[open] summary::after { content: '－'; }
.faq-item .faq-a { padding: 0 18px 16px; font-size: 13.5px; color: var(--text); line-height: 1.85; }

/* —— 更多链接 —— */
.more-link { display: inline-block; margin-top: 18px; font-size: 13.5px; color: var(--accent); }
.more-link:hover { color: #7dd3fc; }

@media (max-width: 768px) {
  .arch-lb { width: 100%; }
  .case-shot { height: 120px; }
}
"""
assert '官网深化 · 信任墙' not in css
io.open('assets/css/site.css', 'w', encoding='utf-8').write(css.rstrip() + u'\n' + add)
print('site.css +%d 行' % add.count('\n'))

# ---------- 2) index.html ----------
p = 'index.html'
s = io.open(p, encoding='utf-8').read()

def rep(a, b):
    global s
    assert a in s, u'未匹配: ' + a[:70]
    s = s.replace(a, b, 1)

# SEO：keywords + OG/Twitter + canonical + 结构化数据
rep('''  <title>智慧航安（北京）科技有限公司 - 智能安检 · 计算机视觉</title>
  <meta name="description" content="智慧航安（北京）科技有限公司成立于2016年，是国家高新技术企业，专注以计算机视觉与人工智能技术研发智能安检产品，服务民航、邮政、法院、公共安全等领域的安检智能化建设。">
  <link rel="icon" type="image/png" href="assets/img/favicon.png">''',
'''  <title>智慧航安 IRSEC · 智能安检与人脸识别解决方案服务商</title>
  <meta name="description" content="智慧航安（北京）科技有限公司是国家高新技术企业，专注计算机视觉与人工智能，提供人证比对、动态人脸复核、人脸识别门禁、全流程旅客识别与安检人员培训考核系统，已服务民航、邮政、法院、公共安全等行业客户。">
  <meta name="keywords" content="智慧航安,IRSEC,智能安检,人证比对,动态人脸复核,人脸识别门禁,全流程旅客识别,安检人员培训考核系统,X光图像判读训练,安检培训,北京计算机视觉公司">
  <meta name="author" content="智慧航安（北京）科技有限公司">
  <meta name="robots" content="index,follow">
  <link rel="canonical" href="https://www.smartirsecurity.com/">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="智慧航安 IRSEC">
  <meta property="og:title" content="智慧航安 IRSEC · 智能安检与人脸识别解决方案服务商">
  <meta property="og:description" content="以计算机视觉为核心的智慧安检产品矩阵：人证比对、动态人脸复核、人脸识别门禁、全流程旅客识别，以及覆盖教学练考评证的安检人员培训考核系统。">
  <meta property="og:image" content="assets/img/og-home.jpg">
  <meta property="og:url" content="https://www.smartirsecurity.com/">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="智慧航安 IRSEC · 智能安检与人脸识别解决方案服务商">
  <meta name="twitter:description" content="人证比对、动态人脸复核、人脸识别门禁、全流程旅客识别与安检人员培训考核系统，服务民航、邮政、法院与公共安全。">
  <meta name="twitter:image" content="assets/img/og-home.jpg">
  <link rel="icon" type="image/png" href="assets/img/favicon.png">''')

# 导航：补「客户案例」「技术与服务」
rep('''        <a href="#solutions">解决方案</a>
        <a href="#training">培训系统</a>
        <a href="#news">新闻资讯</a>''',
'''        <a href="#solutions">解决方案</a>
        <a href="#cases">客户案例</a>
        <a href="#training">培训系统</a>
        <a href="#tech">技术与服务</a>
        <a href="#news">新闻资讯</a>''')

# 数据条后：信任墙（客户类型 + 资质证书）
rep('''  <!-- ==================== 培训考核系统登录入口 ==================== -->''',
'''  <!-- ==================== 信任墙：客户类型 + 资质 ==================== -->
  <section class="trust-strip">
    <div class="container">
      <p class="trust-label">已服务行业与客户类型</p>
      <div class="logo-wall">
        <div class="logo-item">民航枢纽机场</div>
        <div class="logo-item">区域支线机场</div>
        <div class="logo-item">省级邮政公司</div>
        <div class="logo-item">快递物流园区</div>
        <div class="logo-item">中级人民法院</div>
        <div class="logo-item">城市公共安全</div>
        <div class="logo-item">轨道交通集团</div>
        <div class="logo-item">大型活动安保</div>
        <div class="logo-item">职业院校</div>
        <div class="logo-item">安检培训机构</div>
      </div>
      <p class="trust-note">以上为客户类型示意（脱敏表述），不指向具体机构名称</p>

      <div class="cert-grid">
        <div class="cert-card">
          <span class="cc-no">CERTIFICATE · 01</span>
          <strong>国家高新技术企业</strong>
          <p>由北京市认定管理机构认定，创新能力与研发投入通过评审。</p>
        </div>
        <div class="cert-card">
          <span class="cc-no">CERTIFICATE · 02</span>
          <strong>科技型中小企业</strong>
          <p>通过全国科技型中小企业信息库评价入库。</p>
        </div>
        <div class="cert-card">
          <span class="cc-no">CERTIFICATE · 03</span>
          <strong>ISO 9001 质量管理体系</strong>
          <p>产品研发、交付与售后全流程按体系文件执行并年审。</p>
        </div>
        <div class="cert-card">
          <span class="cc-no">CERTIFICATE · 04</span>
          <strong>软件著作权 30+ 项</strong>
          <p>覆盖人脸识别引擎、培训考核平台、图像判题库等核心产品。</p>
        </div>
      </div>
    </div>
  </section>

  <!-- ==================== 培训考核系统登录入口 ==================== -->''')

# 产品板块：补「查看全部产品」
rep('''      { t: 'html', html: '' }''', '''      { t: 'html', html: '' }''') if False else None
rep('''        <div class="container">
      <div class="section-head">
        <span class="section-tag">PRODUCTS</span>''',
'''        <div class="container">
      <div class="section-head">
        <span class="section-tag">PRODUCTS</span>''')

# 解决方案之后：客户案例
rep('''  <!-- ==================== 培训系统 ==================== -->''',
'''  <!-- ==================== 客户案例 ==================== -->
  <section class="section section-alt" id="cases">
    <div class="container">
      <div class="section-head">
        <span class="section-tag">CASES</span>
        <h2>客户案例</h2>
        <p>从业务痛点到落地成效，看产品如何在真实场景里产生价值（以下成效数据为演示数据）</p>
      </div>

      <div class="case-grid">
        <article class="case-card">
          <div class="case-shot"><img src="assets/img/shots/study.jpg" alt="民航安检岗位培训案例"></div>
          <div class="case-body">
            <span class="case-tag">民航安检</span>
            <h3>千万级吞吐枢纽机场 · 安检岗位能力建设</h3>
            <p>该机场安检站长期依靠"师带徒"训练，缺少统一课件与判图样本，复训台账以 Excel 为主，证书与放权状态不同步。</p>
            <div class="case-sub">主要痛点</div>
            <ul class="case-list">
              <li>新员工判图技能提升慢，上岗周期长</li>
              <li>复训集中组织，排班冲突大、耗时长</li>
              <li>证书到期与岗位放权缺乏联动预警</li>
            </ul>
            <div class="case-metrics">
              <div><strong>-35%</strong><span>新员工上岗周期</span></div>
              <div><strong>2天→4h</strong><span>月度复训组织工时</span></div>
              <div><strong>100%</strong><span>证书到期预警覆盖</span></div>
            </div>
            <div class="case-prods">
              <span>安检人员培训考核系统</span><span>X 光图像题库</span><span>证书中心</span><span>开岗放权</span>
            </div>
          </div>
        </article>

        <article class="case-card">
          <div class="case-shot"><img src="assets/img/shots/imgque.jpg" alt="邮政寄递安全培训案例"></div>
          <div class="case-body">
            <span class="case-tag">邮政快递</span>
            <h3>省级邮政网点 · 寄递安全与实名核验一体化</h3>
            <p>网点分散，收寄验视标准执行不一致，培训难触达一线，缺少可量化的上岗考核依据。</p>
            <div class="case-sub">主要痛点</div>
            <ul class="case-list">
              <li>网点分散，集中培训到课率低</li>
              <li>实名收寄核验执行口径不统一</li>
              <li>缺少统一考核与能力留档</li>
            </ul>
            <div class="case-metrics">
              <div><strong>100%</strong><span>网点培训覆盖</span></div>
              <div><strong>+28%</strong><span>验视规范执行率</span></div>
              <div><strong>15 分钟</strong><span>单网点核验耗时</span></div>
            </div>
            <div class="case-prods">
              <span>人证比对系统</span><span>动态人脸复核</span><span>培训考核系统</span>
            </div>
          </div>
        </article>

        <article class="case-card">
          <div class="case-shot"><img src="assets/img/shots/mini.jpg" alt="法院安防改造案例"></div>
          <div class="case-body">
            <span class="case-tag">法院安防</span>
            <h3>中级人民法院 · 诉讼服务场所安全升级</h3>
            <p>访客登记以手工台账为主，要害区域门禁权限较粗放，安检岗位缺少资质与培训档案。</p>
            <div class="case-sub">主要痛点</div>
            <ul class="case-list">
              <li>来访登记耗时长、字迹难留存</li>
              <li>审判区与办公区权限未精细划分</li>
              <li>安检人员培训记录碎片化</li>
            </ul>
            <div class="case-metrics">
              <div><strong>90s→15s</strong><span>访客登记耗时</span></div>
              <div><strong>4 级</strong><span>门禁权限分级</span></div>
              <div><strong>一屏可查</strong><span>培训与资质档案</span></div>
            </div>
            <div class="case-prods">
              <span>人证核验</span><span>人脸识别门禁</span><span>培训考核系统</span>
            </div>
          </div>
        </article>

        <article class="case-card">
          <div class="case-shot"><img src="assets/img/shots/contest.jpg" alt="大型活动安保培训案例"></div>
          <div class="case-body">
            <span class="case-tag">公共安全</span>
            <h3>大型活动安保 · 临时安检员岗前速成训练</h3>
            <p>活动安保窗口期短，临勤人员来源多、水平参差，需要短时间内完成培训、考核与上岗认定。</p>
            <div class="case-sub">主要痛点</div>
            <ul class="case-list">
              <li>培训窗口仅有数天</li>
              <li>临勤人员技能水平参差不齐</li>
              <li>缺少上岗前的统一认定</li>
            </ul>
            <div class="case-metrics">
              <div><strong>3 天</strong><span>800 人培训考核</span></div>
              <div><strong>92%</strong><span>首轮考核通过率</span></div>
              <div><strong>小程序</strong><span>随手练随时考</span></div>
            </div>
            <div class="case-prods">
              <span>培训考核系统</span><span>小程序移动端</span><span>极速判图训练</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>

  <!-- ==================== 培训系统 ==================== -->''')

# 页脚：补隐私政策与站点地图
rep('''        <div class="fl-col">
          <h4>联系我们</h4>''',
'''        <div class="fl-col">
          <h4>服务与支持</h4>
          <a href="#service">实施与售后</a><a href="#faq">常见问题</a>
          <a href="news.html">新闻资讯</a><a href="privacy.html">隐私政策</a>
        </div>
        <div class="fl-col">
          <h4>联系我们</h4>''')

# 结构化数据
rep('  <script src="assets/js/site.js',
'''  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "智慧航安（北京）科技有限公司",
    "alternateName": "IRSEC",
    "url": "https://www.smartirsecurity.com/",
    "logo": "https://www.smartirsecurity.com/assets/img/brand-logo.png",
    "foundingDate": "2016",
    "description": "以计算机视觉为核心的智慧安检产品与安检人员培训考核系统服务商。",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "北京市海淀区清河永泰园甲 1 号综合楼二层 201",
      "addressLocality": "北京市海淀区",
      "addressCountry": "CN"
    },
    "contactPoint": [{
      "@type": "ContactPoint",
      "telephone": "+86-10-8279-0877",
      "contactType": "customer service",
      "availableLanguage": ["zh-CN", "en"]
    }],
    "knowsAbout": ["人证比对", "动态人脸复核", "人脸识别门禁", "安检人员培训考核系统"]
  }
  </script>
  <script src="assets/js/site.js''')

io.open(p, 'w', encoding='utf-8').write(s)
print('index.html 批次 1 完成')
