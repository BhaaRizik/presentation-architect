/* Presentation Architect — Deck Runtime
 * Zero-build, offline, single-file presentation player.
 * Modes (query string): ?print (PDF layout, final state) · ?final (navigable, final state)
 *                       ?noui · ?motion=none|subtle|dynamic|cinematic · ?slide=N · ?autoplay
 * Public API: window.PA (see bottom).
 */
(function () {
  'use strict';

  var doc = document, root = doc.documentElement;
  var params = new URLSearchParams(location.search);
  var metaEl = doc.getElementById('pa-meta');
  var META = metaEl ? JSON.parse(metaEl.textContent) : {};
  var MODE = params.has('print') ? 'print' : (params.has('final') ? 'final' : 'present');
  var FINAL = MODE !== 'present';
  var NOUI = params.has('noui') || MODE === 'print';
  var W = META.width || 1920, H = META.height || 1080;
  var RTL = (root.getAttribute('dir') || '').toLowerCase() === 'rtl';
  var gsap = window.gsap || null;
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var PROFILES = {
    none:      { dur: 0,    dist: 0,  ease: 'none',       stagger: 0,    transition: 'none',  tdur: 0,    blur: 0,  scale: 1 },
    subtle:    { dur: 0.55, dist: 18, ease: 'power2.out', stagger: 0.06, transition: 'fade',  tdur: 0.45, blur: 0,  scale: 0.98 },
    dynamic:   { dur: 0.75, dist: 42, ease: 'power3.out', stagger: 0.09, transition: 'slide', tdur: 0.65, blur: 6,  scale: 0.94 },
    cinematic: { dur: 1.1,  dist: 90, ease: 'expo.out',   stagger: 0.13, transition: 'zoom',  tdur: 1.0,  blur: 14, scale: 0.86 }
  };
  var profileName = params.get('motion') || META.motion || 'dynamic';
  if (!PROFILES[profileName]) profileName = 'dynamic';
  if ((reduced && !params.has('motion')) || !gsap) profileName = 'none';
  function P() { return PROFILES[profileName]; }
  function animated() { return !FINAL && profileName !== 'none' && !!gsap; }

  var stage = doc.querySelector('.pa-stage');
  var slides = Array.prototype.slice.call(doc.querySelectorAll('.pa-stage > section.slide'));
  var cur = -1, step = 0, busyTl = null;
  var hooks = { enter: {}, leave: {}, step: {} };
  var customAnims = {}, customTransitions = {};
  var slideTls = [];
  var charts = new Map(); // element -> echarts instance
  var listeners = [];

  // ---------- utilities ----------
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
  function slideKey(s) { return s.id || ('s' + (slides.indexOf(s) + 1)); }
  function maxStep(s) {
    var m = 0;
    $all('[data-step]', s).forEach(function (el) { m = Math.max(m, parseInt(el.getAttribute('data-step'), 10) || 0); });
    $all('[data-step-out]', s).forEach(function (el) { m = Math.max(m, parseInt(el.getAttribute('data-step-out'), 10) || 0); });
    var declared = parseInt(s.getAttribute('data-steps'), 10);
    if (declared > m) m = declared;
    return m;
  }
  function emit(name, detail) {
    try { window.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) { /* noop */ }
    listeners.forEach(function (fn) { try { fn(name, detail); } catch (e) { console.error(e); } });
  }
  function xdir(v) { return RTL ? -v : v; }

  // ---------- scaling ----------
  function fit() {
    if (MODE === 'print' || !stage) return;
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
    stage.dataset.scale = s;
  }

  // ---------- text splitting (LTR scripts only; RTL keeps whole-line motion) ----------
  function splitWords(el, mask) {
    if (el.dataset.paSplit) return $all('.pa-word', el);
    var walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (tn) {
      var parts = tn.nodeValue.split(/(\s+)/);
      var frag = doc.createDocumentFragment();
      parts.forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(p)); return; }
        var w = doc.createElement('span'); w.className = 'pa-word'; w.textContent = p;
        if (mask) { var m = doc.createElement('span'); m.className = 'pa-mask'; m.appendChild(w); frag.appendChild(m); }
        else frag.appendChild(w);
      });
      tn.parentNode.replaceChild(frag, tn);
    });
    el.dataset.paSplit = '1';
    return $all('.pa-word', el);
  }

  // ---------- counters ----------
  function countFormat(el) {
    var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var loc = el.getAttribute('data-locale') || META.numberLocale || 'en-US';
    var nf;
    try { nf = new Intl.NumberFormat(loc, { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
    catch (e) { nf = new Intl.NumberFormat('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
    var pre = el.getAttribute('data-prefix') || '', suf = el.getAttribute('data-suffix') || '';
    return function (v) { return pre + nf.format(v) + suf; };
  }
  function countTarget(el) {
    if (el.hasAttribute('data-count-to')) return num(el.getAttribute('data-count-to'), 0);
    var t = (el.textContent || '').replace(/[^0-9.\-]/g, '');
    return num(t, 0);
  }
  function countFinal(el) { el.textContent = countFormat(el)(countTarget(el)); }

  // ---------- SVG drawing ----------
  var SHAPES = 'path,line,polyline,polygon,circle,ellipse,rect';
  function drawTargets(el) {
    var list = el.matches && el.matches(SHAPES) ? [el] : $all(SHAPES, el);
    return list.filter(function (n) { return typeof n.getTotalLength === 'function' && !n.hasAttribute('data-keep-dash'); });
  }

  // ---------- animation presets ----------
  // Each returns a gsap tween/timeline (animate) and must leave the element in its natural final state.
  function preset(name, el, opt) {
    var p = P(), d = (opt && opt.dur) || num(el.getAttribute('data-dur'), p.dur);
    var ease = el.getAttribute('data-ease') || p.ease;
    var base = { duration: d, ease: ease, clearProps: 'transform,opacity,filter,clipPath', overwrite: 'auto' };
    function from(vars) { return gsap.from(el, Object.assign({}, base, vars)); }
    switch (name) {
      case 'fade': return from({ opacity: 0 });
      case 'fade-up': return from({ opacity: 0, y: p.dist });
      case 'fade-down': return from({ opacity: 0, y: -p.dist });
      case 'fade-left': return from({ opacity: 0, x: xdir(p.dist) });   // enters moving toward reading start
      case 'fade-right': return from({ opacity: 0, x: xdir(-p.dist) });
      case 'scale': return from({ opacity: 0, scale: p.scale });
      case 'zoom-in': return from({ opacity: 0, scale: 1 + (1 - p.scale) * 1.6 });
      case 'pop': return from({ opacity: 0, scale: 0.6, ease: 'back.out(1.8)' });
      case 'blur': return from({ opacity: 0, filter: 'blur(' + Math.max(p.blur, 8) + 'px)' });
      case 'reveal': return gsap.fromTo(el, { clipPath: RTL ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' },
        Object.assign({}, base, { clipPath: 'inset(0 0% 0 0%)' }));
      case 'reveal-up': return gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0)' }, Object.assign({}, base, { clipPath: 'inset(0% 0 0 0)' }));
      case 'grow-x': return from({ scaleX: 0, transformOrigin: RTL ? '100% 50%' : '0% 50%' });
      case 'grow-y': return from({ scaleY: 0, transformOrigin: '50% 100%' });
      case 'highlight': return gsap.fromTo(el, { backgroundSize: '0% 38%' }, { backgroundSize: '100% 38%', duration: d * 1.2, ease: 'power2.inOut' });
      case 'words':
      case 'mask-words': {
        if (RTL || el.closest('[dir="rtl"]')) return from({ opacity: 0, y: p.dist * 0.6 });
        var words = splitWords(el, name === 'mask-words');
        gsap.set(el, { opacity: 1 });
        return name === 'mask-words'
          ? gsap.from(words, { yPercent: 110, duration: d, ease: ease, stagger: p.stagger * 0.6, clearProps: 'transform' })
          : gsap.from(words, { opacity: 0, y: p.dist * 0.5, duration: d, ease: ease, stagger: p.stagger * 0.5, clearProps: 'transform,opacity' });
      }
      case 'count': {
        var to = countTarget(el), fmt = countFormat(el), o = { v: num(el.getAttribute('data-count-from'), 0) };
        el.textContent = fmt(o.v);
        return gsap.to(o, { v: to, duration: Math.max(d * 1.8, 1), ease: 'power2.out', onUpdate: function () { el.textContent = fmt(o.v); }, onComplete: function () { el.textContent = fmt(to); } });
      }
      case 'draw': {
        var tl = gsap.timeline();
        drawTargets(el).forEach(function (s, i) {
          var len = s.getTotalLength();
          tl.fromTo(s, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: d * 1.4, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, i * p.stagger);
        });
        return tl;
      }
      case 'stagger': {
        var sel = el.getAttribute('data-stagger-selector');
        var kids = sel ? $all(sel, el) : Array.prototype.slice.call(el.children);
        var sub = el.getAttribute('data-stagger-anim') || 'fade-up';
        var each = num(el.getAttribute('data-stagger'), p.stagger);
        var t = gsap.timeline();
        kids.forEach(function (k, i) { var tw = runAnim(sub, k); if (tw) t.add(tw, i * each); });
        return t;
      }
      default:
        if (customAnims[name]) return customAnims[name](el, p, { gsap: gsap, rtl: RTL });
        return from({ opacity: 0, y: p.dist });
    }
  }
  function runAnim(name, el) {
    if (!animated()) { finalizeEl(el); return null; }
    try { return preset(name, el); } catch (e) { console.error('[PA] animation failed', name, e); finalizeEl(el); return null; }
  }
  function finalizeEl(el) {
    var a = el.getAttribute('data-anim');
    if (a === 'count') countFinal(el);
    if (a === 'stagger') {
      var sel = el.getAttribute('data-stagger-selector');
      (sel ? $all(sel, el) : Array.prototype.slice.call(el.children)).forEach(function (k) { if (k.getAttribute('data-anim') === 'count') countFinal(k); });
    }
    $all('[data-anim="count"]', el).forEach(countFinal);
  }

  // ---------- charts (Apache ECharts, SVG renderer) ----------
  function cssVar(name, fallback) {
    var v = getComputedStyle(stage || root).getPropertyValue(name).trim();
    return v || fallback;
  }
  var themeRegistered = false;
  function registerChartTheme() {
    if (themeRegistered || !window.echarts) return;
    var text = cssVar('--pa-chart-text', '#555'), grid = cssVar('--pa-chart-grid', '#ddd'), font = cssVar('--pa-font-body', 'sans-serif');
    var palette = []; for (var i = 1; i <= 8; i++) palette.push(cssVar('--pa-chart-' + i, '#888'));
    var axis = { axisLine: { lineStyle: { color: grid } }, axisTick: { lineStyle: { color: grid } }, axisLabel: { color: text, fontSize: 22 }, splitLine: { lineStyle: { color: grid } }, nameTextStyle: { color: text, fontSize: 20 } };
    window.echarts.registerTheme('pa', {
      color: palette, backgroundColor: 'transparent',
      textStyle: { fontFamily: font, color: text, fontSize: 22 },
      title: { textStyle: { color: cssVar('--pa-text', '#111'), fontFamily: font } },
      legend: { textStyle: { color: text, fontSize: 22 } },
      categoryAxis: axis, valueAxis: axis, timeAxis: axis, logAxis: axis,
      tooltip: { backgroundColor: 'rgba(20,20,24,.92)', borderWidth: 0, textStyle: { color: '#fff' } }
    });
    themeRegistered = true;
  }
  function chartOption(el) {
    var id = el.getAttribute('data-chart');
    var reg = window.PA_CHARTS || {};
    var opt = reg[id];
    if (!opt) { console.error('[PA] chart not found: ' + id); return null; }
    opt = typeof opt === 'function' ? opt({ rtl: RTL, cssVar: cssVar, final: !animated() }) : JSON.parse(JSON.stringify(opt));
    var anim = animated();
    opt.animation = anim && opt.animation !== false;
    if (anim) {
      opt.animationDuration = opt.animationDuration || Math.round(P().dur * 1700);
      opt.animationEasing = opt.animationEasing || 'cubicOut';
      opt.animationDelay = opt.animationDelay || 0;
    }
    return opt;
  }
  function renderChart(el, replay) {
    if (!window.echarts) { console.error('[PA] ECharts not bundled but .pa-chart used'); return; }
    registerChartTheme();
    var inst = charts.get(el);
    var opt = chartOption(el); if (!opt) return;
    if (!inst) { inst = window.echarts.init(el, 'pa', { renderer: 'svg' }); charts.set(el, inst); inst.setOption(opt); el.dataset.paRendered = '1'; return; }
    if (replay && animated()) { inst.clear(); inst.setOption(opt); }
  }
  function chartsIn(s, stepN) {
    return $all('.pa-chart[data-chart]', s).filter(function (el) {
      var host = el.closest('[data-step]');
      var n = host ? parseInt(host.getAttribute('data-step'), 10) || 0 : 0;
      return stepN === undefined ? true : n === stepN;
    });
  }

  // ---------- data-fit (shrink-to-fit for long headings) ----------
  function fitText(el) {
    var cs = getComputedStyle(el), size = parseFloat(cs.fontSize), min = size * num(el.getAttribute('data-fit-min'), 0.6), guard = 40;
    while ((el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && size > min && guard--) {
      size -= 2; el.style.fontSize = size + 'px';
    }
  }

  // ---------- steps ----------
  function applySteps(s, n, animate) {
    var tl = animate && animated() ? gsap.timeline() : null;
    var i = 0;
    $all('[data-step]', s).forEach(function (el) {
      var k = parseInt(el.getAttribute('data-step'), 10) || 0;
      var show = k <= n;
      var was = el.classList.contains('pa-shown');
      if (show && !was) {
        el.classList.add('pa-shown');
        if (tl && k === n) {
          var tw = runAnim(el.getAttribute('data-anim') || META.stepAnim || 'fade-up', el);
          if (tw) tl.add(tw, num(el.getAttribute('data-delay'), i++ * P().stagger));
        } else finalizeEl(el);
      } else if (!show && was) {
        el.classList.remove('pa-shown');
        if (gsap) gsap.set(el, { clearProps: 'all' });
      }
    });
    $all('[data-step-out]', s).forEach(function (el) {
      el.classList.toggle('pa-gone', n >= (parseInt(el.getAttribute('data-step-out'), 10) || 0));
    });
    $all('[data-focus-at]', s).forEach(function (el) {
      var set = el.getAttribute('data-focus-at').split(',').map(function (x) { return parseInt(x, 10); });
      el.classList.toggle('pa-focus', set.indexOf(n) !== -1);
    });
    s.setAttribute('data-current-step', n);
    // charts revealed by this step
    for (var k = 1; k <= n; k++) chartsIn(s, k).forEach(function (el) { if (!charts.has(el)) renderChart(el, false); });
    if (animate) runHooks('step', s, { step: n });
    return tl;
  }

  // ---------- enter / leave ----------
  function runHooks(kind, s, extra) {
    var list = (hooks[kind][slideKey(s)] || []).concat(hooks[kind]['*'] || []);
    var tls = [];
    list.forEach(function (fn) {
      try {
        var r = fn(Object.assign({ slide: s, index: slides.indexOf(s), gsap: gsap, final: !animated(), rtl: RTL, profile: profileName, P: P() }, extra || {}));
        if (r && typeof r.progress === 'function') { if (!animated()) r.progress(1); tls.push(r); }
      } catch (e) { console.error('[PA] hook error', kind, slideKey(s), e); }
    });
    return tls;
  }
  function enterAnimations(s, delay) {
    var els = $all('[data-anim]', s).filter(function (el) { return !el.closest('[data-step]') && !el.parentElement.closest('[data-anim="stagger"]'); });
    if (!animated()) { els.forEach(finalizeEl); return null; }
    var tl = gsap.timeline({ delay: delay || 0 });
    els.forEach(function (el, i) {
      var tw = runAnim(el.getAttribute('data-anim'), el);
      if (tw) tl.add(tw, el.hasAttribute('data-delay') ? num(el.getAttribute('data-delay'), 0) : Math.min(i * P().stagger, 1.2));
    });
    return tl;
  }
  function enter(s, opts) {
    var delay = opts.instant ? 0 : P().tdur * 0.35;
    if (slideTls[slides.indexOf(s)]) slideTls[slides.indexOf(s)].forEach(function (t) { t.kill(); });
    var tls = [];
    var e = enterAnimations(s, delay); if (e) tls.push(e);
    chartsIn(s, 0).forEach(function (el) { renderChart(el, true); });
    tls = tls.concat(runHooks('enter', s));
    slideTls[slides.indexOf(s)] = tls;
  }
  function settleNow() {
    var t = busyTl; busyTl = null;
    if (t) { t.progress(1); t.kill(); }
  }

  // ---------- transitions ----------
  function morphPairs(a, b) {
    var pairs = [];
    $all('[data-morph]', b).forEach(function (el) {
      var src = a.querySelector('[data-morph="' + el.getAttribute('data-morph') + '"]');
      if (src) pairs.push([src, el]);
    });
    return pairs;
  }
  function transition(a, b, dir, type) {
    var p = P(), d = num(b.getAttribute('data-transition-dur'), p.tdur);
    var tl = gsap.timeline();
    var sx = xdir(dir) * W;
    a.classList.add('pa-leaving');
    switch (type) {
      case 'fade':
        tl.fromTo(b, { opacity: 0 }, { opacity: 1, duration: d, ease: 'power1.out' }, 0)
          .to(a, { opacity: 0, duration: d * 0.8, ease: 'power1.in' }, 0); break;
      case 'slide':
        tl.fromTo(b, { x: sx }, { x: 0, duration: d, ease: 'power3.inOut' }, 0)
          .to(a, { x: -sx, duration: d, ease: 'power3.inOut' }, 0); break;
      case 'slide-up':
        tl.fromTo(b, { y: dir * H }, { y: 0, duration: d, ease: 'power3.inOut' }, 0)
          .to(a, { y: -dir * H, duration: d, ease: 'power3.inOut' }, 0); break;
      case 'push':
        tl.fromTo(b, { x: sx * 0.35, opacity: 0 }, { x: 0, opacity: 1, duration: d, ease: 'power3.out' }, 0)
          .to(a, { x: -sx * 0.2, opacity: 0, duration: d * 0.7, ease: 'power2.in' }, 0); break;
      case 'zoom':
        tl.fromTo(b, { scale: dir > 0 ? 1.12 : 0.9, opacity: 0, filter: 'blur(' + p.blur + 'px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: d, ease: 'expo.out' }, 0)
          .to(a, { scale: dir > 0 ? 0.92 : 1.08, opacity: 0, duration: d * 0.7, ease: 'power2.in' }, 0); break;
      case 'scale':
        tl.fromTo(b, { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: d, ease: 'power3.out' }, d * 0.15)
          .to(a, { scale: 0.96, opacity: 0, duration: d * 0.6, ease: 'power2.in' }, 0); break;
      case 'reveal': {
        var start = (dir > 0) !== RTL ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
        tl.fromTo(b, { clipPath: start }, { clipPath: 'inset(0 0% 0 0%)', duration: d, ease: 'power3.inOut' }, 0)
          .to(a, { x: -sx * 0.12, duration: d, ease: 'power3.inOut' }, 0); break;
      }
      case 'iris':
        tl.fromTo(b, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: d, ease: 'power2.inOut' }, 0); break;
      case 'morph': {
        var pairs = morphPairs(a, b);
        var ss = 1 / num(stage.dataset.scale, 1);
        tl.fromTo(b, { opacity: 0 }, { opacity: 1, duration: d * 0.6, ease: 'power1.out' }, 0)
          .to(a, { opacity: 0, duration: d * 0.5, ease: 'power1.in' }, 0);
        pairs.forEach(function (pr) {
          var r1 = pr[0].getBoundingClientRect(), r2 = pr[1].getBoundingClientRect();
          if (!r2.width || !r2.height) return;
          gsap.set(pr[1], { transformOrigin: '0 0' });
          tl.fromTo(pr[1], {
            x: (r1.left - r2.left) * ss, y: (r1.top - r2.top) * ss,
            scaleX: r1.width / r2.width, scaleY: r1.height / r2.height, opacity: 1
          }, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: d, ease: 'power3.inOut', clearProps: 'transform,transformOrigin' }, 0);
          tl.set(pr[1], { opacity: 1 }, 0);
        });
        break;
      }
      default:
        if (customTransitions[type]) { var r = customTransitions[type](a, b, { gsap: gsap, dir: dir, rtl: RTL, P: p, W: W, H: H }); if (r) tl.add(r, 0); }
    }
    tl.eventCallback('onComplete', function () {
      a.classList.remove('pa-leaving');
      gsap.set([a, b], { clearProps: 'opacity,transform,filter,clipPath' });
      busyTl = null;
    });
    return tl;
  }

  // ---------- navigation ----------
  function go(target, opts) {
    opts = opts || {};
    if (!slides.length) return;
    target = Math.max(0, Math.min(slides.length - 1, target | 0));
    settleNow();
    var a = slides[cur], b = slides[target];
    var dir = target >= cur ? 1 : -1;
    var wantStep = opts.step === 'last' ? maxStep(b) : (opts.step | 0);
    if (FINAL) wantStep = maxStep(b);
    if (a === b) { step = wantStep; applySteps(b, step, false); afterChange(); return; }
    if (a) { runHooks('leave', a); a.classList.remove('pa-current'); a.setAttribute('aria-hidden', 'true'); }
    b.classList.add('pa-current'); b.removeAttribute('aria-hidden');
    var prevIdx = cur; cur = target; step = wantStep;
    // Going backwards lands on a completed slide without replaying its build.
    applySteps(b, step, false);
    var instant = opts.instant || !animated() || !a;
    if (dir < 0 && !opts.replay) { instant = instant || false; }
    var type = b.getAttribute('data-transition') || META.transition || P().transition;
    if (!instant && a && type !== 'none') { busyTl = transition(a, b, dir, type); }
    if (dir > 0 || opts.replay || prevIdx === -1) enter(b, { instant: instant });
    else { $all('[data-anim]', b).forEach(finalizeEl); chartsIn(b).forEach(function (el) { if (!charts.has(el)) renderChart(el, false); }); }
    afterChange();
  }
  function next() {
    if (cur < 0) return go(0);
    if (busyTl) { settleNow(); }
    var s = slides[cur];
    if (step < maxStep(s)) { step++; applySteps(s, step, true); afterChange(); }
    else if (cur < slides.length - 1) go(cur + 1);
  }
  function prev() {
    var s = slides[cur];
    if (step > 0) { step--; applySteps(s, step, false); afterChange(); }
    else if (cur > 0) go(cur - 1, { step: 'last' });
  }
  function afterChange() {
    if (!NOUI) {
      var prog = doc.querySelector('.pa-progress'); if (prog) prog.style.width = ((cur + 1) / slides.length * 100) + '%';
      var c = doc.querySelector('.pa-counter'); if (c) c.textContent = (cur + 1) + ' / ' + slides.length;
      var np = doc.querySelector('.pa-notes-panel'); if (np) np.innerHTML = notesHTML(slides[cur]) || '<em>No speaker notes</em>';
      wake();
    }
    if (MODE === 'present') {
      var h = '#/' + (cur + 1) + (step ? '/' + step : '');
      if (location.hash !== h) try { history.replaceState(null, '', h); } catch (e) { location.hash = h; }
    }
    scheduleAutoplay();
    emit('pa:change', { index: cur, step: step, total: slides.length });
  }
  function notesHTML(s) { var n = s && s.querySelector('aside.notes, .notes'); return n ? n.innerHTML : ''; }

  // ---------- autoplay ----------
  var autoplay = params.has('autoplay') || !!(META.autoplay && META.autoplay.enabled), apTimer = null;
  function scheduleAutoplay() {
    clearTimeout(apTimer);
    if (!autoplay || FINAL) return;
    var s = slides[cur];
    var secs = step < maxStep(s) ? num(s.getAttribute('data-step-duration'), (META.autoplay && META.autoplay.stepInterval) || 2.5)
      : num(s.getAttribute('data-duration'), (META.autoplay && META.autoplay.interval) || 8);
    apTimer = setTimeout(function () {
      if (cur === slides.length - 1 && step >= maxStep(s)) { if (META.autoplay && META.autoplay.loop) go(0); return; }
      next();
    }, secs * 1000);
  }

  // ---------- UI ----------
  var wakeTimer;
  function wake() { doc.body.classList.add('pa-ui-awake'); clearTimeout(wakeTimer); wakeTimer = setTimeout(function () { doc.body.classList.remove('pa-ui-awake'); }, 1800); }
  function toast(msg) {
    var t = doc.querySelector('.pa-toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 1400);
  }
  function buildUI() {
    if (NOUI) return;
    var ui = doc.createElement('div'); ui.className = 'pa-ui';
    ui.innerHTML = '<div class="pa-progress"></div><div class="pa-counter"></div><div class="pa-toast"></div>' +
      '<div class="pa-notes-panel"></div>' +
      '<div class="pa-help"><div class="pa-help-card"><h3>Presentation controls</h3><table>' +
      [['→ / Space / PgDn', 'Next build or slide'], ['← / PgUp', 'Previous'], ['Home / End', 'First / last slide'],
       ['F', 'Fullscreen'], ['O / Esc', 'Overview grid'], ['P', 'Presenter view (notes, timer, next)'], ['N', 'Speaker notes panel'],
       ['A', 'Autoplay on/off'], ['B / W', 'Black / white screen'], ['1-9 + Enter', 'Go to slide'], ['?', 'This help']]
        .map(function (r) { return '<tr><td><kbd>' + r[0] + '</kbd></td><td>' + r[1] + '</td></tr>'; }).join('') +
      '</table></div></div>';
    doc.body.appendChild(ui);
    var cur2 = doc.createElement('div'); cur2.className = 'pa-curtain'; doc.body.appendChild(cur2);
    var ov = doc.createElement('div'); ov.className = 'pa-overview'; ov.setAttribute('aria-label', 'Slide overview'); doc.body.appendChild(ov);
  }
  function cloneFinal(s) {
    var c = s.cloneNode(true);
    c.classList.remove('pa-leaving'); c.classList.add('pa-current', 'pa-final');
    c.removeAttribute('id');
    $all('[id]', c).forEach(function (n) { if (n.tagName.toLowerCase() !== 'svg' && !n.closest('svg')) n.removeAttribute('id'); });
    $all('[style]', c).forEach(function (n) { n.style.opacity = ''; n.style.transform = ''; n.style.clipPath = ''; n.style.filter = ''; });
    return c;
  }
  function toggleOverview(force) {
    var on = force !== undefined ? force : !doc.body.classList.contains('pa-overview-on');
    var ov = doc.querySelector('.pa-overview'); if (!ov) return;
    if (on) {
      ov.innerHTML = '';
      slides.forEach(function (s, i) {
        var th = doc.createElement('div'); th.className = 'pa-thumb' + (i === cur ? ' is-current' : '');
        var inner = doc.createElement('div'); inner.className = 'pa-thumb-inner pa-stage pa-stage-clone';
        inner.appendChild(cloneFinal(s)); th.appendChild(inner);
        var n = doc.createElement('span'); n.className = 'pa-thumb-num'; n.textContent = i + 1; th.appendChild(n);
        th.addEventListener('click', function () { toggleOverview(false); go(i, { instant: true }); });
        ov.appendChild(th);
      });
      requestAnimationFrame(function () {
        $all('.pa-thumb', ov).forEach(function (th) { th.firstChild.style.transform = 'scale(' + (th.clientWidth / W) + ')'; });
        var c = ov.querySelector('.is-current'); if (c) c.scrollIntoView({ block: 'center' });
      });
    }
    doc.body.classList.toggle('pa-overview-on', on);
  }
  function fullscreen() {
    if (!doc.fullscreenElement) { (root.requestFullscreen || root.webkitRequestFullscreen || function () {}).call(root); }
    else { (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); }
  }

  // ---------- presenter view (same-origin about:blank popup; works from file://) ----------
  var presenter = null;
  function openPresenter() {
    if (presenter && !presenter.closed) { presenter.focus(); return; }
    var w = window.open('', 'pa-presenter-' + Date.now(), 'width=1440,height=900');
    if (!w) { toast('Allow pop-ups to open the presenter view'); return; }
    presenter = w;
    var styles = $all('style').map(function (s) { return s.outerHTML; }).join('');
    w.document.open();
    w.document.write('<!doctype html><html lang="' + (root.lang || 'en') + '" dir="' + (RTL ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><title>Presenter — ' + (doc.title || '') + '</title>' + styles +
      '<style>html,body{height:100%;overflow:hidden;background:#111;color:#eee;margin:0;font:16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}' +
      '.pv{display:grid;grid-template-columns:62fr 38fr;grid-template-rows:auto 1fr;gap:16px;height:100%;padding:16px;box-sizing:border-box;direction:ltr}' +
      '.pv-bar{grid-column:1/3;display:flex;gap:24px;align-items:center;font-variant-numeric:tabular-nums}.pv-bar b{font-size:28px}' +
      '.pv-box{position:relative;overflow:hidden;border-radius:8px;background:#000}.pv-cur{aspect-ratio:16/9;align-self:start}.pv-side{display:flex;flex-direction:column;gap:16px;min-height:0}' +
      '.pv-next{aspect-ratio:16/9;opacity:.9}.pv-notes{flex:1;overflow:auto;background:#1c1c22;border-radius:8px;padding:16px 20px;font-size:20px}' +
      '' +
      '.pv-label{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#999}' +
      'button{background:#2a2a32;color:#eee;border:0;border-radius:6px;padding:6px 12px;cursor:pointer}</style></head><body>' +
      '<div class="pv"><div class="pv-bar"><b class="pv-clock">00:00</b><span class="pv-pos"></span><span class="pv-now"></span>' +
      '<button data-a="prev">◀ Prev</button><button data-a="next">Next ▶</button><button data-a="reset">Reset timer</button></div>' +
      '<div><div class="pv-label">Current</div><div class="pv-box pv-cur"></div></div>' +
      '<div class="pv-side"><div><div class="pv-label">Next</div><div class="pv-box pv-next"></div></div><div class="pv-label">Notes</div><div class="pv-notes"></div></div></div></body></html>');
    w.document.close();
    var t0 = Date.now();
    var wd = w.document;
    function place(box, s, live) {
      box.innerHTML = '';
      if (!s) { box.innerHTML = '<div style="color:#777;padding:20px">End of presentation</div>'; return; }
      var inner = wd.createElement('div'); inner.className = 'pv-inner pa-stage pa-stage-clone';
      var c = live ? s.cloneNode(true) : cloneFinal(s);
      if (live) { c.classList.remove('pa-leaving'); $all('[style]', c).forEach(function (n) { n.style.opacity = ''; n.style.transform = ''; n.style.clipPath = ''; n.style.filter = ''; }); }
      inner.appendChild(wd.importNode(c, true)); box.appendChild(inner);
      inner.style.transform = 'scale(' + (box.clientWidth / W) + ')';
    }
    function update() {
      if (w.closed) return;
      place(wd.querySelector('.pv-cur'), slides[cur], true);
      var nx = step < maxStep(slides[cur]) ? slides[cur] : slides[cur + 1];
      place(wd.querySelector('.pv-next'), nx, false);
      wd.querySelector('.pv-notes').innerHTML = notesHTML(slides[cur]) || '<em style="color:#888">No speaker notes for this slide.</em>';
      wd.querySelector('.pv-pos').textContent = 'Slide ' + (cur + 1) + ' / ' + slides.length + (maxStep(slides[cur]) ? '  ·  build ' + step + ' / ' + maxStep(slides[cur]) : '');
    }
    // Re-render after transitions settle so the live clone shows the finished state.
    onEvent(function (name) { if (name === 'pa:change') setTimeout(update, Math.max(60, P().tdur * 1000 + 50)); });
    w.setInterval(function () {
      var s = Math.floor((Date.now() - t0) / 1000);
      wd.querySelector('.pv-clock').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      wd.querySelector('.pv-now').textContent = new Date().toLocaleTimeString();
    }, 500);
    wd.addEventListener('keydown', onKey);
    wd.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'next') next(); else if (a === 'prev') prev(); else if (a === 'reset') t0 = Date.now();
    });
    w.addEventListener('resize', update);
    update();
  }
  function onEvent(fn) { listeners.push(fn); }

  // ---------- input ----------
  var typed = '';
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target; if (t && (t.isContentEditable || /input|textarea|select/i.test(t.tagName))) return;
    var k = e.key;
    if (/^[0-9]$/.test(k)) { typed += k; toast('Go to slide ' + typed); return; }
    if (k === 'Enter' && typed) { go(parseInt(typed, 10) - 1); typed = ''; e.preventDefault(); return; }
    typed = '';
    switch (k) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter': next(); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace': prev(); break;
      case 'Home': go(0); break;
      case 'End': go(slides.length - 1, { step: 'last' }); break;
      case 'f': case 'F': fullscreen(); break;
      case 'o': case 'O': toggleOverview(); break;
      case 'Escape': if (doc.body.classList.contains('pa-help-on')) doc.body.classList.remove('pa-help-on'); else toggleOverview(); break;
      case 'p': case 'P': openPresenter(); break;
      case 'n': case 'N': doc.body.classList.toggle('pa-notes-on'); break;
      case 'a': case 'A': autoplay = !autoplay; toast('Autoplay ' + (autoplay ? 'on' : 'off')); scheduleAutoplay(); break;
      case 'b': case 'B': case '.': doc.querySelector('.pa-curtain').classList.remove('white'); doc.body.classList.toggle('pa-curtain-on'); break;
      case 'w': case 'W': doc.querySelector('.pa-curtain').classList.add('white'); doc.body.classList.toggle('pa-curtain-on'); break;
      case '?': doc.body.classList.toggle('pa-help-on'); break;
      default: return;
    }
    e.preventDefault();
  }
  function bindInput() {
    doc.addEventListener('keydown', onKey);
    window.addEventListener('resize', fit);
    doc.addEventListener('mousemove', wake);
    if (META.clickToAdvance !== false) {
      stage.addEventListener('click', function (e) {
        if (e.target.closest('a,button,input,textarea,select,video,audio,.pa-interactive,[data-no-advance]')) return;
        if (window.getSelection && String(window.getSelection())) return;
        e.shiftKey ? prev() : next();
      });
    }
    var x0 = null, y0 = null;
    doc.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    doc.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      ((dx < 0) !== RTL) ? next() : prev();
    }, { passive: true });
    window.addEventListener('hashchange', function () { var h = parseHash(); if (h && (h.i !== cur || h.s !== step)) go(h.i, { step: h.s, instant: true }); });
  }
  function parseHash() {
    var m = /^#\/(\d+)(?:\/(\d+))?/.exec(location.hash || '');
    return m ? { i: parseInt(m[1], 10) - 1, s: m[2] ? parseInt(m[2], 10) : 0 } : null;
  }

  // ---------- readiness ----------
  function waitImages() {
    return Promise.all($all('img').map(function (img) {
      if (img.complete) return Promise.resolve();
      return new Promise(function (r) { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); });
    }));
  }
  function settled() {
    var waits = [doc.fonts ? doc.fonts.ready : Promise.resolve(), waitImages()];
    return Promise.all(waits).then(function () {
      return new Promise(function (r) {
        var t = busyTl ? (busyTl.duration() - busyTl.time()) * 1000 : 0;
        var tls = (slideTls[cur] || []).map(function (x) { return (x.duration() - x.time()) * 1000; });
        var wait = Math.max.apply(null, [t].concat(tls).concat([0]));
        setTimeout(function () { requestAnimationFrame(function () { requestAnimationFrame(r); }); }, FINAL ? 0 : Math.min(wait + 50, 8000));
      });
    });
  }

  function finalizeAll() {
    FINAL = true; profileName = 'none';
    settleNow();
    slides.forEach(function (s) {
      (slideTls[slides.indexOf(s)] || []).forEach(function (t) { t.progress(1); });
      applySteps(s, maxStep(s), false);
      $all('[data-anim]', s).forEach(finalizeEl);
      chartsIn(s).forEach(function (el) { renderChart(el, false); });
      runHooks('enter', s);
    });
  }

  // ---------- boot ----------
  function boot() {
    if (!stage) { console.error('[PA] .pa-stage not found'); return; }
    root.classList.add('pa-mode-' + MODE);
    doc.body.classList.toggle('pa-print', MODE === 'print');
    root.classList.toggle('pa-print', MODE === 'print');
    root.dataset.motion = profileName;
    slides.forEach(function (s, i) { if (!s.id) s.id = 's' + (i + 1); s.setAttribute('data-index', i + 1); s.setAttribute('aria-hidden', 'true'); s.setAttribute('aria-roledescription', 'slide'); });
    buildUI(); fit();
    var fontsReady = doc.fonts ? doc.fonts.ready : Promise.resolve();
    fontsReady.then(function () {
      if (MODE === 'print') {
        slides.forEach(function (s) { s.classList.add('pa-current'); s.removeAttribute('aria-hidden'); });
        slides.forEach(function (s) { $all('[data-fit]', s).forEach(fitText); });
        finalizeAll();
      } else {
        // fit text while each slide is laid out (visibility:hidden keeps layout)
        slides.forEach(function (s) { $all('[data-fit]', s).forEach(fitText); });
        if (!NOUI) bindInput(); else doc.addEventListener('keydown', onKey);
        var h = parseHash(), q = parseInt(params.get('slide'), 10);
        var start = h ? h.i : (q ? q - 1 : 0);
        go(start, { step: h ? h.s : 0, instant: true });
        if (FINAL) finalizeAll(), go(start, { instant: true });
      }
      return settled();
    }).then(function () {
      root.setAttribute('data-pa-ready', '1');
      emit('pa:ready', { total: slides.length, mode: MODE, motion: profileName });
    });
  }

  window.PA = {
    version: '1.0.0',
    get index() { return cur; }, get step() { return step; }, get total() { return slides.length; },
    get mode() { return MODE; }, get motion() { return profileName; }, rtl: RTL, meta: META, slides: slides,
    go: function (i, o) { go(i, o); return settled(); },
    next: next, prev: prev, maxStep: function (i) { return maxStep(slides[i === undefined ? cur : i]); },
    setMotion: function (n) { if (PROFILES[n]) { profileName = n; root.dataset.motion = n; } },
    finalize: function () { finalizeAll(); return settled(); },
    settled: settled,
    onEnter: function (id, fn) { (hooks.enter[id] = hooks.enter[id] || []).push(fn); },
    onLeave: function (id, fn) { (hooks.leave[id] = hooks.leave[id] || []).push(fn); },
    onStep: function (id, fn) { (hooks.step[id] = hooks.step[id] || []).push(fn); },
    registerAnimation: function (name, fn) { customAnims[name] = fn; },
    registerTransition: function (name, fn) { customTransitions[name] = fn; },
    chart: function (id, option) { (window.PA_CHARTS = window.PA_CHARTS || {})[id] = option; },
    on: onEvent, overview: toggleOverview, presenter: openPresenter, profiles: PROFILES,
    notes: function (i) { return notesHTML(slides[i === undefined ? cur : i]); }
  };

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  else setTimeout(boot, 0);
})();
