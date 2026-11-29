(() => {
  'use strict';

  const WA = '77070504747';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Заставка ---------- */
  const preloader = $('#preloader');
  let loaded = false;
  const finishLoading = () => {
    if (loaded) return;
    loaded = true;
    preloader && preloader.classList.add('is-done');
    document.body.classList.add('is-loaded');
  };
  window.addEventListener('load', () => setTimeout(finishLoading, reduceMotion ? 0 : 900));
  setTimeout(finishLoading, 3000); // страховка, если какой-то ресурс долго грузится

  /* ---------- Год в подвале ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Открыто / закрыто (время Казахстана, UTC+5) ---------- */
  const status = $('#status');
  const updateStatus = () => {
    if (!status) return;
    const now = new Date();
    const kzHour = (now.getUTCHours() + 5) % 24;
    const open = kzHour >= 8; // 08:00–00:00
    status.classList.toggle('is-closed', !open);
    status.querySelector('b').textContent = open ? 'Открыто до 00:00' : 'Откроемся в 08:00';
  };
  updateStatus();
  setInterval(updateStatus, 60000);

  /* ---------- Шапка ---------- */
  const header = $('#header');
  const fab = $('.fab');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 20);
    const navOpen = $('#nav').classList.contains('is-open');
    header.classList.toggle('is-hidden', !navOpen && y > lastY && y > 500);
    fab && fab.classList.toggle('is-visible', y > window.innerHeight * 0.6);
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Мобильное меню ---------- */
  const burger = $('#burger');
  const nav = $('#nav');
  const setNav = (open) => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('is-locked', open);
  };
  burger.addEventListener('click', () => setNav(!nav.classList.contains('is-open')));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setNav(false)));

  /* ---------- Активный пункт меню ---------- */
  const links = $$('.nav__link');
  const sections = links.map((l) => $(l.getAttribute('href'))).filter(Boolean);
  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === '#' + e.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => navIO.observe(s));

  /* ---------- Появление при прокрутке ---------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        revealIO.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => revealIO.observe(el));

  /* ---------- Счётчики ---------- */
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || '0', 10);
      const dur = reduceMotion ? 1 : 1600;
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        const v = target * (1 - Math.pow(1 - p, 3));
        el.textContent = v.toFixed(dec).replace('.', ',');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      countIO.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* ---------- Параллакс ---------- */
  const parallaxEls = $$('[data-parallax]');
  if (!reduceMotion && parallaxEls.length) {
    let ticking = false;
    const update = () => {
      const vh = window.innerHeight;
      parallaxEls.forEach((el) => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const speed = parseFloat(el.dataset.parallax);
        const offset = (r.top + r.height / 2 - vh / 2) * speed;
        el.style.translate = `0 ${(-offset).toFixed(1)}px`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- Наклон карточек ---------- */
  if (finePointer && !reduceMotion) {
    $$('[data-tilt]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-4px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });

    /* Магнитные кнопки */
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.18}px, ${y * 0.3}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Волна при нажатии ---------- */
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-ripple], .btn, .tab, .chip, .service');
    if (!el || reduceMotion) return;
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const span = document.createElement('span');
    span.className = 'ripple';
    span.style.width = span.style.height = size + 'px';
    span.style.left = e.clientX - r.left - size / 2 + 'px';
    span.style.top = e.clientY - r.top - size / 2 + 'px';
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.style.overflow = 'hidden';
    el.appendChild(span);
    span.addEventListener('animationend', () => span.remove());
  });

  /* ---------- Вкладки меню ---------- */
  const tabs = $$('.tab');
  const pill = $('.tabs__pill');
  const movePill = (tab) => {
    if (!pill || !tab) return;
    pill.style.width = tab.offsetWidth + 'px';
    pill.style.transform = `translateX(${tab.offsetLeft}px)`;
  };
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => { t.classList.toggle('is-active', t === tab); t.setAttribute('aria-selected', String(t === tab)); });
      $$('.menu__panel').forEach((p) => {
        const on = p.dataset.panel === tab.dataset.tab;
        p.hidden = !on;
        p.classList.toggle('is-active', on);
      });
      movePill(tab);
    });
  });
  const placePill = () => movePill($('.tab.is-active'));
  window.addEventListener('resize', placePill);
  document.fonts && document.fonts.ready.then(placePill);
  placePill();

  /* ---------- Модальные окна услуг ---------- */
  const waLink = (text) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
  const services = {
    'booking-info': {
      eyebrow: 'Бронь столиков', title: 'Ваш столик уже ждёт',
      text: 'Столик у окна для свидания, большой стол для друзей или тихий уголок для работы — забронируйте заранее, и мы всё подготовим.',
      list: ['Ежедневно с 08:00 до 00:00', 'Диваны, кресла и столики у окна', 'Подтверждение брони в WhatsApp'],
      img: '/assets/img/interior-sofa.webp', cta: 'Заполнить форму брони', href: '#booking'
    },
    delivery: {
      eyebrow: 'Доставка', title: 'GRAS у вас дома',
      text: 'Роллы, том ям, паста, завтраки, десерты и кофе — привезём любимые блюда к вам домой или в офис.',
      list: ['Заказ через WhatsApp', 'Блюда из основного меню', 'Уточните время и стоимость доставки у администратора'],
      img: '/assets/img/rolls-salmon.webp', cta: 'Заказать доставку', href: waLink('Здравствуйте! Хочу заказать доставку из GRAS.')
    },
    banquet: {
      eyebrow: 'Банкетные блюда', title: 'Праздничный стол без хлопот',
      text: 'День рождения, семейный вечер или встреча коллег — поможем собрать меню и накрыть красивый стол.',
      list: ['Банкетные блюда на компанию', 'Помощь с выбором меню', 'Бронирование зоны заранее'],
      img: '/assets/img/dinner-table.webp', cta: 'Обсудить банкет', href: waLink('Здравствуйте! Хочу узнать про банкетные блюда в GRAS.')
    },
    togo: {
      eyebrow: 'Кофе с собой', title: 'Маленький ритуал хорошего дня',
      text: 'Пара минут у стойки, тёплый стакан в руках — и можно дальше по делам. Приготовим ваш любимый кофе с собой.',
      list: ['Кофе и чай с собой', 'Айс-кофе, бамбл-кофе, матча, лимонады', 'Горячий шоколад и какао'],
      img: '/assets/img/coffee-to-go-2.webp', cta: 'Как нас найти', href: '#contacts'
    },
    games: {
      eyebrow: 'Игры и раскраски', title: 'Отдохните от суеты',
      text: 'Выбирайте игру, берите карандаши или собирайте друзей на партию в «Мафию». У нас можно раскрашивать, смеяться и за чашкой кофе наконец никуда не спешить.',
      list: ['Настольные игры', 'Раскраски и карандаши', 'Вечера «Мафии» с друзьями'],
      img: '/assets/img/games.webp', cta: 'Забронировать стол для игры', href: '#booking', prefill: 'Хотим поиграть в настольные игры'
    },
    work: {
      eyebrow: 'Можно с ноутбуком', title: 'Пара часов работы за чашкой кофе',
      text: 'Удобные места, бесплатный Wi-Fi и спокойная атмосфера — хорошее место для работы, учёбы и встреч.',
      list: ['Бесплатный Wi-Fi', 'Оплата картой, наличными и по QR', 'Открыты с 08:00 — можно начать день у нас'],
      img: '/assets/img/interior-light.webp', cta: 'Посмотреть меню', href: '#menu'
    }
  };

  const modal = $('#modal');
  let lastFocus = null;
  const openModal = (key) => {
    const d = services[key];
    if (!d) return;
    lastFocus = document.activeElement;
    $('#modalEyebrow').textContent = d.eyebrow;
    $('#modalTitle').textContent = d.title;
    $('#modalText').textContent = d.text;
    $('#modalList').innerHTML = d.list.map((li) => `<li>${li}</li>`).join('');
    const img = $('#modalImg');
    img.src = d.img; img.alt = d.title;
    const cta = $('#modalCta');
    cta.textContent = d.cta;
    cta.href = d.href;
    const external = d.href.startsWith('http');
    if (external) { cta.target = '_blank'; cta.rel = 'noopener'; } else { cta.removeAttribute('target'); }
    cta.dataset.prefill = d.prefill || '';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    setTimeout(() => $('.modal__close', modal).focus(), 50);
  };
  const closeModal = (restoreFocus = true) => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    if (restoreFocus && lastFocus) lastFocus.focus({ preventScroll: true });
  };
  $$('[data-modal]').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.modal)));
  $$('[data-close]', modal).forEach((b) => b.addEventListener('click', () => closeModal()));
  $('#modalCta').addEventListener('click', (e) => {
    const href = e.currentTarget.getAttribute('href');
    if (!href.startsWith('#')) return;
    e.preventDefault();
    closeModal(false);
    const pre = e.currentTarget.dataset.prefill;
    if (pre) prefill(pre);
    requestAnimationFrame(() => {
      const target = $(href);
      if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      history.replaceState(null, '', href);
    });
  });

  /* ---------- Лайтбокс ---------- */
  const lb = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbCap = $('#lbCap');
  const gallery = $$('[data-lightbox]').map((b) => $('img', b));
  let lbIndex = 0;
  const showLb = (i) => {
    lbIndex = (i + gallery.length) % gallery.length;
    const src = gallery[lbIndex];
    lbImg.classList.remove('is-ready');
    const tmp = new Image();
    tmp.onload = () => { lbImg.src = src.src; lbImg.alt = src.alt; lbCap.textContent = src.alt; requestAnimationFrame(() => lbImg.classList.add('is-ready')); };
    tmp.src = src.src;
  };
  const openLb = (i) => {
    showLb(i);
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
  };
  const closeLb = () => {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
  };
  $$('[data-lightbox]').forEach((b) => b.addEventListener('click', () => openLb(+b.dataset.lightbox)));
  $('[data-lb-close]').addEventListener('click', closeLb);
  $('[data-lb-prev]').addEventListener('click', () => showLb(lbIndex - 1));
  $('[data-lb-next]').addEventListener('click', () => showLb(lbIndex + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  let touchX = null;
  lb.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) showLb(lbIndex + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (lb.classList.contains('is-open')) closeLb();
      else if (modal.classList.contains('is-open')) closeModal();
      else if (nav.classList.contains('is-open')) setNav(false);
    }
    if (lb.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') showLb(lbIndex - 1);
      if (e.key === 'ArrowRight') showLb(lbIndex + 1);
    }
  });

  /* ---------- Уведомление ---------- */
  const toast = $('#toast');
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-show'), 3200);
  };

  /* ---------- Форма брони ---------- */
  const form = $('#bookingForm');
  const guestsOut = $('#guests');
  let guests = 2;
  $$('.counter__btn').forEach((b) => b.addEventListener('click', () => {
    guests = Math.min(30, Math.max(1, guests + parseInt(b.dataset.step, 10)));
    guestsOut.textContent = guests;
    guestsOut.classList.remove('bump'); void guestsOut.offsetWidth; guestsOut.classList.add('bump');
  }));
  $$('[data-chip]').forEach((c) => c.addEventListener('click', () => {
    const on = !c.classList.contains('is-active');
    $$('[data-chip]').forEach((x) => x.classList.remove('is-active'));
    c.classList.toggle('is-active', on);
  }));

  const dateInput = form.elements.date;
  const today = new Date();
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  dateInput.min = iso(today);
  dateInput.value = iso(today);

  const prefill = (text) => {
    const c = form.elements.comment;
    c.value = text;
    c.dispatchEvent(new Event('input'));
  };
  $$('[data-prefill]').forEach((a) => a.addEventListener('click', () => { if (a.dataset.prefill) prefill(a.dataset.prefill); }));

  $$('input', form).forEach((i) => i.addEventListener('input', () => i.closest('.field').classList.remove('is-error')));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form.elements;
    let ok = true;
    ['name', 'phone', 'date', 'time'].forEach((n) => {
      const valid = f[n].value.trim() !== '' && (n !== 'phone' || f[n].value.replace(/\D/g, '').length >= 10);
      f[n].closest('.field').classList.toggle('is-error', !valid);
      if (!valid) ok = false;
    });
    if (!ok) {
      $('#formHint').textContent = 'Пожалуйста, заполните имя, телефон, дату и время.';
      showToast('Проверьте поля формы');
      return;
    }
    const [y, m, d] = f.date.value.split('-');
    const occasion = $('[data-chip].is-active');
    const lines = [
      'Здравствуйте! Хочу забронировать столик в GRAS.',
      `Имя: ${f.name.value.trim()}`,
      `Телефон: ${f.phone.value.trim()}`,
      `Дата: ${d}.${m}.${y}`,
      `Время: ${f.time.value}`,
      `Гостей: ${guests}`
    ];
    if (occasion) lines.push(`Повод: ${occasion.textContent}`);
    if (f.comment.value.trim()) lines.push(`Пожелания: ${f.comment.value.trim()}`);
    window.open(waLink(lines.join('\n')), '_blank', 'noopener');
    $('#formHint').textContent = 'Открываем WhatsApp — отправьте сообщение, и мы подтвердим бронь.';
    showToast('Спасибо! Ждём вас в GRAS ☕');
  });

  /* ---------- Карта 2ГИС (ленивая загрузка) ---------- */
  const map = $('#map');
  const mapSrc = 'https://widgets.2gis.com/widget?type=firmsonmap&options=' + encodeURIComponent(JSON.stringify({
    pos: { lat: 44.835265, lon: 65.503172, zoom: 16 },
    opt: { city: 'kyzylorda' },
    org: '70000001091772694'
  }));
  const mapIO = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    const iframe = document.createElement('iframe');
    iframe.src = mapSrc;
    iframe.title = 'GRAS на карте 2ГИС — Толе би, 47А';
    iframe.loading = 'lazy';
    iframe.style.opacity = '0';
    iframe.style.transition = 'opacity .8s';
    iframe.addEventListener('load', () => { iframe.style.opacity = '1'; });
    map.appendChild(iframe);
    mapIO.disconnect();
  }, { rootMargin: '400px' });
  mapIO.observe(map);
})();
