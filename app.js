/* =========================================================
   APP — загрузка данных, hash-роутер, смена языка
   Маршруты:  #/  → Welcome   |   #/menu → Меню   |   #/cart → Корзина поверх меню
   (hash-роутинг работает на GitHub Pages без настройки 404)
   ========================================================= */
(function (App) {
  const { $, overlay } = App.utils;
  const I18n = App.I18n;

  const screens = { welcome: $('#welcome'), menu: $('#menu') };
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  let current = null;
  let previous = null;

  const parse = () => (location.hash.replace(/^#\/?/, '').split(/[?/]/)[0] || '');

  App.go = (hash) => App.utils.afterBack(() => {
    if (location.hash === hash || (hash === '#/' && !location.hash)) route();
    else location.hash = hash;
  });

  /** «Назад» внутри приложения: history.back(), если пришли из fallback-экрана, иначе прямой переход */
  App.back = (fallback) => {
    const target = fallback.replace(/^#\/?/, '').split(/[?/]/)[0] || '';
    if (previous === target) history.back();
    else location.replace(fallback);
  };

  function route() {
    let r = parse();
    // #/o/<код> — официант отсканировал QR из корзины гостя: показываем «Заказ гостя» поверх меню
    if (r === 'o') {
      const code = location.hash.replace(/^#\/?o\//, '');
      history.replaceState(null, '', location.pathname + location.search + '#/menu');
      try { sessionStorage.setItem('menu_lang_asked_v1', '1'); } catch { /* приватный режим */ } // официанту не показываем выбор языка
      App.skipNotice = true;
      r = 'menu';
      setTimeout(() => App.CartView.showGuestOrder(code), 0);
    }
    const next = ['menu', 'cart'].includes(r) ? r : '';
    if (App.Welcome && App.Welcome.setView) App.Welcome.setView(r === 'catalog' ? 'catalog' : 'home');
    const wasWelcome = current === '' || current === null;

    overlay.closeAll();
    screens.welcome.hidden = next !== '';
    screens.menu.hidden = next === '';
    themeMeta.setAttribute('content', next === '' ? '#0e0e10' : '#ffffff');

    if (next === 'cart') App.CartView.open(); else App.CartView.close();
    App.hit('/' + (next || 'welcome'));

    if (next !== '' && wasWelcome) {
      window.scrollTo(0, 0);
      if (App.pendingSection) {
        const sec = App.pendingSection;
        App.pendingSection = null;
        requestAnimationFrame(() => App.Menu.goToSection(sec));
      }
      if (App.pendingCategory) {
        const cat = App.pendingCategory;
        App.pendingCategory = null;
        requestAnimationFrame(() => App.Menu.goToCategory(cat));
      }
    }
    if (next === 'menu') App.Menu.onScroll();

    previous = current;
    current = next;
  }

  const VALID_PRESETS = ['modern', 'premium', 'friendly', 'bold'];

  /** Фон основного меню под заведение: свой цвет и/или картинка (на весь экран, узором или шапкой).
   *  Карточки блюд при этом ложатся на светлые плашки, а заголовки разделов подбирают цвет по фону. */
  function applyMenuBg(mb) {
    const el = document.documentElement, st = el.style;
    const color = mb && /^#[0-9a-f]{6}$/i.test(mb.color || '') ? mb.color : '';
    const image = mb && mb.image ? App.utils.safeUrl(mb.image) : '';
    if (!color && !image) {
      delete el.dataset.menuBg;
      ['--menu-bg-color', '--menu-bg-image', '--menu-bg-dim', '--menu-ink', '--menu-ink-muted'].forEach((k) => st.removeProperty(k));
      return;
    }
    el.dataset.menuBg = image ? (['tile', 'top'].includes(mb.mode) ? mb.mode : 'cover') : 'color';
    if (color) st.setProperty('--menu-bg-color', color); else st.removeProperty('--menu-bg-color');
    if (image) st.setProperty('--menu-bg-image', `url("${image.replace(/["\\]/g, '')}")`); else st.removeProperty('--menu-bg-image');
    const dim = Math.max(0, Math.min(80, Number(mb.dim) || 0));
    st.setProperty('--menu-bg-dim', String(dim / 100));
    // Цвет заголовков разделов: на тёмном фоне — белый; на картинке без затемнения — на плашке (см. CSS)
    let dark = false;
    if (color) {
      const n = parseInt(color.slice(1), 16), lum = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
      dark = lum < 0.55;
    }
    if (image && dim >= 35) dark = true;
    // Цвет текста прямо на фоне — от яркости фона, а не от палитры (тёмная палитра на светлом фоне иначе пропадает)
    st.setProperty('--menu-ink', dark ? '#ffffff' : '#1c1c1e');
    st.setProperty('--menu-ink-muted', dark ? 'rgba(255,255,255,.78)' : 'rgba(28,28,30,.62)');
    el.dataset.menuInk = dark ? 'light' : 'dark';
  }

  /** Пресет оформления (цвет/шрифт/скругления) + опциональный акцентный цвет клиента */
  function applyTheme(s) {
    // Новый движок тем (дизайн из конструктора): цвета, шрифты, форма, стиль категорий и карточек
    let design = s.design;
    if (typeof design === 'string') { try { design = JSON.parse(design); } catch { design = null; } }
    // Вид главного экрана можно выбрать и без конструктора тем (как у Типа Граф / как в KamiQR):
    // тогда остаётся прежнее оформление, меняется только первый экран
    const W = window.TMThemes && window.TMThemes.WELCOMES;
    document.documentElement.dataset.welcome = design && W && W[design.welcomeStyle] ? design.welcomeStyle : 'classic';
    applyMenuBg(design && design.menuBg);
    const hasTheme = design && typeof design === 'object' && (design.theme || design.style || design.palette || design.fonts);
    if (hasTheme && window.TMThemes) {
      const r = window.TMThemes.apply(design);
      s.itemLayout = r.layout;
      document.documentElement.dataset.welcomeBg = design.welcomeBg === 'color' ? 'color' : 'photo';
      // Без приветствия меню открывается сразу
      if (design.welcome === false && (!location.hash || location.hash === '#/' || location.hash === '#')) location.replace('#/menu');
      return;
    }
    // Тема конструктора была (например, в живом превью студии) — снимаем её переменные, возвращаем пресет
    const rs = document.documentElement.style;
    ['--bg', '--text', '--muted', '--muted-2', '--surface', '--surface-2', '--line', '--panel', '--font', '--font-display', '--display-weight', '--display-case', '--display-track', '--display-style']
      .forEach((k) => rs.removeProperty(k));
    ['design', 'mode', 'style', 'palette'].forEach((k) => delete document.documentElement.dataset[k]);
    const preset = VALID_PRESETS.includes(s.theme) ? s.theme : 'modern';
    document.documentElement.dataset.preset = preset;
    if (window.TMThemes) TMThemes.ensureFonts(document, null, preset);

    const accent = String((design && design.accent) || s.accentColor || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(accent)) document.documentElement.style.setProperty('--dark', accent);
    else document.documentElement.style.removeProperty('--dark');

    // Выбор языка: стиль (card / dark / sheet) и свой цвет карточки; цвет текста — по яркости фона
    const root = document.documentElement;
    root.dataset.langStyle = ['card', 'dark', 'sheet'].includes(s.langStyle) ? s.langStyle : 'card';
    const lc = String(s.langColor || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(lc)) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(lc.slice(i, i + 2), 16) / 255);
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const dark = lum < 0.55;
      root.style.setProperty('--lang-bg', lc);
      root.style.setProperty('--lang-fg', dark ? '#f6efe4' : '#1c1c1e');
      root.style.setProperty('--lang-check', dark ? '#e9c98f' : 'var(--dark)');
    } else ['--lang-bg', '--lang-fg', '--lang-check'].forEach((v) => root.style.removeProperty(v));
  }

  /* Живое превью в конструкторе демо: страница меню в iframe получает дизайн и название
     от конструктора (того же сайта) и сразу перерисовывается. Работает только с ?preview=1. */
  const isPreview = /[?&]preview=1/.test(location.search);
  if (isPreview) {
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || !e.data || e.data.type !== 'tm-design' || !App.data) return;
      const s = App.data.settings;
      s.design = e.data.design;
      if (e.data.name) s.name = e.data.name;
      if ('logo' in e.data) { s.logoHeader = e.data.logo || ''; s.logoWelcome = e.data.logo || ''; }
      if (e.data.blocks) {
        App.data.promos = e.data.blocks.promos === false ? [] : (App.data._promos || App.data.promos);
        s.lunch = e.data.blocks.lunch === false ? null : (App.data._lunch || s.lunch);
      }
      applyData(App.data);
      if (e.data.screen && location.hash !== e.data.screen) location.hash = e.data.screen;
    });
  }

  function applyData(data) {
    if (data._promos === undefined) { data._promos = data.promos; data._lunch = data.settings.lunch; }
    App.data = data;
    if (data.settings.name) document.title = data.settings.name;
    applyTheme(data.settings);
    App.Cart.setMenu(data.menuItems);
    App.Welcome.render(data);
    App.Menu.render(data);
    App.CartView.render();
    if (data.settings.demo && App.Demo) App.Demo.show(data.settings.demo, data.settings.name, !!data.settings.example);
    if (data.settings.billing && App.Demo && App.Demo.billing) App.Demo.billing(data.settings.billing, data.settings.name);
  }

  function showError(err) {
    console.error(err);
    const box = $('.loader__error');
    $('.loader__spinner').hidden = true;
    box.hidden = false;
    box.innerHTML = `${I18n.t('loadError')}<br><button type="button">${I18n.t('retry')}</button>`;
    box.querySelector('button').onclick = () => location.reload();
  }

  async function init() {
    I18n.applyStatic();
    // Превью конструктора и демо: на телефоне фоновый iframe иногда теряет первый запрос — пробуем ещё раз
    const tries = (isPreview || /^\/demo\//.test(location.pathname)) ? 4 : 1;
    let lastErr = null;
    for (let k = 0; k < tries; k++) {
      try {
        const data = await App.API.load((fresh) => applyData(fresh)); // фоновое обновление
        applyData(data);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        if (k < tries - 1) await new Promise((r) => setTimeout(r, 1200 * (k + 1)));
      }
    }
    if (lastErr) { showError(lastErr); return; }

    I18n.onChange(() => {
      const y = window.scrollY;
      applyData(App.data);
      window.scrollTo(0, y);
    });

    window.addEventListener('hashchange', route);
    route();
    $('#loader').classList.add('is-done');
  }

  init();
})(window.App);
