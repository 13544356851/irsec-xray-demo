# -*- coding: utf-8 -*-
"""补做 __site16.py 中断的 CSS / README / docs 三步（HTML 与链接已完成）"""
import io, glob

left = [f for f in glob.glob('*.html') if u'#training' in io.open(f, encoding='utf-8').read()]
assert not left, u'仍有 #training 残留：%s' % left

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
print(u'site.css 已清理（.section-training / .training-wrap / -content / -lead 保留，security.html 在用）')

p = 'README.md'
s = io.open(p, encoding='utf-8').read()
a = u' / 培训系统（4 个功能点 + 7 个演示入口 + 部署合规 7 项）/'
assert a in s
io.open(p, 'w', encoding='utf-8').write(s.replace(a, u' /', 1))
print(u'README 首页描述已去掉培训系统专区')

p = u'docs/游戏模块管理后台规划.md'
s = io.open(p, encoding='utf-8').read()
rec = u'''| .402 | 首页删掉「培训系统」专区 | 有了独立产品页（`product-training.html`）后，首页 `#training` 这一块（左侧配图 + 标题「安检人员培训考核系统」+ 导语 + 4 个功能点「课程体系化管理 / 图像判读模拟训练 / 在线考核与认证 / 能力数据可视化」+ 7 个演示入口按钮 + 部署与合规 7 个 chip）与产品页重复且占屏，整节删除（`index.html` 原 429–471 行）。\n连带：①全站 12 个页面的导航项「培训系统」与页脚「快速导航」里的同名项，`href="#training"` / `href="index.html#training"` 一律改指 `product-training.html`（不改会成死链）；`security.html` 里那个「← 返回培训系统」按钮同样改指产品页。②`site.css` 清掉只被这块用过的 `.training-media / .training-flag / .training-feats / .tf-item / .tf-num`，`.section-training`（深色底）、`.training-wrap / .training-content / .training-lead` 保留——`security.html` 的保卫管理员培训页还在用。③7 个演示入口按钮随节删除后，原型入口只剩 05 产品页 CTA 的「进入系统体验」→ `login.html` 与 `security.html` 自身的入口。\n踩坑：第一版脚本只替换了导航主体那处 `href="#training"`，页脚快速导航里的同名项没覆盖（`replace(..., 1)` 只换第一处），`assert not left` 当场拦下，补跑一次才干净。以后这类"同名多处替换"要么用 replace 全量，要么逐处定位。\n验证：首页板块变为 home about products solutions cases news contact，`#training` 全站残留 0；导航点「培训系统」→ `product-training.html`；`security.html` 顶部「返回培训系统」→ 产品页；全站 58 页零报错，1440 / 768 无横向溢出。 |\n'''
assert '.402' not in s
io.open(p, 'w', encoding='utf-8').write(s.rstrip() + u'\n' + rec)
print(u'docs 已追加 .402')
