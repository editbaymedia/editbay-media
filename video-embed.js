// 영상 썸네일 먼저 보여주기
// 페이지에는 가벼운 썸네일만 깔아 두고, 누를 때 비메오·유튜브 플레이어를 불러와요.
// 사용법: <button type="button" class="vfac" data-src="플레이어 주소" data-title="제목"></button>
//        (data-thumb="이미지 주소"를 넣으면 그 이미지를 바로 써요)
(function () {
  var CACHE = 'editbay_thumbs_v1';
  var cache = {};
  try { cache = JSON.parse(sessionStorage.getItem(CACHE) || '{}'); } catch (e) {}
  function save() { try { sessionStorage.setItem(CACHE, JSON.stringify(cache)); } catch (e) {} }

  function okSrc(src) {
    return /^https:\/\/(player\.vimeo\.com|www\.youtube\.com|www\.youtube-nocookie\.com)\//.test(src);
  }

  // 플레이어 주소 → 썸네일 주소 (비메오는 oEmbed로 물어봐요)
  function thumbFor(src) {
    var yt = src.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/);
    if (yt) return Promise.resolve('https://i.ytimg.com/vi/' + yt[1] + '/hqdefault.jpg');
    var vm = src.match(/player\.vimeo\.com\/video\/(\d+)/);
    if (!vm) return Promise.resolve(null);
    if (cache[vm[1]]) return Promise.resolve(cache[vm[1]]);
    var h = src.match(/[?&]h=([0-9a-f]+)/);
    var page = 'https://vimeo.com/' + vm[1] + (h ? '/' + h[1] : '');
    return fetch('https://vimeo.com/api/oembed.json?width=720&url=' + encodeURIComponent(page))
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) {
        var t = d.thumbnail_url || null;
        if (t) { cache[vm[1]] = t; save(); }
        return t;
      })
      .catch(function () { return null; });
  }

  function loadThumb(el) {
    if (el.dataset.thumbDone) return;
    el.dataset.thumbDone = '1';
    var given = el.getAttribute('data-thumb');
    (given ? Promise.resolve(given) : thumbFor(el.getAttribute('data-src') || ''))
      .then(function (t) {
        if (!t) return;
        var img = new Image();
        img.onload = function () { el.style.backgroundImage = 'url("' + t.replace(/"/g, '%22') + '")'; el.classList.add('has-thumb'); };
        img.src = t;
      });
  }

  function play(el, e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    var src = el.getAttribute('data-src') || '';
    if (!okSrc(src)) return;
    var f = document.createElement('iframe');
    f.src = src + (src.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1';
    f.title = el.getAttribute('data-title') || 'Video';
    f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
    f.setAttribute('allowfullscreen', '');
    el.parentNode.replaceChild(f, el);
  }

  var io = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { io.unobserve(en.target); loadThumb(en.target); }
        });
      }, { rootMargin: '300px' })
    : null;

  function init(root) {
    var els = (root || document).querySelectorAll('.vfac:not([data-ready])');
    Array.prototype.forEach.call(els, function (el) {
      el.setAttribute('data-ready', '1');
      if (!el.getAttribute('aria-label')) {
        el.setAttribute('aria-label', 'Play video: ' + (el.getAttribute('data-title') || ''));
      }
      if (!el.querySelector('.vfac-play')) {
        var p = document.createElement('span');
        p.className = 'vfac-play';
        p.setAttribute('aria-hidden', 'true');
        el.appendChild(p);
      }
      el.addEventListener('click', function (e) { play(el, e); });
      if (io) io.observe(el); else loadThumb(el);
    });
  }

  window.EditbayEmbed = { init: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
  else init();
})();
