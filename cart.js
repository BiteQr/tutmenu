/* =========================================================
   CART — состояние корзины (localStorage)
   Строка корзины: key = "<itemId>::<variantIndex>[::<выбор>]", variantIndex = -1 если вариаций нет.
   Выбор (модификаторы) — строка «группа.вариант» через запятую: "0.1,1.0" = в группе 0 второй вариант, в группе 1 первый.
   ========================================================= */
(function (App) {
  const C = window.APP_CONFIG;
  const { store } = App.utils;

  let state = store.get(C.CART_KEY, {}) || {};
  let index = new Map();          // id → блюдо
  const subs = [];

  const keyOf = (id, v, m) => (m ? `${id}::${v}::${m}` : `${id}::${v}`);
  const tr = (o, k) => { const L = document.documentElement.lang; return (L === 'kk' && o[k + '_kk']) || (L === 'en' && o[k + '_en']) || o[k] || ''; };

  /** Разобрать выбор "0.1,1.0" для блюда: что выбрано, доплата, все ли обязательные группы заполнены */
  function modsInfo(item, m) {
    const groups = (item && item.mods) || [];
    const pairs = String(m || '').split(',').filter(Boolean).map((x) => x.split('.').map(Number));
    const list = []; let delta = 0, ok = true;
    for (const [g, o] of pairs) {
      const opt = groups[g] && groups[g].o[o];
      if (!opt) { ok = false; continue; }
      list.push({ g, o, group: groups[g], opt, label: tr(opt, 'l'), p: opt.p || 0 }); delta += opt.p || 0;
    }
    groups.forEach((gr, gi) => {
      const n = list.filter((x) => x.g === gi).length;
      if ((gr.req && !n) || (!gr.multi && n > 1)) ok = false;
    });
    return { list, delta, ok };
  }
  /** Выбор «по умолчанию»: отмеченные заведением варианты; в обязательной группе без отметки — первый */
  function defaultMods(item) {
    const out = [];
    ((item && item.mods) || []).forEach((gr, gi) => {
      const def = gr.o.map((o, oi) => (o.d ? oi : -1)).filter((x) => x >= 0);
      const pick = gr.multi ? def : def.slice(0, 1);
      if (!pick.length && gr.req) pick.push(0);
      pick.forEach((oi) => out.push(gi + '.' + oi));
    });
    return out.join(',');
  }
  const normM = (m) => String(m || '').split(',').filter(Boolean).sort().join(',');

  function commit() {
    store.set(C.CART_KEY, state);
    subs.forEach((fn) => fn());
  }

  const Cart = {
    /** Привязать к актуальному меню и выкинуть удалённые/изменённые позиции */
    setMenu(items) {
      index = new Map(items.map((i) => [i.id, i]));
      Object.keys(state).forEach((k) => {
        const line = state[k];
        const item = index.get(line.id);
        const badVariant = item && line.v >= 0 && !item.variants[line.v];
        // меню поменялось: выбора, который гость сделал, больше нет — убираем строку, чтобы не заказать не то
        const badMods = item && line.m && !modsInfo(item, line.m).ok;
        if (!item || badVariant || badMods || !(line.qty > 0)) delete state[k];
      });
      commit();
    },

    getItem: (id) => index.get(id),

    /** m — выбор модификаторов ("0.1,1.0"); не передали — берём выбор по умолчанию */
    add(id, v = -1, qty = 1, m) {
      const item = index.get(id);
      if (!item) return;
      if (m == null) m = defaultMods(item);
      m = normM(m);
      const k = keyOf(id, v, m);
      state[k] = state[k] ? { ...state[k], qty: state[k].qty + qty } : (m ? { id, v, qty, m } : { id, v, qty });
      commit();
    },
    modsInfo, defaultMods,

    inc(k) { if (state[k]) { state[k].qty += 1; commit(); } },

    dec(k) {
      if (!state[k]) return;
      state[k].qty -= 1;
      if (state[k].qty <= 0) delete state[k];
      commit();
    },

    remove(k) { delete state[k]; commit(); },

    clear() { state = {}; commit(); },

    /** Строки корзины с данными блюда и ценой */
    lines() {
      return Object.entries(state).map(([key, l]) => {
        const item = index.get(l.id);
        if (!item) return null;
        const real = l.v >= 0 ? item.variants[l.v] : null;
        const mi = l.m ? modsInfo(item, l.m) : null;
        const price = (real ? real.price : item.price) + (mi ? mi.delta : 0);
        // variant — то, что показываем гостю и официанту: размер + выбранные варианты одной строкой
        const label = [real && real.label, ...(mi ? mi.list.map((x) => x.label + (x.p ? ` +${x.p} ₸` : '')) : [])].filter(Boolean).join(', ');
        const variant = real || label ? { label, price } : null;
        return { key, item, variant, v: l.v, m: l.m || '', qty: l.qty, price, sum: price * l.qty };
      }).filter(Boolean);
    },

    total() { return Cart.lines().reduce((s, l) => s + l.sum, 0); },
    /** Процент за обслуживание из настроек заведения (0 — нет) */
    feePct() { return Math.max(0, Math.min(50, Number(window.App?.data?.settings?.serviceFee) || 0)); },
    fee() { return Math.round(Cart.total() * Cart.feePct() / 100); },
    /** Итог к оплате: блюда + обслуживание */
    grand() { return Cart.total() + Cart.fee(); },
    count() { return Cart.lines().reduce((s, l) => s + l.qty, 0); },

    /** Сколько штук блюда (все вариации) в корзине */
    qtyOf(id) {
      return Object.values(state).reduce((s, l) => (l.id === id ? s + l.qty : s), 0);
    },

    subscribe(fn) { subs.push(fn); }
  };

  App.Cart = Cart;
})(window.App);
