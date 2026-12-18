/* =========================================================
   I18N — строки интерфейса + выбор поля по языку (title_ru / title_kk / title_en)
   ========================================================= */
(function (App) {
  const C = window.APP_CONFIG;
  const { store } = App.utils;

  const DICT = {
    ru: {
      back: 'Назад', up: 'Наверх', cart: 'Корзина', close: 'Закрыть',
      search: 'Поиск или «хочу что-то лёгкое»', aiPickBtn: 'Подобрать с ИИ', aiPickHint: 'Опишите словами, чего хочется — ИИ предложит блюда из меню', aiLoading: 'Подбираю блюда…', aiNote: 'Подбирает ИИ и может ошибаться. Об аллергиях уточните у официанта.', aiEmpty: 'Не получилось подобрать. Попробуйте описать по-другому.', aiError: 'ИИ сейчас недоступен — воспользуйтесь обычным поиском.', aiTitle: 'Подборка для вас', aiFocusHint: 'Напишите, чего хочется, и нажмите «✨ Подобрать с ИИ»', aiPressHint: 'Нажмите — ИИ подберёт блюда по вашему запросу', aiTry: 'Например:', aiExamples: ['компания: 2 мужчин, девушка и ребёнок', 'что-то к пиву', 'лёгкое без мяса', 'сладкое к кофе'], aiSetTitle: 'Подборка на компанию', aiSetTotal: 'Всего {n} поз.', aiSetAll: 'Добавить всё в корзину', aiSetAdded: 'Добавлено в корзину: {n}', aiSetDone: '✓ Всё в корзине', notFound: 'Ничего не нашлось. Попробуйте другое название.',
      cartTitle: 'Ваш заказ', total: 'Итого', positions: 'Позиций', subtotal: 'Сумма', serviceFee: 'Обслуживание {p}%',
      modSize: 'Размер', modReq: 'Обязательно', modOne: 'Один на выбор', modMany: 'Можно несколько', modPick: 'Выберите обязательные пункты', withChoice: 'с выбором',
      qrTitle: 'QR для официанта', qrText: 'Официант наводит камеру — ваш заказ сразу у него в телефоне, искать блюда не нужно', guestHint: 'Отсканировано у гостя', guestTitle: 'Заказ гостя', guestTake: 'Взять в мою корзину', guestClose: 'Закрыть', guestAdded: 'Заказ гостя в вашей корзине', guestMissing: 'Не найдено в меню: {n} — меню могло измениться', guestNote: 'Цены — по текущему меню.',
      showWaiter: 'Показать официанту', waiterTitle: 'Мой заказ', waiterHint: 'Покажите этот экран официанту', waiterDone: 'Готово', waiterEdit: 'Изменить', waiterThanks: 'Приятного аппетита!', recAdded: 'Добавлено', waiterNote: 'Это черновик — заказ принимает официант.',
      order: 'Заказать', addToOrder: 'Добавить к заказу?',
      emptyCart: 'В заказе пока пусто', toMenu: 'Открыть меню',
      viewDish: 'Посмотреть блюдо', promoDish: 'Вот это блюдо', added: 'Добавлено в заказ',
      more: 'Подробнее', addWithPrice: 'Добавить', pairsWith: 'С этим берут', tipTap: 'Нажмите на блюдо — откроются фото и полное описание', tipOk: 'Понятно', chooseLang: 'Язык меню', photoNote: 'Внешний вид блюда может отличаться от фото',  arBtn: 'На столе', arPlace: 'Поставить на стол', arHint: 'Нажмите «Поставить на стол» и наведите камеру на стол — блюдо появится в натуральную величину.', arLoading: 'Загружаю…', arError: 'Не получилось загрузить. Проверьте интернет.', arNoAr: 'AR откроется на телефоне — здесь можно покрутить блюдо.', spinHint: 'Потяните, чтобы повернуть', lunchTitle: 'Бизнес-ланч', lunchToday: 'Сегодня', lunchTomorrow: 'Завтра', lunchOn: 'В {day}', lunchLive: 'Идёт до {to}', lunchSoon: 'С {from}', lunchWeek: 'Меню на неделю', lunchDaysFull: ['воскресенье','понедельник','вторник','среду','четверг','пятницу','субботу'], lunchDaysTab: ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'],
      chooseVariant: 'Выберите вариант', byDefault: 'По умолчанию', from: 'от', lzLoading: 'Фото загружается…', hitsTitle: 'Хиты', hitsSub: 'чаще всего заказывают',
      remove: 'Удалить', orderSent: 'Заказ отправлен', orderFailed: 'Заказ не отправлен. Проверьте интернет и нажмите ещё раз.',
      orderMsgTitle: 'Новый заказ', loadError: 'Меню не загрузилось. Проверьте интернет.', retry: 'Повторить',
      noticeAgree: 'Согласен(-на)', closedNow: 'Часы работы с {from} - {to}',
      copyOrderFallback: 'Не открылся WhatsApp? Скопировать заказ',
      orderCopied: 'Заказ скопирован — отправьте его на {phone}',
      orderCopiedNoPhone: 'Заказ скопирован',
      copyFailed: 'Не получилось скопировать'
    },
    kk: {
      back: 'Артқа', up: 'Жоғары', cart: 'Себет', close: 'Жабу',
      search: 'Іздеу немесе «жеңіл бірдеңе»', aiPickBtn: 'ЖИ арқылы таңдау', aiPickHint: 'Не қалайтыныңызды жазыңыз — ЖИ мәзірден тағам ұсынады', aiLoading: 'Тағамдарды таңдап жатырмын…', aiNote: 'ЖИ таңдайды және қателесуі мүмкін. Аллергия туралы даяшыдан сұраңыз.', aiEmpty: 'Таңдау мүмкін болмады. Басқаша сипаттап көріңіз.', aiError: 'ЖИ қазір қолжетімсіз — кәдімгі іздеуді пайдаланыңыз.', aiTitle: 'Сізге арналған таңдау', aiFocusHint: 'Не қалайтыныңызды жазып, «✨ ЖИ арқылы таңдау» батырмасын басыңыз', aiPressHint: 'Басыңыз — ЖИ сұранысыңыз бойынша тағам таңдайды', aiTry: 'Мысалы:', aiExamples: ['компания: 2 ер адам, қыз және бала', 'сыраға бірдеңе', 'етсіз жеңіл тағам', 'кофеге тәтті'], aiSetTitle: 'Компанияға таңдау', aiSetTotal: 'Барлығы {n} позиция', aiSetAll: 'Барлығын себетке қосу', aiSetAdded: 'Себетке қосылды: {n}', aiSetDone: '✓ Барлығы себетте', notFound: 'Ештеңе табылмады. Басқа атауды жазып көріңіз.',
      cartTitle: 'Сіздің тапсырысыңыз', total: 'Барлығы', positions: 'Позиция', subtotal: 'Сомасы', serviceFee: 'Қызмет көрсету {p}%',
      modSize: 'Өлшемі', modReq: 'Міндетті', modOne: 'Біреуін таңдаңыз', modMany: 'Бірнешеуін таңдауға болады', modPick: 'Міндетті тармақтарды таңдаңыз', withChoice: 'таңдаумен',
      qrTitle: 'Даяшыға арналған QR', qrText: 'Даяшы камераны бағыттайды — тапсырысыңыз бірден оның телефонында', guestHint: 'Қонақтан сканерленді', guestTitle: 'Қонақтың тапсырысы', guestTake: 'Менің себетіме алу', guestClose: 'Жабу', guestAdded: 'Қонақтың тапсырысы себетіңізде', guestMissing: 'Мәзірден табылмады: {n} — мәзір өзгерген болуы мүмкін', guestNote: 'Бағалар — қазіргі мәзір бойынша.',
      showWaiter: 'Даяшыға көрсету', waiterTitle: 'Менің тапсырысым', waiterHint: 'Бұл экранды даяшыға көрсетіңіз', waiterDone: 'Дайын', waiterEdit: 'Өзгерту', waiterThanks: 'Ас болсын!', recAdded: 'Қосылды', waiterNote: 'Бұл — жоба, тапсырысты даяшы қабылдайды.',
      order: 'Тапсырыс беру', addToOrder: 'Тапсырысқа қосасыз ба?',
      emptyCart: 'Тапсырыс әзірге бос', toMenu: 'Мәзірді ашу',
      viewDish: 'Тағамды көру', promoDish: 'Міне, осы тағам', added: 'Тапсырысқа қосылды',
      more: 'Толығырақ', addWithPrice: 'Қосу', pairsWith: 'Бұған қоса алады', tipTap: 'Тағамды басыңыз — фотосы мен толық сипаттамасы ашылады', tipOk: 'Түсінікті', chooseLang: 'Мәзір тілі', photoNote: 'Тағамның сыртқы түрі суреттен өзгеше болуы мүмкін',  arBtn: 'Үстелде', arPlace: 'Үстелге қою', arHint: '«Үстелге қою» батырмасын басып, камераны үстелге бағыттаңыз — тағам нақты өлшемінде пайда болады.', arLoading: 'Жүктелуде…', arError: 'Жүктелмеді. Интернетті тексеріңіз.', arNoAr: 'AR телефонда ашылады — мұнда тағамды айналдыруға болады.', spinHint: 'Айналдыру үшін тартыңыз', lunchTitle: 'Бизнес-ланч', lunchToday: 'Бүгін', lunchTomorrow: 'Ертең', lunchOn: '{day}', lunchLive: '{to} дейін', lunchSoon: '{from} бастап', lunchWeek: 'Апталық мәзір', lunchDaysFull: ['жексенбі','дүйсенбі','сейсенбі','сәрсенбі','бейсенбі','жұма','сенбі'], lunchDaysTab: ['Жс','Дс','Сс','Ср','Бс','Жм','Сб'],
      chooseVariant: 'Нұсқаны таңдаңыз', byDefault: 'Әдепкі', from: 'бастап', lzLoading: 'Фото жүктелуде…', hitsTitle: 'Хиттер', hitsSub: 'ең көп тапсырыс беретіні',
      remove: 'Жою', orderSent: 'Тапсырыс жіберілді', orderFailed: 'Тапсырыс жіберілмеді. Интернетті тексеріп, қайта басыңыз.',
      orderMsgTitle: 'Жаңа тапсырыс', loadError: 'Мәзір жүктелмеді. Интернетті тексеріңіз.', retry: 'Қайталау',
      noticeAgree: 'Келісемін', closedNow: 'Жұмыс уақыты: {from} - {to}',
      copyOrderFallback: 'WhatsApp ашылмады ма? Тапсырысты көшіру',
      orderCopied: 'Тапсырыс көшірілді — {phone} нөміріне жіберіңіз',
      orderCopiedNoPhone: 'Тапсырыс көшірілді',
      copyFailed: 'Көшіру сәтсіз аяқталды'
    },
    en: {
      back: 'Back', up: 'Back to top', cart: 'Cart', close: 'Close',
      search: 'Search or “something light”', aiPickBtn: 'Ask AI to pick', aiPickHint: 'Describe what you feel like — AI will suggest dishes from the menu', aiLoading: 'Picking dishes…', aiNote: 'Picked by AI and may be wrong. Ask your waiter about allergies.', aiEmpty: 'Couldn’t find a match. Try describing it differently.', aiError: 'AI is unavailable right now — please use the regular search.', aiTitle: 'Picked for you', aiFocusHint: 'Type what you feel like and tap “✨ Ask AI to pick”', aiPressHint: 'Tap — AI will pick dishes for your request', aiTry: 'For example:', aiExamples: ['2 men, a woman and a kid', 'snacks for beer', 'light, no meat', 'sweet with coffee'], aiSetTitle: 'Set for your group', aiSetTotal: '{n} items in total', aiSetAll: 'Add all to cart', aiSetAdded: 'Added to cart: {n}', aiSetDone: '✓ All in your cart', notFound: 'Nothing found. Try another name.',
      cartTitle: 'Your order', total: 'Total', positions: 'Items', subtotal: 'Subtotal', serviceFee: 'Service {p}%',
      modSize: 'Size', modReq: 'Required', modOne: 'Choose one', modMany: 'Choose any', modPick: 'Please choose the required options', withChoice: 'with options',
      qrTitle: 'QR for your waiter', qrText: 'Your waiter scans it — the order appears on their phone, no searching', guestHint: 'Scanned from a guest', guestTitle: 'Guest order', guestTake: 'Take to my cart', guestClose: 'Close', guestAdded: 'Guest order is in your cart', guestMissing: 'Not found in the menu: {n} — the menu may have changed', guestNote: 'Prices are from the current menu.',
      showWaiter: 'Show to waiter', waiterTitle: 'My order', waiterHint: 'Show this screen to your waiter', waiterDone: 'Done', waiterEdit: 'Edit', waiterThanks: 'Enjoy your meal!', recAdded: 'Added', waiterNote: 'This is a draft — your waiter places the order.',
      order: 'Place order', addToOrder: 'Add to your order?',
      emptyCart: 'Your order is empty', toMenu: 'Open menu',
      viewDish: 'View dish', promoDish: 'Here it is', added: 'Added to order',
      more: 'Details', addWithPrice: 'Add', pairsWith: 'Goes well with', tipTap: 'Tap a dish to see the photo and full description', tipOk: 'Got it', chooseLang: 'Menu language', photoNote: 'Actual dish may look different from the photo',  arBtn: 'On your table', arPlace: 'Place on table', arHint: 'Tap “Place on table” and point the camera at your table — the dish appears at real size.', arLoading: 'Loading…', arError: 'Could not load. Check your connection.', arNoAr: 'AR opens on a phone — here you can rotate the dish.', spinHint: 'Drag to rotate', lunchTitle: 'Business lunch', lunchToday: 'Today', lunchTomorrow: 'Tomorrow', lunchOn: 'On {day}', lunchLive: 'Until {to}', lunchSoon: 'From {from}', lunchWeek: 'This week', lunchDaysFull: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], lunchDaysTab: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
      chooseVariant: 'Choose an option', byDefault: 'Default', from: 'from', lzLoading: 'Loading photo…', hitsTitle: 'Hits', hitsSub: 'most ordered',
      remove: 'Remove', orderSent: 'Order sent', orderFailed: 'Order not sent. Check your connection and try again.',
      orderMsgTitle: 'New order', loadError: 'Menu failed to load. Check your connection.', retry: 'Retry',
      noticeAgree: 'I agree', closedNow: 'Opening hours: {from} - {to}',
      copyOrderFallback: "WhatsApp didn't open? Copy order",
      orderCopied: 'Order copied — send it to {phone}',
      orderCopiedNoPhone: 'Order copied',
      copyFailed: 'Could not copy'
    }
  };

  const SHORT = { ru: 'RU', kk: 'KZ', en: 'EN' };     // шапка меню
  const WELCOME = { ru: 'Рус', kk: 'Қаз', en: 'En' }; // главный экран
  const FULL = { ru: 'Русский', kk: 'Қазақша', en: 'English' };

  const listeners = [];
  let lang = store.get(C.LANG_KEY, C.DEFAULT_LANG);
  if (!C.LANGS.includes(lang)) lang = C.DEFAULT_LANG;
  document.documentElement.lang = lang;

  const I18n = {
    get lang() { return lang; },
    langs: C.LANGS, SHORT, WELCOME, FULL,

    set(next) {
      if (!C.LANGS.includes(next) || next === lang) return;
      lang = next;
      store.set(C.LANG_KEY, lang);
      document.documentElement.lang = lang;
      I18n.applyStatic();
      listeners.forEach((fn) => fn(lang));
    },

    /** Строка интерфейса */
    t(key) { return DICT[lang]?.[key] ?? DICT.ru[key] ?? key; },

    /** Поле данных на текущем языке с фолбэком на русский */
    f(obj, field) {
      if (!obj) return '';
      return obj[`${field}_${lang}`] || obj[`${field}_ru`] || obj[field] || '';
    },

    onChange(fn) { listeners.push(fn); },

    /** Статичные элементы с data-i18n / data-i18n-aria */
    applyStatic() {
      // «Фото загружается»: клош (крышка для блюда) с поднимающимся паром и подпись с бегущими точками.
      // Цвета — из темы заведения (акцент и приглушённый), поэтому картинку собираем здесь, а не в CSS.
      try {
        const cs = getComputedStyle(document.documentElement);
        const hex = (v, d) => /^#[0-9a-f]{3,8}$/i.test(String(v).trim()) ? String(v).trim() : d;
        const acc = hex(cs.getPropertyValue('--dark'), '#1c1c1e');
        const mut = hex(cs.getPropertyValue('--muted'), '#8a8a8f');
        const label = String(I18n.t('lzLoading')).replace(/[.…]+$/, '').replace(/[&<>"]/g, '');
        const steam = (x, d) => `<path d="M${x} 30c-3-3 3-6 0-9s3-6 0-9" fill="none" stroke="${acc}" stroke-width="2.2" stroke-linecap="round" opacity="0">` +
          `<animate attributeName="opacity" values="0;.75;0" dur="1.8s" begin="${d}s" repeatCount="indefinite"/>` +
          `<animateTransform attributeName="transform" type="translate" values="0 6;0 -4" dur="1.8s" begin="${d}s" repeatCount="indefinite"/></path>`;
        const dot = (d) => `<tspan fill-opacity=".2">.<animate attributeName="fill-opacity" values=".2;1;.2" dur="1.2s" begin="${d}s" repeatCount="indefinite"/></tspan>`;
        const w = 170, tx = 85;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="96" viewBox="0 0 ${w} 96">` +
          steam(tx - 9, 0) + steam(tx, .6) + steam(tx + 9, 1.2) +
          `<g fill="none" stroke="${acc}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">` +
            `<animateTransform attributeName="transform" type="translate" values="0 0;0 -1.5;0 0" dur="1.8s" repeatCount="indefinite"/>` +
            `<path d="M${tx - 22} 56a22 21 0 0 1 44 0z" fill="${acc}" fill-opacity=".08"/>` +
            `<path d="M${tx - 3} 33.5a3 3 0 1 1 6 0"/>` +
            `<path d="M${tx - 29} 60h58"/>` +
            `<path d="M${tx - 13} 47a14 13 0 0 1 8-8" stroke-opacity=".45"/>` +
          `</g>` +
          `<text x="${tx}" y="86" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif" font-size="12.5" font-weight="600" fill="${mut}">${label}${dot(0)}${dot(.2)}${dot(.4)}</text>` +
          `</svg>`;
        document.documentElement.style.setProperty('--lz-slow', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
      } catch { /* не страшно — останется блик */ }
      document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = I18n.t(el.dataset.i18n); });
      document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', I18n.t(el.dataset.i18nAria)); });
      const input = document.getElementById('searchInput');
      if (input) input.placeholder = I18n.t('search');
    }
  };

  App.I18n = I18n;
})(window.App);
