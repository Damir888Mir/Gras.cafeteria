/* GRAS — поведение сайта: меню из js/menu-data.js, анимации (GSAP + ScrollTrigger + SplitText),
   плавная прокрутка (Lenis), фото блюда у курсора, лента дня, галерея, бронь через WhatsApp, карта 2ГИС. */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const MENU = window.GRAS_MENU || { kitchen: [], bar: [] };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const motion = hasGsap && !reduce;
  const img = (key) => `/assets/img/${key}.webp`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const price = (p) => /^[+\d]/.test(p) ? `${p} ₸`.replace(' за 100 г ₸', ' ₸ за 100 г') : p;

  /* ---------- rows ---------- */
  const rowHTML = ([name, p, desc, photo]) => `
    <li class="row"${photo ? ` data-photo="${photo}"` : ''}>
      ${photo ? `<span class="row__thumb" aria-hidden="true"><img src="${img(photo)}" alt="" loading="lazy"></span>` : ''}
      <span class="row__name">${esc(name)}</span>
      <span class="row__price">${esc(price(p))}</span>
      ${desc ? `<p class="row__desc">${esc(desc)}</p>` : ''}
    </li>`;
  const groupHTML = (g, showTitle = true) => `
    ${showTitle && g.title ? `<li class="rows__group" role="presentation">${esc(g.title)}</li>` : ''}
    ${g.desc ? `<li class="rows__desc" role="presentation">${esc(g.desc)}</li>` : ''}
    ${g.items.map(rowHTML).join('')}`;
  const countItems = (cat) => cat.groups.reduce((n, g) => n + g.items.length, 0);

  /* ---------- Lenis smooth scroll ---------- */
  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const navH = () => $('#nav')?.offsetHeight || 0;
  const goTo = (target) => {
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { offset: -navH() + 1, duration: 1.4 });
    else window.scrollTo({ top: target.getBoundingClientRect().top + scrollY - navH(), behavior: reduce ? 'auto' : 'smooth' });
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    const t = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!t) return;
    e.preventDefault();
    closeSheet();
    goTo(t);
    history.replaceState(null, '', url.hash);
  });

  /* ---------- nav ---------- */
  const nav = $('#nav');
  let lastY = 0;
  const onScroll = (y) => {
    if (!nav) return;
    nav.classList.toggle('is-solid', y > 30);
    const open = $('#sheet')?.classList.contains('is-open');
    nav.classList.toggle('is-hidden', !open && y > lastY + 2 && y > 600);
    if (y < lastY - 2) nav.classList.remove('is-hidden');
    lastY = y;
  };
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll)); else addEventListener('scroll', () => onScroll(scrollY), { passive: true });
  onScroll(scrollY);

  const sheet = $('#sheet'), burger = $('#burger');
  function closeSheet() {
    if (!sheet?.classList.contains('is-open')) return;
    sheet.classList.remove('is-open'); sheet.setAttribute('aria-hidden', 'true');
    burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Открыть меню');
    nav.classList.remove('on-sheet'); lenis?.start(); document.body.style.overflow = '';
  }
  burger?.addEventListener('click', () => {
    if (sheet.classList.contains('is-open')) return closeSheet();
    sheet.classList.add('is-open'); sheet.setAttribute('aria-hidden', 'false');
    burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Закрыть меню');
    nav.classList.add('on-sheet'); nav.classList.remove('is-hidden'); lenis?.stop(); document.body.style.overflow = 'hidden';
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSheet(); closeLb(); } });

  /* ---------- peek: the dish photo at the cursor ---------- */
  const peek = $('#peek');
  let peekImg = null, px, py;
  if (peek && fine) {
    peekImg = document.createElement('img'); peekImg.alt = ''; peek.append(peekImg);
    if (hasGsap) { px = gsap.quickTo(peek, 'x', { duration: .55, ease: 'power3' }); py = gsap.quickTo(peek, 'y', { duration: .55, ease: 'power3' }); }
    document.addEventListener('pointermove', (e) => {
      const x = e.clientX + 28, y = e.clientY - 115;
      if (px) { px(x); py(y); } else { peek.style.transform = `translate(${x}px, ${y}px)`; }
    }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      const row = e.target.closest('.row[data-photo]');
      if (!row) return;
      peekImg.src = img(row.dataset.photo);
      if (hasGsap && !reduce) gsap.to(peek, { opacity: 1, scale: 1, duration: .5, ease: 'power3.out', overwrite: 'auto' });
      else { peek.style.opacity = 1; peek.style.scale = 1; }
    });
    document.addEventListener('pointerout', (e) => {
      const row = e.target.closest('.row[data-photo]');
      if (!row || row.contains(e.relatedTarget)) return;
      if (hasGsap && !reduce) gsap.to(peek, { opacity: 0, scale: .4, duration: .35, ease: 'power2.in', overwrite: 'auto' });
      else { peek.style.opacity = 0; }
    });
  }

  /* ---------- home: kitchen menu with categories ---------- */
  const CAT_PICS = { sushi: 'rolls-salmon-700' }; // other sections show a photo slot until the photographs arrive
  const HOME_CATS = ['breakfast', 'mains', 'soups', 'salads', 'snacks', 'pasta', 'bread', 'sushi', 'grill', 'sweet'];
  const cats = $('#cats');
  if (cats) {
    const list = HOME_CATS.map((id) => MENU.kitchen.find((c) => c.id === id)).filter(Boolean);
    cats.innerHTML = list.map((c, i) => `<li><button class="cat" role="tab" id="tab-${c.id}" aria-selected="${i === 0}" data-cat="${c.id}">${esc(c.title)}</button></li>`).join('');
    const rows = $('#kmenu-rows'), title = $('#kmenu-title'), note = $('#kmenu-note'), pic = $('#kmenu-pic'), count = $('#kmenu-count');
    const LIMIT = matchMedia('(max-width: 720px)').matches ? 6 : 9; // a phone shows a shorter preview
    const render = (id, animate) => {
      const c = list.find((x) => x.id === id);
      title.textContent = c.title;
      note.textContent = c.note ? c.note[0].toUpperCase() + c.note.slice(1) : '';
      let left = LIMIT, html = '';
      const groups = [...c.groups].sort((x, y) => (y.items.some((i) => i[3]) ? 1 : 0) - (x.items.some((i) => i[3]) ? 1 : 0));
      for (const g of groups) {
        if (left <= 0) break;
        const part = { ...g, items: g.items.slice(0, left) };
        html += groupHTML(part, c.groups.length > 1);
        left -= part.items.length;
      }
      rows.innerHTML = html;
      const total = countItems(c), shown = Math.min(total, LIMIT);
      count.textContent = total > shown ? `Ещё ${total - shown} в полном меню. Цены в тенге, обслуживание 15%.` : 'Цены в тенге, обслуживание 15%.';
      const key = CAT_PICS[id];
      pic.innerHTML = key ? `<img src="${img(key)}" alt="">` : `<span class="ph ph--fill ph--dark"><span class="ph__in"><span class="ph__t">место для фото</span><span class="ph__s">${esc(c.title)}</span></span></span>`;
      if (animate && motion) {
        gsap.fromTo($$('.row, .rows__group', rows), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .035, ease: 'power3.out' });
        gsap.fromTo(pic.firstElementChild, { scale: 1.15, opacity: 0 }, { scale: 1, opacity: 1, duration: .9, ease: 'power3.out' });
        gsap.fromTo(title, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out' });
      }
      ScrollTrigger?.refresh?.();
    };
    cats.addEventListener('click', (e) => {
      const b = e.target.closest('.cat'); if (!b || b.getAttribute('aria-selected') === 'true') return;
      $$('.cat', cats).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      render(b.dataset.cat, true);
    });
    cats.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      const tabs = $$('.cat', cats), i = tabs.indexOf(document.activeElement);
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      n.focus(); n.click();
    });
    render(list[0].id, false);
  }

  /* ---------- home, phone: a few favourites instead of the categories ---------- */
  const kfeat = $('#kfeat-rows');
  if (kfeat) {
    const all = MENU.kitchen.flatMap((c) => c.groups.flatMap((g) => g.items));
    const picks = ['Турецкий завтрак', 'Шакшука с суджуком', 'Том-ям с морепродуктами', 'Филадельфия', 'Альфредо', 'Рибай']
      .map((n) => all.find((i) => i[0] === n)).filter(Boolean);
    kfeat.innerHTML = picks.map(rowHTML).join('');
  }

  /* ---------- home: bar columns ---------- */
  const barCols = $('#bar-cols');
  if (barCols) {
    const pick = (id, n) => { const c = MENU.bar.find((x) => x.id === id); return { title: c.title, items: c.groups[0].items.slice(0, n) }; };
    const tea = MENU.bar.find((x) => x.id === 'tea').groups[0].items;
    const teaPick = ['Турецкий чай', 'Тары чай', 'Иримшик чай', 'Ташкентский', 'Нагна, мятный чай', 'Яблочный'].map((n) => tea.find((t) => t[0] === n)).filter(Boolean);
    const cols = [pick('coffee', 7), pick('cold', 6), pick('matcha', 6), { title: 'Горячий чай', items: teaPick }];
    const KZ = ['Тары чай', 'Иримшик чай'];
    barCols.innerHTML = cols.map((c) => `
      <div class="bar__col${c === cols[0] ? ' is-on' : ''}" id="barcol-${cols.indexOf(c)}" role="tabpanel"><h3 class="display h-sm">${esc(c.title)}</h3><ul class="rows">${c.items.map((it) => rowHTML(it).replace(`${esc(it[0])}</span>`, `${esc(it[0])}${KZ.includes(it[0]) ? '<span class="tag">казахский</span>' : ''}</span>`)).join('')}</ul></div>`).join('');
    // on a phone the four lists become tabs: one list at a time (CSS hides the tabs on wider screens)
    const barTabs = $('#bar-tabs');
    if (barTabs) {
      barTabs.innerHTML = cols.map((c, i) => `<button type="button" role="tab" aria-selected="${i === 0}" aria-controls="barcol-${i}">${esc(c.title)}</button>`).join('');
      barTabs.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        $$('button', barTabs).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
        $$('.bar__col', barCols).forEach((col) => col.classList.toggle('is-on', col.id === b.getAttribute('aria-controls')));
        if (motion) gsap.fromTo($$('.bar__col.is-on .row', barCols), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .03, ease: 'power2.out' });
      });
    }
  }

  /* ---------- phone: the bottom bar with booking and a call, after the first screen ---------- */
  const mbar = $('#mbar');
  if (mbar) {
    const first = $('.hero') || $('.mhero');
    const stops = [$('#book'), $('.foot')].filter(Boolean);
    let pastFirst = false, nearEnd = false;
    const sync = () => mbar.classList.toggle('is-on', pastFirst && !nearEnd);
    if (first) new IntersectionObserver(([e]) => { pastFirst = !e.isIntersecting; sync(); }, { rootMargin: '-40% 0px 0px 0px' }).observe(first);
    const vis = new Set();
    const io = new IntersectionObserver((es) => { es.forEach((e) => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)); nearEnd = vis.size > 0; sync(); });
    stops.forEach((s) => io.observe(s));
  }

  /* ---------- menu page: the full menu ---------- */
  const full = $('#full-menu');
  if (full) {
    const sec = (c, kind) => `
      <section class="msec" id="${c.id}" aria-labelledby="h-${c.id}">
        <div class="msec__head"><h2 class="display h-md" id="h-${c.id}">${esc(c.title)}</h2>${c.note ? `<span class="muted">${esc(c.note)}</span>` : ''}</div>
        <div class="msec__cols">${splitCols(c).map((col) => `<ul class="rows">${col.map((g) => groupHTML(g, c.groups.length > 1)).join('')}</ul>`).join('')}</div>
      </section>`;
    function splitCols(c) {
      if (c.groups.length > 1) { const half = Math.ceil(c.groups.length / 2); return [c.groups.slice(0, half), c.groups.slice(half)]; }
      const items = c.groups[0].items, half = Math.ceil(items.length / 2);
      return [[{ ...c.groups[0], items: items.slice(0, half) }], [{ ...c.groups[0], title: null, desc: null, items: items.slice(half) }]];
    }
    $('#kitchen-sections').innerHTML = MENU.kitchen.map((c) => sec(c, 'kitchen')).join('');
    $('#bar-sections').innerHTML = MENU.bar.map((c) => sec(c, 'bar')).join('');
    const mnav = $('#mnav-list');
    mnav.innerHTML = [...MENU.kitchen, { id: 'bar', title: 'Бар' }].map((c) => `<li><a href="#${c.id}">${esc(c.title)}</a></li>`).join('');
    const links = $$('a', mnav);
    const io = new IntersectionObserver((es) => es.forEach((en) => {
      if (!en.isIntersecting) return;
      const id = en.target.closest('#bar-sections') ? 'bar' : en.target.id;
      links.forEach((l) => { const on = l.getAttribute('href') === `#${id}`; l.classList.toggle('is-active', on); if (on) l.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); });
    }), { rootMargin: '-40% 0px -55% 0px' });
    $$('.msec').forEach((s) => io.observe(s));
    $$('[data-switch]').forEach((a) => a.addEventListener('click', () => $$('[data-switch]').forEach((x) => x.classList.toggle('is-on', x === a))));
    if (location.hash) {
      const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      // the sections are drawn by this script, after the browser tried the anchor: go there once fonts and layout settle
      if (t) (document.fonts?.ready || Promise.resolve()).then(() => setTimeout(() => { if (lenis) lenis.scrollTo(t, { offset: -navH() - 56, immediate: true }); else window.scrollTo(0, t.getBoundingClientRect().top + scrollY - navH() - 56); }, 120));
    }
  }

  /* ---------- lightbox ---------- */
  const lb = $('#lightbox');
  let lbImg = null, lbList = [], lbI = 0;
  function closeLb() { if (!lb?.classList.contains('is-open')) return; lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); lenis?.start(); }
  if (lb) {
    lbImg = document.createElement('img'); lb.prepend(lbImg);
    lbList = $$('[data-lb] img');
    const show = (i) => { lbI = (i + lbList.length) % lbList.length; lbImg.src = lbList[lbI].currentSrc || lbList[lbI].src; lbImg.alt = lbList[lbI].alt; };
    $$('[data-lb]').forEach((b, i) => b.addEventListener('click', () => { show(i); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); lenis?.stop(); $('.lb-close', lb).focus(); }));
    $('.lb-close', lb).addEventListener('click', closeLb);
    $('.lb-prev', lb).addEventListener('click', () => show(lbI - 1));
    $('.lb-next', lb).addEventListener('click', () => show(lbI + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
    addEventListener('keydown', (e) => { if (!lb.classList.contains('is-open')) return; if (e.key === 'ArrowLeft') show(lbI - 1); if (e.key === 'ArrowRight') show(lbI + 1); });
  }

  /* ---------- booking form → WhatsApp ---------- */
  const form = $('#book-form');
  if (form) {
    const fields = ['f-name', 'f-guests', 'f-date', 'f-time'].map((id) => $('#' + id));
    const status = $('#form-status');
    const check = (el) => { const ok = el.checkValidity() && el.value.trim() !== ''; el.setAttribute('aria-invalid', String(!ok)); $('#' + el.getAttribute('aria-describedby')).hidden = ok; return ok; };
    fields.forEach((el) => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); }));
    form.addEventListener('submit', (e) => {
      const bad = fields.filter((el) => !check(el));
      if (bad.length) { e.preventDefault(); status.textContent = `Поправьте поля: ${bad.length}.`; bad[0].focus(); return; }
      const v = (i) => fields[i].value.trim();
      form.elements.text.value = `Здравствуйте! Хочу забронировать столик в GRAS.\nИмя: ${v(0)}\nГостей: ${v(1)}\nДата: ${v(2)}\nВремя: ${v(3)}`;
      status.textContent = 'Открываем WhatsApp — отправьте сообщение, и администратор подтвердит бронь.';
    });
  }

  /* ---------- 2GIS map (Leaflet + 2GIS tiles): drag and zoom on any screen, loaded when reached ---------- */
  const map = $('#map');
  if (map) {
    const LAT = 44.835265, LON = 65.503172;
    const load = (tag, attrs) => new Promise((ok, no) => { const el = document.createElement(tag); Object.assign(el, attrs); el.onload = ok; el.onerror = no; document.head.append(el); });
    new IntersectionObserver((es, o) => {
      if (!es[0].isIntersecting) return; o.disconnect();
      Promise.all([load('link', { rel: 'stylesheet', href: '/vendor/leaflet.css' }), load('script', { src: '/vendor/leaflet.js' })]).then(() => {
        const touch = matchMedia('(hover: none), (pointer: coarse)').matches;
        const m = L.map(map, { center: [LAT, LON], zoom: 17, scrollWheelZoom: false, zoomControl: true, tap: false });
        L.tileLayer('https://tile{s}.maps.2gis.com/tiles?x={x}&y={y}&z={z}&v=1', {
          subdomains: '0123', maxZoom: 18,
          attribution: '&copy; <a href="https://2gis.kz/kyzylorda" target="_blank" rel="noopener">2ГИС</a>'
        }).addTo(m);
        // the mouse wheel zooms only after a click on the map, so the page keeps scrolling past it
        if (!touch) { m.on('click focus', () => m.scrollWheelZoom.enable()); map.addEventListener('mouseleave', () => m.scrollWheelZoom.disable()); }
        const icon = L.divIcon({ className: 'mpin-wrap', html: '<div class="mpin"><span>G</span></div>', iconSize: [52, 60], iconAnchor: [26, 60], popupAnchor: [0, -58] });
        L.marker([LAT, LON], { icon, title: 'GRAS' }).addTo(m)
          .bindPopup('<b>GRAS</b><br>Толе би, 47А, рядом с БЦ «Бастау»<br>Каждый день 08:00–00:00<br><a href="https://2gis.kz/kyzylorda/directions/points/%7C65.503172%2C44.835265%3B70000001091772694" target="_blank" rel="noopener">Построить маршрут →</a>');
        const FIRM = 'https://2gis.kz/kyzylorda/firm/70000001091772694';
        const ROUTE = 'https://2gis.kz/kyzylorda/directions/points/%7C65.503172%2C44.835265%3B70000001091772694';
        // a tap on the map (not a drag) opens GRAS in 2GIS: on a phone the 2GIS app picks the link up
        const open2gis = () => { if (touch) location.href = FIRM; else window.open(FIRM, '_blank', 'noopener'); };
        m.on('click', open2gis);
        const bar = document.createElement('div');
        bar.className = 'map__btns';
        bar.innerHTML = '<a class="map__btn" href="' + FIRM + '" target="_blank" rel="noopener">Открыть в 2ГИС</a><a class="map__btn map__btn--dark" href="' + ROUTE + '" target="_blank" rel="noopener">Маршрут</a>';
        L.DomEvent.disableClickPropagation(bar);
        map.append(bar);
        map.classList.add('is-live');
      }).catch(() => {
        // offline or blocked: the still map with a link
        map.innerHTML = '<a class="map__static" href="https://2gis.kz/kyzylorda/firm/70000001091772694" target="_blank" rel="noopener"><img src="/assets/img/map-2gis.png" width="900" height="760" alt="Карта 2ГИС: GRAS на улице Толе би, 47А"></a>';
      });
    }, { rootMargin: '600px' }).observe(map);
  }

  /* ---------- motion ---------- */
  const pre = $('#pre');
  if (!motion) { pre?.remove(); return; }
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  const mm = gsap.matchMedia();

  const start = () => {
    // hero entrance
    const heroH = $('[data-split="hero"]');
    let at = 0;
    if (pre) {
      // the intro: letters of GRAS rise one by one, a thin line draws, the caption comes, then the curtain lifts
      pre.style.animation = 'none';
      lenis?.stop();
      const it = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => { pre.remove(); lenis?.start(); } });
      it.from('.pre .wm path', { yPercent: 70, opacity: 0, duration: 1.1, stagger: .09 }, .1)
        .from('.pre__line', { scaleX: 0, duration: 1, ease: 'expo.inOut' }, .45)
        .from('.pre__sub', { y: 14, opacity: 0, duration: .9 }, .7)
        .to('.pre__in', { y: -30, opacity: 0, duration: .6, ease: 'power2.in' }, 1.75)
        .to(pre, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, 1.95);
      at = 2.35;
    }
    if (heroH) {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: at });
      if (window.SplitText) {
        const s = SplitText.create(heroH, { type: 'lines', mask: 'lines', linesClass: 'line' });
        tl.from(s.lines, { yPercent: 110, duration: 1.4, stagger: .12 }, .15);
      }
      tl.from('[data-hero="arch"]', { clipPath: 'inset(100% 0 0 0 round 999px 999px 28px 28px)', duration: 1.6, ease: 'expo.inOut' }, 0)
        .from('[data-hero="arch"] img', { scale: 1.35, duration: 2.2 }, 0)
        .from('[data-hero="badge"]', { scale: 0, rotate: -30, duration: 1.2, ease: 'back.out(1.4)' }, .9)
        .from('[data-hero="fade"]', { y: 30, opacity: 0, duration: 1.1, stagger: .1 }, .5)
        .from('.hero__note', { y: -12, opacity: 0, duration: .8 }, 1.2)
        .from('#nav .nav__in', { y: -24, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, .3);
      // the hero settles back as the next sheet slides over it
      mm.add('(min-width: 961px)', () => { gsap.to('.hero__grid', { yPercent: 12, scale: .96, opacity: .35, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } }); });
    }

    // headings: lines rise once
    $$('[data-split]:not([data-split="hero"])').forEach((el) => {
      if (!window.SplitText) return;
      const s = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'line' });
      gsap.from(s.lines, { yPercent: 110, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    // eyebrows and leads fade up
    $$('.sec__head .lead, .story__side > *, .info > div, .kmenu__more, .hall__caption').forEach((el) => {
      gsap.from(el, { y: 28, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    // story: words light up as you read
    const quote = $('[data-words]');
    if (quote && window.SplitText) {
      const s = SplitText.create(quote, { type: 'words', wordsClass: 'w' });
      gsap.to(s.words, { opacity: 1, stagger: .05, ease: 'none', scrollTrigger: { trigger: quote, start: 'top 75%', end: 'bottom 40%', scrub: true } });
    }

    // parallax on photographs: wide screens only (on a phone it fights the thumb and the even grid)
    mm.add('(min-width: 721px)', () => {
      $$('[data-speed]').forEach((el) => {
        gsap.to(el, { yPercent: -parseFloat(el.dataset.speed), ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      $$('[data-speed-inner]').forEach((el) => {
        gsap.fromTo(el, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    });

    // photographs arrive: an uncovering wipe on wide screens, a short soft rise on a phone
    const frames = '.strip .frame, .hall__grid .frame, .stop .frame, .bar__media .frame, .kmenu__pic';
    mm.add('(min-width: 721px)', () => {
      $$(frames).forEach((el) => {
        const im = el.querySelector('img');
        gsap.from(el, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
        if (im && !el.matches('.bar__media .frame')) gsap.from(im, { scale: 1.3, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      });
    });
    mm.add('(max-width: 720px)', () => {
      $$(frames).forEach((el) => {
        gsap.from(el, { y: 24, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 94%', once: true } });
      });
    });

    // menu rows rise in
    $$('#kmenu-rows, #bar-cols, #full-menu .msec').forEach((list) => {
      const items = $$('.row, .rows__group, h3, .msec__head', list);
      if (!items.length) return;
      gsap.from(items, { y: 26, opacity: 0, duration: .8, stagger: .03, ease: 'power3.out', scrollTrigger: { trigger: list, start: 'top 85%', once: true } });
    });

    // the day: horizontal ride on wide screens
    mm.add('(min-width: 721px)', () => {
      const track = $('#day-track'), day = $('#day');
      if (!track || !day) return;
      const dist = () => track.scrollWidth - innerWidth;
      const tween = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: day, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
      gsap.to('#day-progress', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: day, start: 'top top', end: () => '+=' + dist(), scrub: true } });
      $$('.stop', track).forEach((s) => gsap.from($$('.stop__time, h3, p', s), { y: 30, opacity: 0, duration: .8, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: s, containerAnimation: tween, start: 'left 85%', once: true } }));
    });

    // footer word: letters rise one by one
    if ($('.foot__word')) gsap.from('.foot__word path', { yPercent: 40, opacity: 0, duration: 1.3, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.foot__word', start: 'top 95%', once: true } });

    // nav: the current section
    const navLinks = $$('.nav__links a');
    navLinks.forEach((a) => {
      const t = document.getElementById(a.getAttribute('href').slice(1));
      if (t) ScrollTrigger.create({ trigger: t, start: 'top 50%', end: 'bottom 50%', onToggle: (st) => a.classList.toggle('is-active', st.isActive) });
    });

    ScrollTrigger.refresh();
  };
  (document.fonts?.ready || Promise.resolve()).then(start);
})();
