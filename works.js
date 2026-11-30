// Recent Work 줄을 works.json 으로 채워요.
// works.json 을 못 읽으면 index.html 에 적힌 기존 영상들이 그대로 보여요.
(function () {
  var row = document.getElementById('work-reels');
  if (!row || !window.fetch) return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function okSrc(src) {
    return /^https:\/\/(player\.vimeo\.com|www\.youtube\.com|www\.youtube-nocookie\.com)\//.test(src);
  }

  fetch('works.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (works) {
      works = (works || []).filter(function (w) { return w && okSrc(w.src); });
      if (!works.length) return;
      row.innerHTML = works.map(function (w) {
        var c = w.category || {};
        return '<div class="reel' + (w.wide ? ' wide' : '') + '">' +
          '<div class="frame"><button type="button" class="vfac" data-src="' + esc(w.src) + '" data-title="' + esc(w.title) + '"' +
          (w.thumb && /^https:\/\//.test(w.thumb) ? ' data-thumb="' + esc(w.thumb) + '"' : '') + '></button></div>' +
          '<strong>' + esc(w.title) + '</strong>' +
          '<small><span class="en-content">' + esc(c.en) + '</span><span class="ko-content">' + esc(c.ko || c.en) + '</span></small>' +
          '</div>';
      }).join('');
      if (window.EditbayEmbed) window.EditbayEmbed.init(row);
    })
    .catch(function () {});
})();
