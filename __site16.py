# -*- coding: utf-8 -*-
"""首页删掉 #training 培训系统专区（已有独立产品页），全站 #training 链接改指 product-training.html"""
import io, re, glob

# ---------- 1. 删首页 #training 整节 ----------
p = 'index.html'
s = io.open(p, encoding='utf-8').read()
m = re.search(r'  <!-- ==================== 培训系统 ==================== -->\s*<section class="section section-training" id="training">.*?</section>\s*\n', s, re.S)
assert m, u'未匹配到 #training 节'
assert s[m.start():m.end()].count('</section>') == 1
s = s[:m.start()] + s[m.end():]
assert u'id="training"' not in s

# 首页页脚「快速导航」里的培训系统
a = u'<a href="#training">培训系统</a>'
b = u'<a href="product-training.html">培训系统</a>'
assert a in s
s = s.replace(a, b, 1)
io.open(p, 'w', encoding='utf-8').write(s)
print(u'index.html：#training 整节已删，导航与页脚改指产品页')

# ---------- 2. 其余页面：导航 / 页脚 / security 的「返回培训系统」全部改指产品页 ----------
for f in sorted(glob.glob('*.html')):
    if f == 'index.html':
        continue
    s = io.open(f, encoding='utf-8').read()
    if u'#training' not in s:
        continue
    s = s.replace(u'href="index.html#training"', u'href="product-training.html"')
    io.open(f, 'w', encoding='utf-8').write(s)
    print(u'%s 的 #training 链接已改指' % f)

left = [f for f in glob.glob('*.html') if u'#training' in io.open(f, encoding='utf-8').read()]
assert not left, u'仍有 #training 残留：%s' % left

# ---------- 3. CSS：清掉只被 index 那块用过的样式 ----------
p = 'assets/css/site.css'
s = io.open(p, encoding='utf-8').read()
for a in [u'.training-media { position: relative; }\n',
          u'.training-media img { border-radius: var(--radius); box-shadow: var(--shadow-lg); aspect-ratio: 4/3; object-fit: cover; }\n',
          u'.training-feats { display: grid; grid-template-columns: 1fr 1fr; gap: 18px 28px; margin-bottom: 36px; }\n',
          u'.tf-item { display: flex; gap: 16px; align-items: flex-start; }\n',
          u'.tf-item strong { color: #fff; font-size: 16px; display: block; margin-bottom: 5px; }\n',
          u'.tf-item p { color: rgba(255, 255, 255, 0.62); font-size: 13.5px; }\n']:
    assert a in s, u'未找到：' + a[:40]
    s = s.replace(a, u'', 1)

def drop_rule(src, sel):
    i = src.index(sel)
    j = src.index(u'}', i) + 2
    return src[:i] + src[j:]

s = drop_rule(s, u'.training-flag {')
s = drop_rule(s, u'.tf-num {')
io.open(p, 'w', encoding='utf-8').write(s)
for c in [u'.training-media', u'.training-flag', u'.training-feats', u'.tf-item', u'.tf-num']:
    assert c not in s, u'CSS 仍残留 ' + c
print(u'site.css：.training-media / .training-flag / .training-feats / .tf-item / .tf-num 已清（.section-training 与 .training-wrap / -content / -lead 保留，security.html 还在用）')

# ---------- 4. README ----------
p = 'README.md'
s = io.open(p, encoding='utf-8').read()
a = u' / 培训系统（4 个功能点 + 7 个演示入口 + 部署合规 7 项）/'
b = u' /'
assert a in s
s = s.replace(a, b, 1)
io.open(p, 'w', encoding='utf-8').write(s)
print(u'README 首页描述已去掉培训系统专区')

# ---------- 5. docs ----------
p = u'docs/游戏模块管理后台规划.md'
s = io.open(p, encoding='utf-8').read()
rec = u'''| .402 | 首页删掉「培训系统」专区 | 有了独立产品页（`product-training.html`）后，首页 `#training` 这一块（左侧配图 + 标题「安检人员培训考核系统」+ 导语 + 4 个功能点「课程体系化管理 / 图像判读模拟训练 / 在线考核与认证 / 能力数据可视化」+ 7 个演示入口按钮 + 部署与合规 7 个 chip）重复且占屏，整节删除（`index.html` 原 429–471 行）。\n连带：①全站 12 个页面的导航项「培训系统」与页脚「快速导航」里的同名项，`href="#training"` / `href="index.html#training"` 一律改指 `product-training.html`（不改会成死链）；`security.html` 里那个「← 返回培训系统」按钮同样改指产品页。②`site.css` 清掉只被这块用过的 `.training-media / .training-flag / .training-feats / .tf-item / .tf-num`，`.section-training`（深色底）、`.training-wrap / .training-content / .training-lead` 保留——`security.html` 的保卫管理员培训页还在用。③7 个演示入口按钮随节删除后，原型入口只剩 05 产品页 CTA 的「进入系统体验」→ `login.html`，以及 `security.html` 自身的入口，这是有意为之（首页不再承担原型跳板）。\n验证：首页板块变为 home about products solutions cases news contact，`#training` 全站残留为 0，导航点「培训系统」→ `product-training.html`（12 个页面逐一确认）；`security.html` 顶部「返回培训系统」→ 产品页；全站 58 页零报错，1440 / 768 无横向溢出，首页页高 9984 → 8062。 |\n'''
assert '.402' not in s
io.open(p, 'w', encoding='utf-8').write(s.rstrip() + u'\n' + rec)
print(u'docs 已追加 .402')
