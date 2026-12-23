// Floor plan panel shared by the photo tour and the walk page.
// The plan pictures are the approved drawings, all in the same frame as the model (metres around the stair core corner),
// so a model position maps linearly onto the picture.
window.TourPlan = (function () {
  var FRAME = [-11, 12, -12.5, 7.5];
  var NAMES = { bodrum: 'Bodrum kat planı', zemin: 'Zemin kat planı', kat1: '1. kat planı' };
  var ORDER = ['bodrum', 'zemin', 'kat1'];
  var CSS = '' +
    '.tp-mini{position:fixed;right:30px;top:96px;width:214px;padding:0;border:1px solid rgba(243,239,232,.28);border-radius:6px;background:#fff;cursor:zoom-in;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,.4);font:inherit;transition:border-color .2s,opacity .5s}' +
    '.tp-mini:hover,.tp-mini:focus-visible{border-color:#c9a56a;outline:none}' +
    '.tp-pic{position:relative;display:block;aspect-ratio:23/20}' +
    '.tp-pic img{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '.tp-mini b{display:flex;justify-content:space-between;gap:8px;background:#14110b;color:#f3efe8;font-weight:400;font-size:10px;letter-spacing:.16em;text-transform:uppercase;padding:7px 9px}' +
    '.tp-mini b i{font-style:normal;color:#c9a56a}' +
    '.tp-me{position:absolute;width:0;height:0;pointer-events:none}' +
    '.tp-me:before{content:"";position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:#c9a56a;border:2px solid #14110b;box-shadow:0 0 0 2px rgba(201,165,106,.35)}' +
    '.tp-me:after{content:"";position:absolute;left:-13px;top:-36px;border:13px solid transparent;border-bottom:28px solid rgba(201,165,106,.5);border-top:0;transform-origin:13px 36px;transform:rotate(var(--tp-rot,0deg))}' +
    '.tp-me.nodir:after{display:none}' +
    '.tp-full{position:fixed;inset:0;z-index:40;background:rgba(10,10,9,.94);display:none;flex-direction:column}' +
    '.tp-full.on{display:flex}' +
    '.tp-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 24px;flex-wrap:wrap}' +
    '.tp-tabs{display:flex;gap:8px;flex-wrap:wrap}' +
    '.tp-bar button{border:1px solid rgba(243,239,232,.22);background:none;color:#f3efe8;font:inherit;font-size:12px;letter-spacing:.12em;text-transform:uppercase;padding:9px 14px;border-radius:999px;cursor:pointer}' +
    '.tp-bar button.on{background:#c9a56a;border-color:#c9a56a;color:#14110b;font-weight:600}' +
    '.tp-bar button:hover,.tp-bar button:focus-visible{border-color:#c9a56a;outline:none}' +
    '.tp-scroll{flex:1;overflow:auto;padding:0 24px 24px;text-align:center}' +
    '.tp-sheet{position:relative;display:inline-block;background:#fff;border-radius:4px;aspect-ratio:23/20;height:100%;max-width:none}' +
    '.tp-sheet img{position:absolute;inset:0;width:100%;height:100%}' +
    '.tp-dot{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:2px solid #c9a56a;background:rgba(201,165,106,.25);cursor:pointer;padding:0}' +
    '.tp-dot:hover,.tp-dot:focus-visible{background:#c9a56a;outline:none}' +
    '.tp-dot span{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);white-space:nowrap;background:#14110b;color:#f3efe8;font-size:11px;letter-spacing:.04em;padding:4px 8px;border-radius:3px;display:none;pointer-events:none}' +
    '.tp-dot:hover span,.tp-dot:focus-visible span{display:block}' +
    '.tp-note{color:rgba(243,239,232,.6);font-size:12px;letter-spacing:.04em}' +
    '.hide-ui .tp-mini{opacity:0}' +
    '@media (max-width:700px){.tp-mini{right:14px;top:92px;width:118px}.tp-mini b{font-size:8px;padding:5px 6px;letter-spacing:.1em}.tp-mini b i{display:none}.tp-bar{padding:12px 14px}.tp-scroll{padding:0 14px 14px}.tp-note{display:none}}';

  function frac(x, y) { return [(x - FRAME[0]) / (FRAME[1] - FRAME[0]), (FRAME[3] - y) / (FRAME[3] - FRAME[2])]; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  // opts.stops: [{ id, title, plan, x, y }] (model metres), opts.onPick(id)
  return function (opts) {
    var style = el('style'); style.textContent = CSS; document.head.appendChild(style);
    var mini = el('button', 'tp-mini'), miniPic = el('span', 'tp-pic'), miniImg = el('img'), miniMe = el('i', 'tp-me'), cap = el('b'), capName = el('span'), capHint = el('i', '', 'Büyüt');
    miniImg.alt = ''; mini.setAttribute('aria-label', 'Kat planını büyüt');
    miniPic.append(miniImg, miniMe); cap.append(capName, capHint); mini.append(miniPic, cap);
    var full = el('div', 'tp-full'), bar = el('div', 'tp-bar'), tabs = el('div', 'tp-tabs'), right = el('div', 'tp-tabs'), note = el('span', 'tp-note', 'Altın noktalara tıklayarak o noktaya gidin');
    var zoomBtn = el('button', '', 'Yakınlaştır'), closeBtn = el('button', '', 'Kapat');
    var scroll = el('div', 'tp-scroll'), sheet = el('div', 'tp-sheet'), sheetImg = el('img'), sheetMe = el('i', 'tp-me');
    sheetImg.alt = ''; sheet.append(sheetImg, sheetMe); scroll.appendChild(sheet);
    right.append(note, zoomBtn, closeBtn); bar.append(tabs, right); full.append(bar, scroll);
    document.body.append(mini, full);

    var here = { plan: null, x: 0, y: 0, rot: null }, shown = null, zoomed = false, dots = [];
    ORDER.forEach(function (key) {
      var b = el('button', '', NAMES[key]); b.dataset.plan = key;
      b.onclick = function () { show(key); };
      tabs.appendChild(b);
    });
    function put(me, visible) {
      var f = frac(here.x, here.y), inside = f[0] > 0 && f[0] < 1 && f[1] > 0 && f[1] < 1;
      me.style.display = visible && inside ? 'block' : 'none';
      me.style.left = (f[0] * 100) + '%'; me.style.top = (f[1] * 100) + '%';
      me.classList.toggle('nodir', here.rot === null);
      if (here.rot !== null) me.style.setProperty('--tp-rot', here.rot + 'deg');
    }
    function show(key) {
      shown = key;
      sheetImg.src = 'plan/plan-' + key + '.jpg';
      [].forEach.call(tabs.children, function (b) { b.classList.toggle('on', b.dataset.plan === key); });
      dots.forEach(function (d) { d.remove(); }); dots = [];
      (opts.stops || []).forEach(function (s) {
        if (s.plan !== key) return;
        var f = frac(s.x, s.y); if (f[0] <= 0 || f[0] >= 1 || f[1] <= 0 || f[1] >= 1) return;
        var d = el('button', 'tp-dot'), t = el('span', '', s.title);
        d.style.left = (f[0] * 100) + '%'; d.style.top = (f[1] * 100) + '%'; d.setAttribute('aria-label', s.title); d.appendChild(t);
        d.onclick = function () { close(); if (opts.onPick) opts.onPick(s.id); };
        sheet.appendChild(d); dots.push(d);
      });
      put(sheetMe, key === here.plan);
    }
    function open() { zoomed = false; sheet.style.height = '100%'; zoomBtn.textContent = 'Yakınlaştır'; full.classList.add('on'); show(here.plan || 'zemin'); }
    function close() { full.classList.remove('on'); }
    mini.onclick = open; closeBtn.onclick = close;
    zoomBtn.onclick = function () { zoomed = !zoomed; sheet.style.height = zoomed ? '220%' : '100%'; zoomBtn.textContent = zoomed ? 'Uzaklaştır' : 'Yakınlaştır'; };
    full.addEventListener('click', function (e) { if (e.target === full || e.target === scroll) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

    return {
      // plan: bodrum | zemin | kat1; x, y in model metres; rot: degrees clockwise from the plan's up, or null
      set: function (plan, x, y, rot) {
        if (plan !== here.plan) { miniImg.src = 'plan/plan-' + plan + '-k.jpg'; capName.textContent = NAMES[plan]; }
        here.plan = plan; here.x = x; here.y = y; here.rot = (rot === undefined ? null : rot);
        put(miniMe, true);
        if (full.classList.contains('on')) put(sheetMe, shown === plan);
      },
      isOpen: function () { return full.classList.contains('on'); }
    };
  };
})();
