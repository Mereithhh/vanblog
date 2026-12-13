(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  var STORAGE_KEY = 'vanblog_v1_1_notice_dismissed';

  function isEnglish() {
    try {
      return /^\/en(\/|$)/.test(window.location.pathname);
    } catch (e) {
      return false;
    }
  }

  function injectStyles() {
    if (document.getElementById('vb-v1-notice-style')) return;
    var style = document.createElement('style');
    style.id = 'vb-v1-notice-style';
    style.textContent = [
      '.vb-v1-overlay{position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.58);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;animation:vbFadeIn .2s ease;}',
      '.vb-v1-modal{width:100%;max-width:560px;background:#ffffff;color:#0f172a;border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.28);overflow:hidden;border:1px solid rgba(148,163,184,.25);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif;}',
      'html[data-theme="dark"] .vb-v1-modal,html.dark .vb-v1-modal{background:#18181b;color:#f4f4f5;border-color:rgba(255,255,255,.12);}',
      '.vb-v1-header{background:linear-gradient(135deg,#2563eb 0%,#0ea5e9 100%);color:#fff;padding:20px 24px;position:relative;}',
      '.vb-v1-badge{display:inline-block;font-size:12px;font-weight:600;padding:2px 10px;border-radius:999px;background:rgba(255,255,255,.22);margin-bottom:8px;letter-spacing:.3px;}',
      '.vb-v1-title{margin:0;font-size:20px;font-weight:700;line-height:1.35;}',
      '.vb-v1-sub{margin:6px 0 0;font-size:13px;opacity:.92;line-height:1.5;}',
      '.vb-v1-close{position:absolute;top:14px;right:14px;width:30px;height:30px;border-radius:999px;border:none;background:rgba(255,255,255,.18);color:#fff;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1;}',
      '.vb-v1-close:hover{background:rgba(255,255,255,.3);}',
      '.vb-v1-body{padding:18px 24px 8px;font-size:14px;line-height:1.65;}',
      '.vb-v1-list{margin:8px 0 0;padding:0;list-style:none;}',
      '.vb-v1-list li{padding:5px 0;display:flex;gap:8px;align-items:flex-start;}',
      '.vb-v1-list strong{color:#2563eb;}',
      'html[data-theme="dark"] .vb-v1-list strong,html.dark .vb-v1-list strong{color:#60a5fa;}',
      '.vb-v1-footer{padding:14px 24px 20px;display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end;align-items:center;}',
      '.vb-v1-btn{display:inline-flex;align-items:center;justify-content:center;padding:8px 14px;border-radius:8px;font-size:13px;font-weight:600;text-decoration:none;cursor:pointer;border:1px solid transparent;transition:all .15s;}',
      '.vb-v1-btn-primary{background:#2563eb;color:#fff !important;}',
      '.vb-v1-btn-primary:hover{background:#1d4ed8;}',
      '.vb-v1-btn-ghost{background:transparent;border-color:rgba(148,163,184,.4);color:inherit !important;}',
      '.vb-v1-btn-ghost:hover{background:rgba(148,163,184,.12);}',
      '.vb-v1-pill{position:fixed;right:18px;bottom:18px;z-index:9990;background:linear-gradient(135deg,#2563eb,#0ea5e9);color:#fff;border:none;border-radius:999px;padding:8px 14px;font-size:12px;font-weight:600;box-shadow:0 8px 24px rgba(37,99,235,.35);cursor:pointer;display:flex;align-items:center;gap:6px;}',
      '.vb-v1-pill:hover{transform:translateY(-1px);box-shadow:0 10px 28px rgba(37,99,235,.45);}',
      '@keyframes vbFadeIn{from{opacity:0;transform:scale(.98)}to{opacity:1;transform:scale(1)}}',
    ].join('\n');
    document.head.appendChild(style);
  }

  function showModal() {
    if (document.getElementById('vb-v1-overlay')) return;
    injectStyles();
    var en = isEnglish();
    var overlay = document.createElement('div');
    overlay.id = 'vb-v1-overlay';
    overlay.className = 'vb-v1-overlay';
    overlay.innerHTML = en
      ? '<div class="vb-v1-modal" role="dialog" aria-modal="true" aria-label="VanBlog v1.1 Release Notice">' +
        '  <div class="vb-v1-header">' +
        '    <span class="vb-v1-badge">🚀 VanBlog v1.1.0 Released</span>' +
        '    <h3 class="vb-v1-title">Full i18n + Official Theme &amp; Plugin Marketplaces!</h3>' +
        '    <p class="vb-v1-sub">Built for global bloggers — Chinese default, full English &amp; Traditional Chinese across blog, admin, themes, plugins, and docs.</p>' +
        '    <button type="button" class="vb-v1-close" aria-label="Close">&times;</button>' +
        '  </div>' +
        '  <div class="vb-v1-body">' +
        '    <ul class="vb-v1-list">' +
        '      <li><span>🌍</span><span><strong>End-to-End i18n</strong>: Instant <code>简 / EN / 繁</code> switcher on storefront &amp; admin dashboard, plus bilingual docs.</span></li>' +
        '      <li><span>🎨</span><span><strong>10 Original Themes &amp; Official Marketplace</strong>: Classic Default + Swiss Brutalist, Atelier Bento, NexT Scholar, Fluid Glass, Terminal Cyber &amp; Nordic Calm.</span></li>' +
        '      <li><span>🧩</span><span><strong>12 Ready-to-Use Official Plugins</strong>: Reading Progress, Image Lightbox, Smart Overview Card, Bilingual Announcement Bar, IndexNow Ping, Webhook &amp; more.</span></li>' +
        '      <li><span>💾</span><span><strong>Single-Container SQLite + Native Comments + MCP Server</strong>: Zero external DB required, 23 MCP tools &amp; official Agent Skill.</span></li>' +
        '    </ul>' +
        '  </div>' +
        '  <div class="vb-v1-footer">' +
        '    <a class="vb-v1-btn vb-v1-btn-ghost" href="/en/marketplace/themes.html">Themes (10)</a>' +
        '    <a class="vb-v1-btn vb-v1-btn-ghost" href="/en/marketplace/plugins.html">Plugins (12)</a>' +
        '    <a class="vb-v1-btn vb-v1-btn-primary" href="/en/guide/get-started.html">Get Started</a>' +
        '    <button type="button" class="vb-v1-btn vb-v1-btn-ghost" data-dismiss="1">Got it</button>' +
        '  </div>' +
        '</div>'
      : '<div class="vb-v1-modal" role="dialog" aria-modal="true" aria-label="VanBlog v1.1 更新通知">' +
        '  <div class="vb-v1-header">' +
        '    <span class="vb-v1-badge">🚀 持续高速迭代 · 正式发布 v1.1.0</span>' +
        '    <h3 class="vb-v1-title">全站多语言 i18n + 官方主题/插件市场上线！</h3>' +
        '    <p class="vb-v1-sub">默认中文、支持 English &amp; 繁體中文，10 套原创主题 + 12 款官方实用插件开箱即用。</p>' +
        '    <button type="button" class="vb-v1-close" aria-label="关闭">&times;</button>' +
        '  </div>' +
        '  <div class="vb-v1-body">' +
        '    <ul class="vb-v1-list">' +
        '      <li><span>🌍</span><span><strong>全链路多语言改造</strong>：前台博客、后台管理、主题、插件与官网全面支持 <code>简 / EN / 繁</code> 一键切换，方便海外朋友使用。</span></li>' +
        '      <li><span>🎨</span><span><strong>官方主题市场 &amp; 10 套原创主题</strong>：致敬 Hexo NexT/Fluid 与 open-design 美学，保留经典默认主题零改动，后台直连官方市场。</span></li>' +
        '      <li><span>🧩</span><span><strong>官方插件市场 &amp; 12 款官方插件</strong>：新增阅读进度条、图片灯箱、智能导读卡片、双语公告栏、复制带版权、文末 RSS 与 IndexNow 推送。</span></li>' +
        '      <li><span>🤖</span><span><strong>SQLite + 原生评论 + AI &amp; MCP + Agent Skill</strong>：单容器 171 MiB 轻量运行，<code>npx skills add Mereithhh/vanblog</code> 一键排障运维。</span></li>' +
        '    </ul>' +
        '  </div>' +
        '  <div class="vb-v1-footer">' +
        '    <a class="vb-v1-btn vb-v1-btn-ghost" href="/marketplace/themes.html">主题市场</a>' +
        '    <a class="vb-v1-btn vb-v1-btn-ghost" href="/marketplace/plugins.html">插件市场</a>' +
        '    <a class="vb-v1-btn vb-v1-btn-ghost" href="https://blog-demo.mereith.com" target="_blank" rel="noopener">体验 Demo</a>' +
        '    <a class="vb-v1-btn vb-v1-btn-primary" href="/changelog.html">查看更新日志</a>' +
        '    <button type="button" class="vb-v1-btn vb-v1-btn-ghost" data-dismiss="1">我知道了</button>' +
        '  </div>' +
        '</div>';

    function closeModal() {
      try {
        localStorage.setItem(STORAGE_KEY, '1');
      } catch (e) {}
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      ensurePill();
    }

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeModal();
    });
    overlay.querySelector('.vb-v1-close').addEventListener('click', closeModal);
    overlay.querySelector('[data-dismiss="1"]').addEventListener('click', closeModal);
    overlay.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        try {
          localStorage.setItem(STORAGE_KEY, '1');
        } catch (e) {}
      });
    });

    document.body.appendChild(overlay);
  }

  function ensurePill() {
    if (document.getElementById('vb-v1-pill')) return;
    injectStyles();
    var pill = document.createElement('button');
    pill.id = 'vb-v1-pill';
    pill.className = 'vb-v1-pill';
    pill.type = 'button';
    pill.textContent = isEnglish() ? '🚀 v1.1.0 What\'s New' : '🚀 v1.1.0 更新亮点';
    pill.addEventListener('click', showModal);
    document.body.appendChild(pill);
  }

  function boot() {
    var dismissed = false;
    try {
      dismissed = localStorage.getItem(STORAGE_KEY) === '1';
    } catch (e) {}
    if (!dismissed) {
      showModal();
    } else {
      ensurePill();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
