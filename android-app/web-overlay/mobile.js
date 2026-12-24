/* 离线 App 原生桥接：备份导出交给安卓系统“另存为”窗口 */
(function () {
  'use strict';

  // 拦截 app.js 生成的 blob 下载，转为原生 SAF 保存，兼容手机系统。
  document.addEventListener('click', function (event) {
    var target = event.target;
    var anchor = target && target.closest ? target.closest('a[download]') : null;
    if (!anchor || !anchor.href || anchor.href.indexOf('blob:') !== 0) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    var filename = anchor.getAttribute('download') || '背题助手_备份.json';

    fetch(anchor.href)
      .then(function (response) { return response.blob(); })
      .then(function (blob) {
        var reader = new FileReader();
        reader.onload = function () {
          var dataUrl = String(reader.result || '');
          var base64 = dataUrl.indexOf(',') >= 0 ? dataUrl.split(',')[1] : '';
          if (window.AndroidApp && base64) {
            window.AndroidApp.saveBackup(filename, base64);
          }
        };
        reader.readAsDataURL(blob);
      })
      .catch(function () {
        var toast = document.getElementById('toast');
        if (toast) {
          toast.textContent = '备份生成失败，请重试';
          toast.classList.add('show');
          setTimeout(function () { toast.classList.remove('show'); }, 2600);
        }
      });
  }, true);

  function pushTheme() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0f1420' : '#f6f7fb');
    if (window.AndroidApp) window.AndroidApp.onThemeChanged(dark);
  }

  new MutationObserver(pushTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });
  pushTheme();

  // 离线应用文案微调，避免弹窗里仍写“网页/本站”。
  var modalRoot = document.getElementById('modalRoot');
  if (modalRoot) {
    new MutationObserver(function () {
      if (!modalRoot.classList.contains('show')) return;
      modalRoot.querySelectorAll('.modal-body p, .modal-body li').forEach(function (p) {
        if (p.dataset.appTextAdjusted) return;
        p.dataset.appTextAdjusted = '1';
        p.innerHTML = p.innerHTML
          .replace(/在本站导出的/g, '在本应用导出的')
          .replace(/本页面是静态题库，题目与课程由数据文件提供，网页内不支持添加题目或课程。/g,
            '本应用为纯离线题库，题目与课程已内置，不支持在应用内添加课程或题目。')
          .replace(/下载的文件可保存在 U 盘或云盘/g, '导出的备份文件会保存在你选择的手机文件夹或云盘目录');
      });
    }).observe(modalRoot, { childList: true, subtree: true });
  }

  window.__beantiAppReady = true;
})();
