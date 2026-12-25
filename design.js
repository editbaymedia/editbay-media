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
    place();
  }

  // 폰에서는 설명을 누른 패키지 바로 밑에 펼쳐요
  var panel = $('.det')[0] && $('.det')[0].parentNode, home = panel && panel.parentNode, narrow = window.matchMedia('(max-width:935px)');
  function place() {
    if (!panel) return;
    var on = $('.plan[aria-pressed=true]').filter(function (b) { return b.offsetParent; })[0];
    if (!narrow.matches) { if (panel.parentNode !== home) home.appendChild(panel); return; }
    if (!on || on.nextElementSibling === panel) return;
    var top = on.getBoundingClientRect().top;
    on.parentNode.insertBefore(panel, on.nextSibling);
    window.scrollBy({ top: on.getBoundingClientRect().top - top, behavior: 'instant' });
  }
  if (narrow.addEventListener) narrow.addEventListener('change', place);
  place();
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

  // 문의: 고른 패키지를 메일에 미리 적어요
  var MAIL = 'editbaymedia@gmail.com', chosen = null;
  var KINDS = ['reels', 'youtube', 'ai', 'realestate', 'custom'];
  var LABEL = { reels: ['Reels', '릴스'], youtube: ['YouTube', '유튜브'], ai: ['AI video', 'AI 영상'], realestate: ['Real estate', '부동산'], custom: ['Weddings and custom', '웨딩과 커스텀'] };
  var ASK = {
    '': [['Website or Instagram', 'What you need', 'When you need it'], ['웹사이트나 인스타그램', '필요한 영상', '필요한 날짜']],
    reels: [['Instagram', 'What the clips show', 'How many minutes of footage', 'When you need it'], ['인스타그램', '어떤 영상인지', '촬영본이 몇 분인지', '필요한 날짜']],
    youtube: [['Channel link', 'How often you post', 'How many minutes of footage', 'When you need it'], ['채널 링크', '업로드 주기', '촬영본이 몇 분인지', '필요한 날짜']],
    ai: [['Website or Instagram', 'What the ad should show', 'Vertical or horizontal', 'When you need it'], ['웹사이트나 인스타그램', '광고에 보여줄 것', '세로 또는 가로', '필요한 날짜']],
    realestate: [['MLS, social or both', 'How many minutes of footage', 'When you need it'], ['MLS용, SNS용 또는 둘 다', '촬영본이 몇 분인지', '필요한 날짜']],
    custom: [['How much footage you have', 'How long the video should be', 'When you need it', 'A video you like'], ['촬영본 분량', '원하는 영상 길이', '필요한 날짜', '마음에 드는 영상']]
  };
  function kind() {
    if (chosen) return chosen.kind;
    return document.body.dataset.kind || '';
  }
  function message() {
    var ko = root.classList.contains('ko'), i = ko ? 1 : 0, k = kind(), what = chosen ? LABEL[k][i] + ': ' + chosen.name[i] + (/\$/.test(chosen.price[i]) ? ', ' + chosen.price[i] : '') : (k ? LABEL[k][i] : '');
    var lines = [ko ? '안녕하세요, 에딧베이' : 'Hi Editbay', ''];
    if (what) lines.push((ko ? '문의할 패키지: ' : 'I am interested in: ') + what, '');
    ASK[k][i].forEach(function (q) { lines.push(q + ': '); });
    return { what: what, subject: (ko ? '견적 문의' : 'Quote request') + (what ? ' - ' + what : ''), body: lines.join('\r\n') };
  }
  function mailto(m) { return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(m.subject) + '&body=' + encodeURIComponent(m.body); }
  function refresh() {
    var q = document.getElementById('quote'); if (!q) return;
    chosen = null;
    var h = mailto(message());
    $('a[href^="mailto:"]', q).forEach(function (a) { a.href = h; });
  }
  // 문의 창: 아래로 이동하지 않고 그 자리에서 열려요
  var ask;
  function openAsk() {
    var ko = root.classList.contains('ko'), m = message(), k = kind(), acc = k === 'realestate' ? 'editbaymedia' : 'editbay.ai';
    if (!ask) {
      ask = document.createElement('dialog'); ask.className = 'ask'; ask.setAttribute('aria-labelledby', 'ask-title');
      ask.innerHTML = '<div class="in"><button type="button" class="x"></button><div><p class="top"></p><h2 id="ask-title"></h2><p class="pr"></p></div><div><p class="tell"></p><ul></ul></div><a class="go main"></a><a class="go dm" target="_blank" rel="noopener"></a><p class="tip" aria-live="polite"></p></div>';
      document.body.appendChild(ask);
      ask.querySelector('.x').addEventListener('click', function () { ask.close(); });
      ask.addEventListener('click', function (e) { if (e.target === ask) ask.close(); });
      ask.querySelector('.dm').addEventListener('click', function () {
        var tip = ask.querySelector('.tip'), t = ask.dataset.msg, isKo = root.classList.contains('ko');
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { tip.textContent = isKo ? '복사했어요, DM에 붙여넣어 주세요' : 'Copied, just paste it in the DM'; }).catch(function () {});
      });
    }
    var set = function (c, x) { ask.querySelector(c).textContent = x; };
    set('.x', ko ? '닫기' : 'Close');
    set('.top', chosen ? LABEL[k][ko ? 1 : 0] : '');
    set('h2', chosen ? chosen.name[ko ? 1 : 0] : (ko ? '견적 문의하기' : 'Get a Quote'));
    set('.pr', chosen ? chosen.price[ko ? 1 : 0].replace('Quote', 'Custom quote').replace('견적', '맞춤 견적') : '');
    set('.tell', ko ? '이것만 알려주세요' : 'Just tell us');
    var ul = ask.querySelector('ul'); ul.textContent = '';
    ASK[k][ko ? 1 : 0].forEach(function (x) { var li = document.createElement('li'); li.textContent = x; ul.appendChild(li); });
    var mail = ask.querySelector('.main'); mail.textContent = ko ? '이메일로 보내기' : 'Send by email'; mail.href = mailto(m);
    var dm = ask.querySelector('.dm'); dm.textContent = ko ? '인스타그램 DM으로 보내기' : 'Send by Instagram DM'; dm.href = 'https://instagram.com/' + acc;
    ask.dataset.msg = m.body.replace(/\\r/g, '').replace(/\r/g, '');
    set('.tip', ko ? '내용이 미리 적혀 있어요, DM은 누르면 자동으로 복사돼요' : 'The message is already written, for a DM we copy it for you');
    ask.showModal(); ask.scrollTop = 0;
  }
  var two = function (el) { var f = function (c) { var x = el.querySelector('.' + c); return (x || el).textContent.trim().replace(/, (most popular|가장 인기)$/, ''); }; return [f('e'), f('k')]; };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#quote"]'); if (!a || !window.HTMLDialogElement) return;
    e.preventDefault(); chosen = null;
    var det = panel && panel.contains(a) ? $('.det').filter(function (d) { return !d.hidden; })[0] : null, h, p, k;
    if (det) {
      var b = $('.plan[data-plan="' + det.dataset.det + '"]')[0], n = b.querySelector('[style*="font-size: 28px"]');
      h = det.querySelector('h3'); k = document.body.dataset.kind || KINDS[+det.dataset.det.split('-')[0]];
      p = n.querySelector('.e') ? [n.querySelector('.e').textContent, n.querySelector('.k').textContent] : [n.textContent, n.textContent];
    } else {
      var card = a.parentNode; h = card.querySelector('h3'); var m = h && a.closest('#price') && card.textContent.match(/\$\d[\d,]*/);
      if (!m) { openAsk(); return; }
      p = [m[0], m[0]]; k = document.body.dataset.kind;
    }
    chosen = { kind: k, name: two(h), price: p.map(function (x) { return x.trim(); }) };
    openAsk();
  });
  $('.lang').forEach(function (b) { b.addEventListener('click', refresh); });
  refresh();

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
