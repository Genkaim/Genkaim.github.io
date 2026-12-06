/* ============================================================
   配色切换：单按钮点按循环 浅色 → 深色 → 自动
   ------------------------------------------------------------
   · 偏好写入 localStorage("color-scheme-pref")，取值 light|dark|auto
   · 实际生效的模式写到 <html data-user-color-scheme="light|dark">，
     深色 CSS（style_dark.css）与主题自带组件都认这个属性
   · 按钮位于 #app 之外，PJAX 换页不会重建，无需重新绑定
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'color-scheme-pref';
  var MODES = ['light', 'dark', 'auto'];
  /* 点按顺序：自动 → 浅色 → 深色 → 自动 */
  var CYCLE = ['auto', 'light', 'dark'];

  var LABELS = {
    light: '浅色',
    dark: '深色',
    auto: '自动（跟随系统）'
  };

  var root = document.documentElement;
  var media = window.matchMedia('(prefers-color-scheme: dark)');

  function readPref() {
    try {
      var v = localStorage.getItem(STORAGE_KEY);
      return MODES.indexOf(v) !== -1 ? v : 'auto';
    } catch (e) {
      return 'auto';
    }
  }

  function savePref(pref) {
    try {
      localStorage.setItem(STORAGE_KEY, pref);
    } catch (e) {
      /* 隐私模式等情况下忽略即可 */
    }
  }

  function resolve(pref) {
    if (pref === 'dark') return 'dark';
    if (pref === 'light') return 'light';
    return media.matches ? 'dark' : 'light';
  }

  /** 代码高亮主题：深色时切到 highlight.dark.css */
  function applyHighlightTheme(effective) {
    var def = document.getElementById('hl-default-theme');
    var dark = document.getElementById('hl-dark-theme');
    if (!def || !dark) return;
    var darkOn = effective === 'dark';
    def.media = darkOn ? 'none' : 'all';
    dark.media = darkOn ? 'all' : 'none';
  }

  /** 让移动端浏览器地址栏/状态栏跟着变 */
  function applyThemeColor(effective) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', effective === 'dark' ? '#141414' : '#f4f4f4');
  }

  var currentPref = readPref();

  function syncButton(pref) {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    var next = CYCLE[(CYCLE.indexOf(pref) + 1) % CYCLE.length];
    btn.setAttribute('data-icon', pref);
    btn.setAttribute('data-mode', pref);
    var text = '配色：' + LABELS[pref] + '（点击切换为' + LABELS[next] + '）';
    btn.setAttribute('title', text);
    btn.setAttribute('aria-label', text);
  }

  function apply(pref, persist) {
    currentPref = MODES.indexOf(pref) !== -1 ? pref : 'auto';
    if (persist) savePref(currentPref);

    var effective = resolve(currentPref);
    root.setAttribute('data-user-color-scheme', effective);
    root.style.colorScheme = effective;
    applyHighlightTheme(effective);
    applyThemeColor(effective);
    syncButton(currentPref);
  }

  function cycle() {
    var next = CYCLE[(CYCLE.indexOf(currentPref) + 1) % CYCLE.length];
    apply(next, true);
  }

  function bind() {
    var btn = document.getElementById('theme-toggle');
    if (!btn || btn.getAttribute('data-bound') === '1') return;
    btn.setAttribute('data-bound', '1');
    btn.addEventListener('click', cycle);
  }

  // 自动模式下，系统切换时实时跟随
  function onSystemChange() {
    if (currentPref === 'auto') apply('auto', false);
  }
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', onSystemChange);
  } else if (typeof media.addListener === 'function') {
    media.addListener(onSystemChange);
  }

  // 首屏：属性可能已由 head 内联脚本写入，这里做一次完整同步
  apply(currentPref, false);
  bind();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      bind();
      apply(currentPref, false);
    });
  } else {
    bind();
  }

  // 从往返缓存（bfcache）恢复时，再对一次，避免按钮状态与页面不一致
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) apply(currentPref, false);
  });

  // 暴露给调试使用
  window.ThemeSwitch = {
    get: function () { return currentPref; },
    set: function (mode) { apply(mode, true); },
    cycle: cycle
  };
})();
