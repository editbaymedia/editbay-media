/* EditBay 새 디자인: 언어, 가격표, 영상 창 */
(function () {
  var $ = function (q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); };
  var root = document.documentElement;
  function press(list, on) { list.forEach(function (b) { b.setAttribute('aria-pressed', String(b === on)); }); }

  // 언어
  function setLang(l) {
    root.classList.toggle('ko', l === 'ko'); root.lang = l;
    $('.lang').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
    try { localStorage.setItem('editbay_lang', l); } catch (e) {}
  }
  $('.lang').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang); }); });
  if (root.classList.contains('ko')) setLang('ko');

  // 가격표: 플랜 고르기
  function pick(id) {
    press($('.plan').filter(function (b) { return b.dataset.plan.split('-')[0] === id.split('-')[0]; }), $('.plan[data-plan="' + id + '"]')[0]);
    $('.det').forEach(function (d) { d.hidden = d.dataset.det !== id; });
  }
  $('.plan').forEach(function (b) { b.addEventListener('click', function () { pick(b.dataset.plan); }); });

  // 가격표: 카테고리
  $('.cats').forEach(function (b) {
    b.addEventListener('click', function () {
      press($('.cats'), b);
      $('[data-cat]').forEach(function (d) { d.hidden = d.dataset.cat !== b.dataset.go; });
      pick(b.dataset.go + '-' + b.dataset.rec);
    });
  });

  // 진행 순서: 영상이 있어요 / 없어요
  $('.ways').forEach(function (b) {
    b.addEventListener('click', function () {
      press($('.ways'), b);
      $('[data-way]').forEach(function (d) { d.hidden = d.dataset.way !== b.dataset.wayGo; });
    });
  });

  // 영상 창
  var box;
  function openVideo(src, wide, label) {
    if (!box) {
      box = document.createElement('dialog'); box.className = 'player';
      box.innerHTML = '<button type="button"></button><div class="screen"></div>';
      document.body.appendChild(box);
      box.firstChild.addEventListener('click', function () { box.close(); });
      box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
      box.addEventListener('close', function () { box.lastChild.textContent = ''; });
    }
    box.firstChild.textContent = root.classList.contains('ko') ? '닫기' : 'Close';
    box.classList.toggle('wide', wide);
    var el;
    if (/\.mp4$/.test(src)) { el = document.createElement('video'); el.controls = el.autoplay = el.playsInline = true; el.src = src; }
    else { el = document.createElement('iframe'); el.allow = 'autoplay; fullscreen; picture-in-picture'; el.allowFullscreen = true; el.referrerPolicy = 'strict-origin-when-cross-origin'; el.title = label; el.src = src + (src.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1'; }
    box.lastChild.textContent = ''; box.lastChild.appendChild(el); box.showModal();
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-video]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || !window.HTMLDialogElement) return;
    e.preventDefault();
    var s = a.querySelector('.shot'), i = a.querySelector('img');
    openVideo(a.dataset.video, s.offsetWidth > s.offsetHeight, i ? i.alt : 'Video');
  });

  // 전체 작업물 (works.json은 비메오와 자동으로 맞춰져요)
  var grid = document.getElementById('works');
  if (!grid) return;
  var HIDE = ['1236654578']; // 집 주소가 보이는 영상
  var NAME = { 'AI Video': ['AI video', 'AI 영상'], 'Reels': ['Reel', '릴스'], 'YouTube': ['YouTube', '유튜브'], 'Real Estate': ['Real estate', '부동산'] };
  function thumb(w) {
    var y = w.src.match(/embed\/([\w-]+)/), h = w.src.match(/[?&]h=(\w+)/);
    if (y) return Promise.resolve('https://i.ytimg.com/vi/' + y[1] + '/hqdefault.jpg');
    return fetch('https://vimeo.com/api/oembed.json?width=720&url=' + encodeURIComponent('https://vimeo.com/' + w.id + (h ? '/' + h[1] : ''))).then(function (r) { return r.json(); }).then(function (d) { return d.thumbnail_url; });
  }
  fetch('/works.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (list) {
    list.filter(function (w) { return HIDE.indexOf(w.id) < 0 && /^https:\/\/(player\.vimeo\.com|www\.youtube\.com)\//.test(w.src); }).forEach(function (w) {
      var n = NAME[w.category.en] || [w.category.en, w.category.ko], a = document.createElement('a');
      a.className = 'tile' + (w.wide ? ' w' : ''); a.href = w.src; a.dataset.video = w.src; a.dataset.kind = w.category.en;
      var s = document.createElement('span'); s.className = 'shot';
      var b = document.createElement('b'); ['e', 'k'].forEach(function (c, i) { var x = document.createElement('span'); x.className = c; x.textContent = n[i]; b.appendChild(x); });
      a.appendChild(s); a.appendChild(b); grid.appendChild(a);
      thumb(w).then(function (u) { if (!u) return; var i = new Image(); i.alt = n[0]; i.loading = 'lazy'; i.src = u; s.appendChild(i); }).catch(function () {});
    });
  }).catch(function () {
    var a = document.createElement('a'); a.href = 'https://instagram.com/editbay.ai'; a.textContent = '@editbay.ai'; grid.appendChild(a);
  });
  $('[data-filter]').forEach(function (f) {
    f.addEventListener('click', function () { press($('[data-filter]'), f); $('.tile', grid).forEach(function (a) { a.hidden = !!f.dataset.filter && a.dataset.kind !== f.dataset.filter; }); });
  });
})();
