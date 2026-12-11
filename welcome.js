/* =========================================================
   WELCOME SCREEN — фон (видео/фото), логотип, кнопки из JSON
   ========================================================= */
(function (App) {
  const { $, esc, safeUrl, lockScroll } = App.utils;
  const I18n = App.I18n;
  const root = $('#welcome');

  function renderBackground(s) {
    const imgEl = $('.welcome__img', root);
    const video = $('.welcome__video', root);

    if (s.bgImage) {
      imgEl.src = safeUrl(s.bgImage);
      imgEl.hidden = false;
      imgEl.onerror = () => { imgEl.hidden = true; };
    } else {
      imgEl.hidden = true;
    }

    const src = safeUrl(s.bgVideo);
    if (src && video.getAttribute('src') !== src) {
      video.src = src;
      if (s.bgImage) video.poster = safeUrl(s.bgImage);
      video.hidden = false;
      tryPlay();
    } else if (!src) {
      video.hidden = true;
    }
  }

  /** Запуск видео. Если браузер не дал (энергосбережение, фон) — показываем фото вместо видео */
  function tryPlay() {
    const video = $('.welcome__video', root);
    if (!video.getAttribute('src') || root.hidden) return;
    video.muted = true;                       // без звука браузеры разрешают автоплей
    video.hidden = false;
    const p = video.play();
    if (p && p.catch) p.catch(() => { video.hidden = true; });
  }

  // Телефон ставит видео на паузу, когда вкладка уходит в фон.
  // При возвращении на вкладку / из кэша / на главный экран — запускаем снова.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tryPlay(); });
  window.addEventListener('pageshow', tryPlay);
  window.addEventListener('focus', tryPlay);
  window.addEventListener('hashchange', () => setTimeout(tryPlay, 50));
  // Если автоплей заблокирован — видео стартует от первого касания экрана
  document.addEventListener('touchstart', tryPlay, { passive: true });

  function renderLogo(s) {
    const center = $('.welcome__center', root);
    // Вид бренда из конструктора: 'logo' — только логотип, 'logoname' — логотип и название, 'name' — только название.
    // Без настройки (как у Типа Граф) — прежнее поведение.
    const brand = (s.design && s.design.brand) || '';
    const logo = brand === 'name' ? '' : (s.logoWelcome || s.logo);
    center.classList.toggle('brand-logo', brand === 'logo' && !!logo);
    center.classList.toggle('brand-both', brand === 'logoname' && !!logo);
    const old = $('.welcome__name', center);
    if (old) old.remove();

    const imgEl = $('.welcome__logo', center);
    if (logo) {
      imgEl.src = safeUrl(logo);
      imgEl.alt = s.name || '';
      imgEl.hidden = false;
    } else {
      imgEl.hidden = true;
    }
    // Название есть всегда; в основном дизайне при логотипе оно скрыто (как раньше),
    // а в других видах приветствия (Таплинк, Постер…) показывается под логотипом
    center.classList.toggle('has-logo', !!logo);
    imgEl.insertAdjacentHTML('afterend', `<h1 class="welcome__name">${esc(s.name || '')}</h1>`);
    $('.welcome__tagline', center).textContent = I18n.f(s, 'tagline');
  }

  function renderLangs() {
    $('.welcome__langs', root).innerHTML = I18n.langs.map((l) =>
      `<button type="button" data-lang="${l}" class="${l === I18n.lang ? 'is-active' : ''}">${I18n.WELCOME[l]}</button>`
    ).join('');
  }

  /** href для кнопки по её типу */
  function hrefOf(b) {
    const url = String(b.url ?? '').trim();
    switch (b.type) {
      case 'menu': return '#/menu';
      case 'text': return '#';
      case 'feedback': return '#';
      case 'tel': return 'tel:' + url.replace(/^tel:/i, '').replace(/[^\d+]/g, '');
      default: return safeUrl(url) || '#';
    }
  }

  function renderButtons(buttons) {
    buttons = buttons.filter((b) => b.type !== 'label'); // подписи групп — только в виде «как KamiQR»
    // Если «половинчатых» кнопок нечётное число — последняя растягивается на всю ширину
    const half = buttons.filter((b) => !['primary', 'wide', 'text'].includes(b.style));
    const lastHalf = half.length % 2 ? half[half.length - 1] : null;

    $('.welcome__buttons', root).innerHTML = buttons.map((b) => {
      const style = ['primary', 'wide', 'text'].includes(b.style) ? b.style : (b === lastHalf ? 'wide' : 'outline');
      const external = b.type === 'link' && /^https?:/i.test(b.url || '');
      const attrs = [
        `class="wbtn wbtn--${style}"`,
        `href="${esc(hrefOf(b))}"`,
        external ? 'target="_blank" rel="noopener"' : '',
        b.type === 'menu' && b.url ? `data-open-cat="${esc(b.url)}"` : '',
        b.type === 'text' ? `data-text-btn="${esc(b.id)}"` : '',
        b.type === 'feedback' ? 'data-review' : ''
      ].join(' ');
      return `<a ${attrs}>${esc(I18n.f(b, 'title'))}</a>`;
    }).join('');
  }

  /** Всплывающее уведомление с кнопкой «Согласен(-на)» (например «Обслуживание +10%»).
   *  Показывается КАЖДЫЙ раз, когда страница загружена/обновлена и гость попадает на экран
   *  меню — неважно, по кнопке, по категории или сразу по ссылке на #/menu. В рамках одной
   *  загрузки страницы — один раз (вернулся на главную и снова в меню — не дёргаем повторно).
   *  Вызывается из menu.js, когда экран меню становится видимым. Пустой текст — не показываем. */
  let noticeShownThisLoad = false;
  function maybeShowNotice() {
    if (noticeShownThisLoad) return;
    if (document.querySelector('.notice-overlay')) return; // уже показан — не задваиваем
    if (!App.data || !App.data.settings) return;

    const text = I18n.f(App.data.settings, 'notice');
    if (!text) return;
    noticeShownThisLoad = true;

    const el = document.createElement('div');
    el.className = 'notice-overlay';
    el.innerHTML = `
      <div class="overlay__panel">
        <div class="promo-full__body">
          <p class="notice__text">${esc(text)}</p>
          <button type="button" class="notice-overlay__btn" data-notice-agree>${esc(I18n.t('noticeAgree'))}</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-open'));
    const agree = () => { if (!el.isConnected) return; el.remove(); lockScroll('notice', false); };
    lockScroll('notice', true, agree);
    el.querySelector('[data-notice-agree]').onclick = agree;
  }

  /** Сейчас в рабочих часах заведения (по часам гостя — считаем, что гость в том же городе) */
  function isOpenNow(from, to) {
    if (!from || !to) return true; // часы не заданы — фичу не показываем вообще
    const [fh, fm] = from.split(':').map(Number);
    const [th, tm] = to.split(':').map(Number);
    if ([fh, fm, th, tm].some((n) => Number.isNaN(n))) return true; // на случай кривого ввода — лучше ничего не показать, чем наврать
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    const start = fh * 60 + fm, end = th * 60 + tm;
    if (start === end) return true; // круглосуточно
    return start < end ? (cur >= start && cur < end) : (cur >= start || cur < end); // учитываем работу за полночь
  }

  function renderHours(s) {
    const center = $('.welcome__center', root);
    const old = $('.welcome__hours', center);
    if (old) old.remove();
    if (isOpenNow(s.hoursFrom, s.hoursTo)) return;
    const el = document.createElement('p');
    el.className = 'welcome__hours';
    el.textContent = I18n.t('closedNow').replace('{from}', s.hoursFrom).replace('{to}', s.hoursTo);
    $('.welcome__tagline', center).insertAdjacentElement('afterend', el);
  }

  /* ---------- Вид «как KamiQR»: фото сверху, логотип в углу, название слева,
     категории плитками с фото, страницы и ссылки строками, внизу адрес / часы / контакты ---------- */
  const ICON = {
    link: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
    page: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
    tel: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    card: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.6-1.4 1.7-2 3-2s2.4.6 3 2M14 10h4M14 13h3"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="26" height="26"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M12 10.5v6M12 7.2v.1" stroke="var(--kami-card, #fff)" stroke-width="2.4" stroke-linecap="round"/></svg>',
    insta: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/></svg>',
    wa: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.7-.1 1.3z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M16.5 3c.3 2.2 1.6 3.6 3.8 3.8v3a7 7 0 0 1-3.8-1.2v6.2A5.8 5.8 0 1 1 10.7 9v3.1a2.8 2.8 0 1 0 2.8 2.8V3z"/></svg>'
  };
  const KAMI_T = {
    ru: { address: 'Адрес заведения', hours: 'Режим работы', contacts: 'Контакты' },
    kk: { address: 'Мекенжай', hours: 'Жұмыс уақыты', contacts: 'Байланыс' },
    en: { address: 'Address', hours: 'Opening hours', contacts: 'Contacts' }
  };

  function renderKami(data) {
    let box = $('.kami', root);
    const s = data.settings;
    if (document.documentElement.dataset.welcome !== 'kami') { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.className = 'kami'; root.appendChild(box); }
    const L = I18n.lang, T = KAMI_T[L] || KAMI_T.ru;
    const info = (s.design && s.design.info) || {};
    const loc = (k) => info[k + '_' + L] || info[k + '_ru'] || info[k + '_kk'] || '';
    const cats = new Map((data.categories || []).map((c) => [String(c.id), c]));
    const tiles = [], cards = [];
    let rows = null, prev = '';
    const push = (html, type) => {
      // Новая карточка: перед подписью группы и когда страницы сменяются ссылками — как у них
      if (!rows || type === 'label' || (prev === 'text' && type !== 'text')) { rows = []; cards.push(rows); }
      rows.push(html); prev = type;
    };
    data.buttons.forEach((b) => {
      if (b.type === 'menu') {
        const c = cats.get(String(b.url)) || null;
        const img = c && (c.thumb || c.image);
        const full = c && c.image ? esc(safeUrl(c.image)) : '';
        tiles.push(`<a class="kami__tile" href="#/menu" ${b.url ? `data-open-cat="${esc(b.url)}"` : ''}>
          ${img ? `<img src="${esc(safeUrl(img))}" alt="" loading="lazy" onerror="this.onerror=null;${full ? `this.src='${full}'` : 'this.remove()'}">` : ''}<span>${esc(I18n.f(b, 'title'))}</span></a>`);
        return;
      }
      if (b.type === 'label') { push(`<p class="kami__label">${esc(I18n.f(b, 'title'))}</p>`, 'label'); return; }
      const external = b.type === 'link' && /^https?:/i.test(b.url || '');
      push(`<a class="kami__row" href="${esc(hrefOf(b))}" ${external ? 'target="_blank" rel="noopener"' : ''} ${b.type === 'text' ? `data-text-btn="${esc(b.id)}"` : ''} ${b.type === 'feedback' ? 'data-review' : ''}>
        <i>${b.type === 'tel' ? ICON.tel : b.type === 'text' ? ICON.page : b.type === 'feedback' ? ICON.star : ICON.link}</i><span>${esc(I18n.f(b, 'title'))}</span><b>${ICON.arrow}</b></a>`, b.type);
    });
    // Плиток нет (кнопки ещё не настроены) — показываем сами категории меню
    if (!tiles.length) (data.categories || []).forEach((c) => tiles.push(`<a class="kami__tile" href="#/menu" data-open-cat="${esc(c.id)}">
      ${c.thumb || c.image ? `<img src="${esc(safeUrl(c.thumb || c.image))}" alt="" loading="lazy">` : ''}<span>${esc(I18n.f(c, 'title'))}</span></a>`));
    const phone = String(info.phone || '').replace(/[^\d+]/g, '');
    const wa = String(s.whatsapp || '').replace(/\D/g, '');
    const sched = loc('schedule') || (s.hoursFrom && s.hoursTo ? `${s.hoursFrom} – ${s.hoursTo}` : '');
    const infoRows = [
      loc('address') && `<div class="kami__info"><i>${ICON.pin}</i><div><b>${T.address}</b><span>${esc(loc('address'))}</span></div></div>`,
      sched && `<div class="kami__info"><i>${ICON.clock}</i><div><b>${T.hours}</b><span>${esc(sched)}</span></div></div>`,
      phone && `<a class="kami__info" href="tel:${esc(phone)}"><i>${ICON.card}</i><div><b>${T.contacts}</b><span>${esc(info.phone)}</span></div></a>`
    ].filter(Boolean);
    const social = [
      info.instagram && `<a class="kami__chip" href="${esc(safeUrl(info.instagram))}" target="_blank" rel="noopener"><i>${ICON.insta}</i>Instagram</a>`,
      wa && `<a class="kami__chip" href="https://wa.me/${wa}" target="_blank" rel="noopener"><i>${ICON.wa}</i>WhatsApp</a>`,
      info.tiktok && `<a class="kami__chip" href="${esc(safeUrl(info.tiktok))}" target="_blank" rel="noopener"><i>${ICON.tiktok}</i>TikTok</a>`
    ].filter(Boolean);
    const logo = s.logoWelcome || s.logoHeader || s.logo;
    const tagline = I18n.f(s, 'tagline');
    const closed = !isOpenNow(s.hoursFrom, s.hoursTo);
    box.innerHTML = `
      <div class="kami__hero">${s.bgImage ? `<img src="${esc(safeUrl(s.bgImage))}" alt="">` : ''}
        ${logo ? `<div class="kami__logo"><img src="${esc(safeUrl(logo))}" alt="${esc(s.name || '')}"></div>` : ''}
        ${I18n.langs.length > 1 ? `<div class="kami__langs">${I18n.langs.map((l) => `<button type="button" data-lang="${l}" class="${l === L ? 'is-active' : ''}">${esc(I18n.SHORT[l] || l.toUpperCase())}</button>`).join('')}</div>` : ''}
      </div>
      <div class="kami__head">
        <div><h1>${esc(s.name || '')}</h1>${tagline ? `<p>${esc(tagline)}</p>` : ''}
          ${closed ? `<p class="kami__closed">${esc(I18n.t('closedNow').replace('{from}', s.hoursFrom).replace('{to}', s.hoursTo))}</p>` : ''}</div>
        ${infoRows.length ? `<button type="button" class="kami__i" data-kami-info aria-label="${T.contacts}">${ICON.info}</button>` : ''}
      </div>
      ${tiles.length ? `<section class="kami__card kami__tiles">${tiles.join('')}</section>` : ''}
      ${cards.map((r) => `<section class="kami__card kami__rows">${r.join('')}</section>`).join('')}
      ${infoRows.length || social.length ? `<section class="kami__card kami__about" id="kamiInfo">${infoRows.join('')}${social.length ? `<div class="kami__chips">${social.join('')}</div>` : ''}</section>` : ''}`;
  }

  /* ---------- Вид «Витрина»: большое фото с названием поверх, статус «Открыто до …»,
     быстрые действия кружками, категории крупными карточками 2 в ряд, остальное — компактным списком ---------- */
  const VT = {
    ru: { open: 'Открыто до {t}', closed: 'Закрыто · откроемся в {t}', call: 'Позвонить', route: 'Маршрут', menu: 'Меню', more: 'Ещё' },
    kk: { open: '{t} дейін ашық', closed: 'Жабық · {t} ашыламыз', call: 'Қоңырау', route: 'Бағыт', menu: 'Мәзір', more: 'Тағы' },
    en: { open: 'Open until {t}', closed: 'Closed · opens at {t}', call: 'Call', route: 'Directions', menu: 'Menu', more: 'More' }
  };
  function renderVitrina(data) {
    let box = $('.vitrina', root);
    const s = data.settings;
    if (document.documentElement.dataset.welcome !== 'vitrina') { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.className = 'vitrina'; root.appendChild(box); }
    const L = I18n.lang, V = VT[L] || VT.ru, T = KAMI_T[L] || KAMI_T.ru;
    const info = (s.design && s.design.info) || {};
    const loc = (k) => info[k + '_' + L] || info[k + '_ru'] || info[k + '_kk'] || '';
    const cats = new Map((data.categories || []).map((c) => [String(c.id), c]));
    const card = (id, title, c) => {
      const img = c && (c.image || c.thumb);
      return `<a class="vit__cat" href="#/menu" ${id ? `data-open-cat="${esc(id)}"` : ''}>
        ${img ? `<img src="${esc(safeUrl(img))}" alt="" loading="lazy">` : ''}<span>${esc(title)}</span><b>${ICON.arrow}</b></a>`;
    };
    const tiles = [], rest = [];
    let route = '';
    data.buttons.forEach((b) => {
      if (b.type === 'menu') { tiles.push(card(b.url, I18n.f(b, 'title'), cats.get(String(b.url)))); return; }
      if (b.type === 'label') return;
      if (!route && b.type === 'link' && /2gis\.|yandex\.[a-z]+\/maps|google\.[a-z.]+\/maps|maps\.app\.goo/i.test(b.url || '')) { route = b.url; return; }
      const external = b.type === 'link' && /^https?:/i.test(b.url || '');
      rest.push(`<a class="vit__row" href="${esc(hrefOf(b))}" ${external ? 'target="_blank" rel="noopener"' : ''} ${b.type === 'text' ? `data-text-btn="${esc(b.id)}"` : ''} ${b.type === 'feedback' ? 'data-review' : ''}>
        <span>${esc(I18n.f(b, 'title'))}</span><b>${ICON.arrow}</b></a>`);
    });
    if (!tiles.length) (data.categories || []).forEach((c) => tiles.push(card(c.id, I18n.f(c, 'title'), c)));
    const phone = String(info.phone || '').replace(/[^\d+]/g, '');
    const wa = String(s.whatsapp || '').replace(/\D/g, '');
    const acts = [
      `<a class="vit__act" href="#/menu"><i>${ICON.page}</i><span>${V.menu}</span></a>`,
      phone && `<a class="vit__act" href="tel:${esc(phone)}"><i>${ICON.tel}</i><span>${V.call}</span></a>`,
      wa && `<a class="vit__act" href="https://wa.me/${wa}" target="_blank" rel="noopener"><i>${ICON.wa}</i><span>WhatsApp</span></a>`,
      route && `<a class="vit__act" href="${esc(safeUrl(route))}" target="_blank" rel="noopener"><i>${ICON.pin}</i><span>${V.route}</span></a>`,
      info.instagram && `<a class="vit__act" href="${esc(safeUrl(info.instagram))}" target="_blank" rel="noopener"><i>${ICON.insta}</i><span>Instagram</span></a>`,
      info.tiktok && `<a class="vit__act" href="${esc(safeUrl(info.tiktok))}" target="_blank" rel="noopener"><i>${ICON.tiktok}</i><span>TikTok</span></a>`
    ].filter(Boolean).slice(0, 5);
    const open = isOpenNow(s.hoursFrom, s.hoursTo);
    const status = s.hoursFrom && s.hoursTo ? `<p class="vit__status ${open ? 'is-open' : 'is-closed'}"><i></i>${esc((open ? V.open : V.closed).replace('{t}', open ? s.hoursTo : s.hoursFrom))}</p>` : '';
    const logo = s.logoWelcome || s.logoHeader || s.logo;
    const tagline = I18n.f(s, 'tagline');
    const foot = [loc('address'), loc('schedule')].filter(Boolean);
    box.innerHTML = `
      <header class="vit__hero">
        ${s.bgImage ? `<img class="vit__bg" src="${esc(safeUrl(s.bgImage))}" alt="">` : ''}
        <div class="vit__top">
          ${logo ? `<div class="vit__logo"><img src="${esc(safeUrl(logo))}" alt=""></div>` : '<span></span>'}
          ${I18n.langs.length > 1 ? `<div class="vit__langs">${I18n.langs.map((l) => `<button type="button" data-lang="${l}" class="${l === L ? 'is-active' : ''}">${esc(I18n.SHORT[l] || l.toUpperCase())}</button>`).join('')}</div>` : ''}
        </div>
        <div class="vit__title">${status}<h1>${esc(s.name || '')}</h1>${tagline ? `<p>${esc(tagline)}</p>` : ''}</div>
      </header>
      <nav class="vit__acts">${acts.join('')}</nav>
      ${tiles.length ? `<section class="vit__cats${tiles.length % 2 ? ' is-odd' : ''}">${tiles.join('')}</section>` : ''}
      ${rest.length ? `<section class="vit__list">${rest.join('')}</section>` : ''}
      ${foot.length ? `<footer class="vit__foot">${foot.map((t) => `<span>${esc(t)}</span>`).join('')}</footer>` : ''}`;
  }

  /* ---------- Отзыв гостя: звёзды + текст, уходит владельцу. Хорошую оценку предлагаем продублировать в 2ГИС ---------- */
  const RV = {
    ru: { title: 'Как вам у нас?', sub: 'Отзыв увидит только администрация — честно и без публикации', ph: 'Что понравилось или что улучшить?', name: 'Имя (необязательно)', phone: 'Телефон, если ждёте ответа', send: 'Отправить', thanks: 'Спасибо за отзыв!', thanksSub: 'Мы прочитаем каждое слово.', gis: 'Поделиться в 2ГИС', close: 'Закрыть', cta: 'Понравилось? Оставьте отзыв', ctaBtn: 'Оставить отзыв', err: 'Не отправилось, попробуйте ещё раз', pick: 'Поставьте оценку' },
    kk: { title: 'Бізде қалай болды?', sub: 'Пікірді тек әкімшілік көреді', ph: 'Не ұнады немесе нені жақсарту керек?', name: 'Аты (міндетті емес)', phone: 'Жауап күтсеңіз — телефон', send: 'Жіберу', thanks: 'Пікіріңізге рахмет!', thanksSub: 'Әр сөзін оқимыз.', gis: '2ГИС-те бөлісу', close: 'Жабу', cta: 'Ұнады ма? Пікір қалдырыңыз', ctaBtn: 'Пікір қалдыру', err: 'Жіберілмеді, қайталап көріңіз', pick: 'Баға қойыңыз' },
    en: { title: 'How was your visit?', sub: 'Only the management will see it', ph: 'What did you like or what can we improve?', name: 'Name (optional)', phone: 'Phone, if you expect a reply', send: 'Send', thanks: 'Thank you!', thanksSub: 'We read every word.', gis: 'Share on 2GIS', close: 'Close', cta: 'Enjoyed it? Leave a review', ctaBtn: 'Leave a review', err: 'Could not send, please try again', pick: 'Choose a rating' }
  };
  const rvT = (k) => (RV[I18n.lang] || RV.ru)[k];
  function openReview() {
    const gis = lastData && (lastData.buttons || []).find((b) => /2gis\./i.test(b.url || ''));
    const el = document.createElement('div');
    el.className = 'notice-overlay review-sheet';
    el.innerHTML = `<div class="overlay__panel"><div class="rv">
      <button type="button" class="rv__x" data-close aria-label="${rvT('close')}">✕</button>
      <h2 class="rv__title">${rvT('title')}</h2><p class="rv__sub">${rvT('sub')}</p>
      <div class="rv__stars" role="radiogroup">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" aria-label="${n}">★</button>`).join('')}</div>
      <textarea class="rv__text" maxlength="1500" rows="4" placeholder="${rvT('ph')}"></textarea>
      <input class="rv__in" type="text" maxlength="80" placeholder="${rvT('name')}" autocomplete="name">
      <input class="rv__in" type="tel" maxlength="20" placeholder="${rvT('phone')}" autocomplete="tel" inputmode="tel">
      <p class="rv__err" hidden></p>
      <button type="button" class="rv__send">${rvT('send')}</button>
    </div></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-open'));
    const close = () => { if (!el.isConnected) return; el.remove(); lockScroll('review', false); };
    lockScroll('review', true, close);
    let rating = 0;
    const stars = el.querySelectorAll('[data-star]');
    const paint = (n) => stars.forEach((s) => s.classList.toggle('is-on', Number(s.dataset.star) <= n));
    stars.forEach((s) => { s.onclick = () => { rating = Number(s.dataset.star); paint(rating); }; });
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) close(); });
    const err = el.querySelector('.rv__err'), send = el.querySelector('.rv__send');
    send.onclick = async () => {
      const text = el.querySelector('.rv__text').value.trim();
      if (!rating) { err.textContent = rvT('pick'); err.hidden = false; return; }
      send.disabled = true; err.hidden = true;
      const [nm, ph] = el.querySelectorAll('.rv__in');
      try {
        const r = await fetch('/api/review', { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ restaurantId: App.restaurantId, rating, text, name: nm.value, phone: ph.value, lang: I18n.lang }) });
        if (!r.ok) throw new Error();
        el.querySelector('.rv').innerHTML = `<button type="button" class="rv__x" data-close aria-label="${rvT('close')}">✕</button>
          <div class="rv__done">${'★'.repeat(rating)}</div><h2 class="rv__title">${rvT('thanks')}</h2><p class="rv__sub">${rvT('thanksSub')}</p>
          ${rating >= 4 && gis ? `<a class="rv__send rv__gis" href="${esc(safeUrl(gis.url))}" target="_blank" rel="noopener">${rvT('gis')}</a>` : ''}
          <button type="button" class="rv__send rv__ghost" data-close>${rvT('close')}</button>`;
      } catch { send.disabled = false; err.textContent = rvT('err'); err.hidden = false; }
    };
  }
  window.TMReview = { open: openReview };
  // Кнопка отзыва везде: на главном экране (любой вид) и внизу основного меню
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-review]');
    if (!b) return;
    e.preventDefault();
    openReview();
  });
  function renderReviewCta() {
    const box = document.getElementById('reviewCta');
    if (box) box.innerHTML = `<p>${rvT('cta')}</p><button type="button" class="review-cta__btn" data-review><span>★</span>${rvT('ctaBtn')}</button>`;
  }

  /** Кнопка-страница с текстом (например «Муссовые десерты»: как хранить, состав) */
  function openTextPage(b) {
    const el = document.createElement('div');
    el.className = 'notice-overlay text-page';
    el.innerHTML = `<div class="overlay__panel"><div class="promo-full__body">
      <h2 class="promo-full__title">${esc(I18n.f(b, 'title'))}</h2>
      <p class="promo-full__desc">${esc(b.url || '')}</p>
      <button type="button" class="notice-overlay__btn" data-close>OK</button></div></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-open'));
    const close = () => { if (!el.isConnected) return; el.remove(); lockScroll('textpage', false); };
    lockScroll('textpage', true, close);
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) close(); });
  }

  let lastData = null;
  function render(data) {
    lastData = data;
    const s = data.settings;
    renderBackground(s);
    renderLogo(s);
    renderLangs();
    renderHours(s);
    renderButtons(data.buttons);
    renderKami(data);
    renderVitrina(data);
    renderReviewCta();
  }

  // Делегирование событий
  root.addEventListener('click', (e) => {
    const langBtn = e.target.closest('[data-lang]');
    if (langBtn) { I18n.set(langBtn.dataset.lang); return; }

    const textBtn = e.target.closest('[data-text-btn]');
    if (textBtn && lastData) {
      e.preventDefault();
      const b = lastData.buttons.find((x) => String(x.id) === textBtn.dataset.textBtn);
      if (b) openTextPage(b);
      return;
    }
    if (e.target.closest('[data-kami-info]')) { const i = $('#kamiInfo', root); if (i) i.scrollIntoView({ behavior: 'smooth' }); return; }

    const catLink = e.target.closest('[data-open-cat]');
    if (catLink) App.pendingCategory = catLink.dataset.openCat; // меню откроется на этой категории
  });

  App.Welcome = { render, maybeShowNotice };
})(window.App);
