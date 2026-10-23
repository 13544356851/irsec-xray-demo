/* 智慧航安（北京）科技有限公司 官网交互脚本 */

(function () {
  'use strict';

  /* ---------- 顶部导航滚动样式 ---------- */
  const header = document.getElementById('siteHeader');
  const onScrollHeader = () => {
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- 移动端菜单 ---------- */
  const navToggle = document.getElementById('navToggle');
  const mainNav = document.getElementById('mainNav');

  navToggle.addEventListener('click', () => {
    mainNav.classList.toggle('open');
    navToggle.classList.toggle('open');
  });

  // 点击导航项后关闭移动端菜单
  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      navToggle.classList.remove('open');
    });
  });

  /* ---------- 导航高亮当前区块（只在带锚点区块的首页生效，独立页面用 HTML 里写死的 active） ---------- */
  const sections = document.querySelectorAll('section[id]');
  const navLinks = mainNav.querySelectorAll('a');

  if (sections.length) {
    const spyNav = () => {
      const pos = window.scrollY + 120;
      let currentId = 'home';
      sections.forEach((sec) => {
        if (pos >= sec.offsetTop) {
          currentId = sec.id;
        }
      });
      navLinks.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === '#' + currentId);
      });
    };
    window.addEventListener('scroll', spyNav, { passive: true });
    spyNav();
  }

  /* ---------- 数字滚动动画 ---------- */
  const counters = document.querySelectorAll('.counter');
  const isInViewport = (el) => {
    const rect = el.getBoundingClientRect();
    return rect.top < window.innerHeight - 60 && rect.bottom > 0;
  };

  const animateCounter = (el) => {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const target = parseInt(el.dataset.target, 10) || 0;
    const duration = 1400;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target);
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = target;
    };
    requestAnimationFrame(tick);
  };

  /* ---------- 滚动进入动画 ---------- */
  const revealEls = document.querySelectorAll('.section, .product-card, .solution-card, .news-card, .about-grid, .timeline, .contact-grid, .training-wrap, .stats');

  revealEls.forEach((el) => {
    if (el.classList.contains('section')) return; // section 由下方统一处理
    el.classList.add('reveal');
  });
  // 为 section 内部的直接子卡片类元素添加动画
  document.querySelectorAll('.product-card, .solution-card, .news-card').forEach((el, i) => {
    el.style.transitionDelay = (i % 3) * 0.08 + 's';
  });

  const onReveal = () => {
    revealEls.forEach((el) => {
      if (el.classList.contains('reveal') && isInViewport(el)) {
        el.classList.add('visible');
      }
    });
    counters.forEach((c) => {
      if (isInViewport(c)) animateCounter(c);
    });
  };

  window.addEventListener('scroll', onReveal, { passive: true });
  onReveal();

  /* ---------- 联系表单（前端演示） ---------- */
  const form = document.getElementById('contactForm');
  const tip = document.getElementById('formTip');

  if (!form || !tip) return; // 登录页等无联系表单时不初始化

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const phone = form.phone.value.trim();

    if (!name || !phone) {
      tip.textContent = '请填写姓名与联系电话';
      tip.className = 'form-tip err';
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      tip.textContent = '请输入正确的手机号码';
      tip.className = 'form-tip err';
      return;
    }

    tip.textContent = '提交成功！我们将在 1-2 个工作日内与您联系。';
    tip.className = 'form-tip ok';
    form.reset();
    setTimeout(() => {
      tip.textContent = '';
      tip.className = 'form-tip';
    }, 5000);
  });
})();


/* 核心产品下拉：≤1100px 的汉堡菜单内改为点击展开（桌面靠 :hover） */
(function () {
  var ts = document.querySelectorAll('.nav-drop > .nav-drop-t');
  if (!ts.length) return;
  Array.prototype.forEach.call(ts, function (a) {
    a.addEventListener('click', function (e) {
      if (window.innerWidth <= 1100) {
        e.preventDefault();
        a.parentNode.classList.toggle('open');
      }
    });
  });
})();


/* 界面截图墙 / 角色入口：点哪张卡就以卡上的身份进入原型（原本只写在 index 的内联脚本里，新产品页用不到） */
(function () {
  var els = document.querySelectorAll('[data-role-jump]');
  if (!els.length) return;
  Array.prototype.forEach.call(els, function (a) {
    a.addEventListener('click', function () {
      try { localStorage.setItem('demo_role', a.dataset.roleJump); } catch (e) { }
    });
  });
})();
