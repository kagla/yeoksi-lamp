// 문의를 화면 이동 없이 보낸다. 실패하면 쓴 내용이 그대로 남는다.
(function () {
  var form = document.getElementById('form'), say = document.getElementById('say'), done = document.getElementById('done');
  if (!form || !window.fetch || !window.AbortController) return;
  var button = form.querySelector('button'), label = button.textContent, busy = false;

  // 같은 문의를 다시 눌러도 메일이 두 통 가지 않게 하는 표. 내용을 고치면 새로 만든다.
  function newToken() {
    var bytes = crypto.getRandomValues(new Uint8Array(16));
    form.elements.token.value = Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  newToken();
  form.addEventListener('input', function () { if (!busy) newToken(); });

  function fail(message) {
    say.textContent = message + ' 쓰신 내용은 그대로 있습니다.';
    say.hidden = false;
    say.scrollIntoView({ block: 'nearest' });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy) return;
    var body = new FormData(form), stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 80000);
    busy = true; button.disabled = true; button.textContent = '보내는 중입니다'; say.hidden = true;
    form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = true; });
    fetch(form.getAttribute('action'), { method: 'POST', body: body, headers: { Accept: 'application/json' }, signal: stop.signal })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.ok !== true || !data.number) { fail(data.message || '보내지 못했습니다.'); return; }
        document.getElementById('number').textContent = data.number;
        form.reset(); newToken(); form.hidden = true; done.hidden = false; done.focus();
      })
      .catch(function () { fail('접수됐는지 확인하지 못했습니다. 다시 보내기를 눌러주세요. 이미 접수됐다면 두 번 가지 않습니다.'); })
      .finally(function () {
        clearTimeout(timer); busy = false; button.disabled = false; button.textContent = say.hidden ? label : '다시 보내기';
        form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = false; });
      });
  });
  document.getElementById('again').addEventListener('click', function () { done.hidden = true; form.hidden = false; form.elements.name.focus(); });
})();

// 3D 조명. 글자를 먼저 보여준 뒤에 불러오고, 문제가 생기면 사진으로 바꾼다.
(function () {
  // 사진 번호 1, 2, 3 이 3D 모델 순서다. 두 번째 값은 처음 보여줄 색 번호.
  var MODELS = [['moon', 0], ['cone', 1], ['drum', 2]];
  var COLORS = [['다홍', '#c4482f'], ['솔잎', '#2f5d50'], ['겨자', '#e0a92e'], ['우유', '#efe7da']];
  var root = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var canvas = $('cv'), light = $('lt'), swatches = $('sw'), turn = document.querySelector('.turn'), message = document.querySelector('[name=message]');
  var scene = null, model = 1, color = 0, filled = '';

  function ask(name, tint) {
    $('kind').value = name;
    var text = name + (tint ? ' ' + tint : '') + ' 1개를 사고 싶습니다.';
    if (!message.value || message.value === filled) { message.value = filled = text; message.dispatchEvent(new Event('input', { bubbles: true })); }
    $('ask').scrollIntoView();
  }
  function paint(i) {
    color = i; if (scene) scene.color(COLORS[i][1]);
    swatches.querySelectorAll('button').forEach(function (b, n) { b.setAttribute('aria-pressed', String(n === i)); });
  }
  function card(n) { var see = document.querySelector('[data-see="' + n + '"]'); return see && see.closest('article'); }
  function title() {
    var from = card(model); if (!from) return;
    $('nm').textContent = from.querySelector('h3').textContent;
    var words = from.querySelector('.d'); $('ds').textContent = words ? words.textContent : '';
    $('buy').textContent = '구입 문의 ' + from.querySelector('.p').textContent;
  }
  function choose(n) { model = n; title(); if (scene) scene.shape(MODELS[n - 1][0]); paint(MODELS[n - 1][1]); }
  // 목록이 바뀐 뒤에 부른다. 보고 있던 조명이 빠졌으면 남은 것 가운데 첫 번째를 보여준다.
  window.refreshLamps = function () {
    document.querySelectorAll('#gd .line').forEach(function (b) { b.hidden = !scene || !MODELS[b.dataset.see - 1]; });
    if (card(model)) title();
    else for (var n = 1; n <= MODELS.length; n++) if (card(n)) { choose(n); break; }
  };
  $('gd').addEventListener('click', function (e) {
    var see = e.target.dataset.see, name = e.target.dataset.ask;
    if (see) { choose(Number(see)); scrollTo({ top: 0 }); }
    if (name) ask(name, '');
  });
  $('buy').addEventListener('click', function () { ask($('nm').textContent, scene ? COLORS[color][0] : ''); });
  function flat() { scene = null; root.classList.remove('d3'); document.body.classList.add('night'); swatches.hidden = light.hidden = turn.hidden = true; window.refreshLamps(); }
  function shine(v, now) { var on = scene.light(v, now); document.body.classList.toggle('night', on); light.textContent = on ? '불 끄기' : '불 켜기'; }
  document.body.classList.add('night');
  window.refreshLamps();
  if (!root.classList.contains('d3')) return;
  function load() {
    import('./scene.js').then(function (m) {
      scene = m.start(canvas, { still: matchMedia('(prefers-reduced-motion: reduce)').matches, onLost: flat });
      COLORS.forEach(function (c, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.style.setProperty('--c', c[1]); b.setAttribute('aria-label', c[0]);
        b.addEventListener('click', function () { paint(i); }); swatches.appendChild(b);
      });
      light.addEventListener('click', function () { shine(); });
      turn.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { scene.turn(Number(b.dataset.r)); }); });
      swatches.hidden = light.hidden = turn.hidden = false;
      choose(model); shine(true, true); window.refreshLamps();
    }).catch(flat);
  }
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
})();

// 엑셀 파일이나 구글 시트에 적은 메뉴와 소식을 보여준다. 읽지 못하면 index.html 에 적힌 내용이 그대로 남는다.
(function () {
  if (!window.fetch) return;
  var last = '';
  // 시트에 적힌 글은 태그로 해석하지 않고 글자로만 넣는다.
  function add(parent, tag, text, name) {
    var el = document.createElement(tag);
    if (text) el.textContent = text;
    if (name) el.className = name;
    parent.appendChild(el);
    return el;
  }
  function drawMenu(items) {
    var box = document.getElementById('gd'), kind = document.getElementById('kind'), chosen = kind.value;
    box.textContent = ''; kind.textContent = '';
    items.forEach(function (item) {
      var card = add(box, 'article'), price = /^[\d,]+$/.test(item.price) ? Number(item.price.replace(/,/g, '')).toLocaleString('ko-KR') + '원' : item.price;
      if (item.photo) {
        var img = add(card, 'img');
        img.alt = item.name + ' 조명'; img.width = img.height = 640; img.loading = 'lazy';
        img.onerror = function () { img.remove(); };
        img.src = 'lamp-' + item.photo + '.jpg';
      }
      add(card, 'h3', item.name);
      if (item.text) add(card, 'p', item.text, 'd');
      add(card, 'p', item.soldout ? '품절' : price, 'p');
      var row = add(card, 'div', '', 'r'), see = add(row, 'button', '3D로 보기', 'b line'), ask = add(row, 'button', item.soldout ? '입고 문의' : '구입 문의', 'b');
      see.type = ask.type = 'button';
      if (item.photo) see.dataset.see = item.photo;
      ask.dataset.ask = item.name;
      add(kind, 'option', item.name);
    });
    add(kind, 'option', '그 밖의 문의');
    kind.value = chosen; if (kind.selectedIndex < 0) kind.selectedIndex = 0;
    window.refreshLamps();
  }
  function drawNews(items) {
    var section = document.getElementById('news'), box = section.querySelector('.two > div'), notice = document.getElementById('notice'), top = null;
    box.textContent = ''; section.hidden = !items.length;
    document.querySelector('header nav a[href="#news"]').hidden = !items.length;
    items.forEach(function (item) {
      var one = add(box, 'details'), head = add(one, 'summary', item.title);
      if (item.date) add(head, 'span', item.date);
      if (item.text) add(one, 'p', item.text);
      if (item.top && !top) top = { title: item.title, one: one };
    });
    notice.hidden = !top;
    if (top) { notice.textContent = top.title; notice.onclick = function () { top.one.open = true; }; }
  }
  function draw(data) {
    var now = JSON.stringify([data.menu, data.news]);
    if (now !== last) { last = now; if (data.menu) drawMenu(data.menu); if (data.news) drawNews(data.news); }
    return data;
  }
  function read(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(draw); }
  // 읽어 둔 내용을 먼저 보여준다. 구글 시트를 쓰고 1분이 지난 것이면 시트를 다시 읽는다.
  read('content.php').then(function (data) { if (data.more) return read('content.php?refresh=1'); }).catch(function () {});
})();
