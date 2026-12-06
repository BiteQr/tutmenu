/* ---------- Мини-сайт Назгуль: tutmenu.kz/naz ----------
   /naz          — сайт (фото, услуги, запись через WhatsApp)
   /naz/admin    — её админка по паролю: фото, тексты, услуги, заявки, Telegram
   /naz/api/...  — данные сайта, заявки, вход и сохранение
   Содержимое — JSON в app_config (naz_site), фото — в R2 (naz/...), заявки — таблица naz_leads.
   Уведомления о заявках — тем же ботом tut.menu, в личный чат Назгуль (привязывается в админке). */

// Начальный пароль хранится только в виде хэша; после смены в админке берётся хэш из app_config
const PASS_SALT = 'naz-tutmenu-v1:';
const PASS_HASH_DEFAULT = '3608738e8b38ea20731bf0de65d687f35544b39dbf32dd9f9f3d811c4dc1eed5';
const SESSION_DAYS = 30;
const MAX_SITE_BYTES = 600 * 1024;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_BYTES = 80 * 1024 * 1024;

const DEFAULT_SITE = {
  name: 'Назгуль',
  role: 'Фотограф, SMM и маркетолог',
  slogan: 'Кадры, которые остаются',
  look: 'dark',
  city: 'Уральск',
  about: 'Снимаю людей и заведения, веду Instagram и помогаю бизнесу выглядеть так, чтобы к нему хотелось прийти.',
  hero: '',
  heroVideo: '',
  avatar: '',
  instagram: 'naz.tut',
  whatsapp: '77754829563',
  albums: [],
  reviews: [],
  services: [
    { title: 'Фотосессия', desc: 'Портрет, пара или заведение. Помогу с образом и локацией.', price: 'Цена по запросу' },
    { title: 'Ведение Instagram', desc: 'Съёмка, контент-план, сторис и Reels для вашего бизнеса.', price: 'Цена по запросу' },
    { title: 'Маркетинг для бизнеса', desc: 'Разберу ваш аккаунт и подскажу, как привести больше клиентов.', price: 'Цена по запросу' }
  ]
};

const enc = new TextEncoder();
async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function cookieOf(request, name) {
  const m = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : '';
}
const clip = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
const isFileUrl = (u) => u === '' || /^\/files\/naz\/[a-z0-9-]{36}\.(jpg|jpeg|png|webp)$/.test(u);
const isAudioUrl = (u) => u === '' || /^\/files\/naz\/[a-z0-9-]{36}\.(mp3|m4a|ogg|opus|wav|webm|aac)$/.test(u);
const isVideoUrl = (u) => u === '' || /^\/files\/naz\/[a-z0-9-]{36}\.(mp4|webm|mov)$/.test(u);

async function ensureTable(env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS naz_leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, name TEXT, phone TEXT,
    service TEXT, date TEXT, comment TEXT, status TEXT NOT NULL DEFAULT 'new')`).run();
}

async function loadSite(h, env) {
  const raw = await h.cfg(env, 'naz_site');
  if (!raw) return { ...DEFAULT_SITE };
  try { return { ...DEFAULT_SITE, ...JSON.parse(raw) }; } catch { return { ...DEFAULT_SITE }; }
}

/** Проверяем и чистим то, что прислала админка: только известные поля и только наши фото */
function cleanSite(b) {
  const s = {
    name: clip(b.name, 60) || DEFAULT_SITE.name,
    role: clip(b.role, 120),
    slogan: clip(b.slogan, 80),
    look: b.look === 'light' ? 'light' : 'dark',
    city: clip(b.city, 60),
    about: clip(b.about, 1200),
    hero: clip(b.hero, 120),
    heroVideo: clip(b.heroVideo, 120),
    avatar: clip(b.avatar, 120),
    instagram: clip(b.instagram, 40).replace(/^@/, '').replace(/[^a-zA-Z0-9._]/g, ''),
    whatsapp: clip(b.whatsapp, 20).replace(/\D/g, ''),
    albums: (Array.isArray(b.albums) ? b.albums : []).slice(0, 40).map((a) => {
      const photos = (Array.isArray(a && a.photos) ? a.photos : []).slice(0, 150)
        .map((g) => ({ src: clip(g && g.src, 120) })).filter((g) => g.src && isFileUrl(g.src));
      let cover = clip(a && a.cover, 120);
      if (!photos.some((g) => g.src === cover)) cover = photos.length ? photos[0].src : '';
      return { id: /^[a-z0-9]{6,12}$/.test(a && a.id) ? a.id : crypto.randomUUID().replace(/-/g, '').slice(0, 8),
        title: clip(a && a.title, 80), desc: clip(a && a.desc, 600), cover, photos };
    }).filter((a) => a.photos.length || a.title),
    reviews: (Array.isArray(b.reviews) ? b.reviews : []).slice(0, 40).map((r) => ({
      id: /^[a-z0-9]{6,12}$/.test(r && r.id) ? r.id : crypto.randomUUID().replace(/-/g, '').slice(0, 8),
      name: clip(r && r.name, 60), text: clip(r && r.text, 600),
      shot: isFileUrl(clip(r && r.shot, 120)) ? clip(r && r.shot, 120) : '',
      audio: isAudioUrl(clip(r && r.audio, 120)) ? clip(r && r.audio, 120) : '',
      dur: Math.max(0, Math.min(3600, Math.round(Number(r && r.dur) || 0))),
      peaks: (Array.isArray(r && r.peaks) ? r.peaks : []).slice(0, 64).map((v) => Math.max(0, Math.min(1, Math.round((Number(v) || 0) * 100) / 100)))
    })).filter((r) => r.shot || r.audio || r.text),
    services: (Array.isArray(b.services) ? b.services : []).slice(0, 20)
      .map((x) => ({ title: clip(x && x.title, 80), desc: clip(x && x.desc, 300), price: clip(x && x.price, 60) })).filter((x) => x.title)
  };
  if (!isFileUrl(s.hero)) s.hero = '';
  if (!isFileUrl(s.avatar)) s.avatar = '';
  if (!isVideoUrl(s.heroVideo)) s.heroVideo = '';
  if (s.whatsapp.startsWith('8') && s.whatsapp.length === 11) s.whatsapp = '7' + s.whatsapp.slice(1);
  return s;
}

/* ---------- сессии админки ---------- */
async function sessions(h, env) {
  try { return JSON.parse(await h.cfg(env, 'naz_sess') || '[]').filter((x) => x.exp > Date.now()); } catch { return []; }
}
async function isAdmin(h, env, request) {
  const t = cookieOf(request, 'naz_s');
  if (!t || t.length < 20) return false;
  const hash = await sha256(t);
  return (await sessions(h, env)).some((x) => x.h === hash);
}
function cookie(value, maxAge) {
  return `naz_s=${value}; Path=/naz; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

/* ---------- Telegram ---------- */
async function tgSend(h, env, text) {
  const { token } = await h.tgCreds(env);
  const chat = await h.cfg(env, 'naz_tg_chat');
  if (!token || !chat) return false;
  const r = await h.tgCall(token, 'sendMessage', { chat_id: chat, text, disable_web_page_preview: true });
  return !!(r && r.ok);
}

/* ---------- страницы ---------- */
const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function servePage(request, env, h, url, albumId) {
  const site = await loadSite(h, env);
  const album = albumId ? (site.albums || []).find((a) => a.id === albumId) : null;
  if (albumId && !album) return Response.redirect(url.origin + '/naz#works', 302);
  const asset = await env.ASSETS.fetch(new Request(new URL('/naz/index.html', url).toString()));
  let html = await asset.text();
  const data = JSON.stringify(site).replace(/</g, '\\u003c');
  const title = album ? `${album.title || 'Альбом'} — ${site.name}` : `${site.name} — ${site.role}${site.city ? ', ' + site.city : ''}`;
  const ogImg = album ? album.cover : site.hero;
  const og = ogImg ? `<meta property="og:image" content="${url.origin}${escHtml(ogImg)}">` : '';
  html = html
    .replace('<title>Назгуль</title>', `<title>${escHtml(title)}</title><meta property="og:title" content="${escHtml(title)}"><meta name="description" content="${escHtml(((album && album.desc) || site.about).slice(0, 160))}">${og}`)
    .replace('<!--NAZ_DATA-->', `<script>window.NAZ=${data};window.NAZ_ALBUM=${JSON.stringify(album ? album.id : '')}</script>`);
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
}

async function serveAdminPage(env, url) {
  const asset = await env.ASSETS.fetch(new Request(new URL('/naz/admin.html', url).toString()));
  const res = new Response(asset.body, asset);
  res.headers.set('cache-control', 'no-store');
  res.headers.set('x-robots-tag', 'noindex');
  return res;
}

/** Возвращает Response для адресов /naz..., иначе null */
export async function handleNaz(request, env, ctx, url, h) {
  const p = url.pathname;
  const method = request.method;
  if (!/^\/naz(\/|$)/.test(p)) return null;
  const { json } = h;

  if ((p === '/naz' || p === '/naz/') && (method === 'GET' || method === 'HEAD')) {
    if (p === '/naz/') return Response.redirect(url.origin + '/naz' + url.search, 301);
    return await servePage(request, env, h, url);
  }
  { const am = p.match(/^\/naz\/album\/([a-z0-9]{6,12})\/?$/);
    if (am && (method === 'GET' || method === 'HEAD')) return await servePage(request, env, h, url, am[1]); }
  if ((p === '/naz/admin' || p === '/naz/admin/') && (method === 'GET' || method === 'HEAD')) return await serveAdminPage(env, url);

  if (p === '/naz/api/site' && method === 'GET') return json(await loadSite(h, env));

  /* Заявка с сайта: сохраняем, шлём в Telegram, отвечаем ссылкой на WhatsApp */
  if (p === '/naz/api/lead' && method === 'POST') {
    if (await h.tooMany(request, 'nazlead', 8, 600)) return json({ error: 'slow_down', message: 'Слишком много заявок, попробуйте позже' }, { status: 429 });
    const b = await request.json().catch(() => ({}));
    if (clip(b.website, 50)) return json({ ok: true }); // ловушка для ботов
    const lead = { name: clip(b.name, 80), phone: clip(b.phone, 30), service: clip(b.service, 80), date: clip(b.date, 40), comment: clip(b.comment, 600) };
    if (!lead.name || lead.phone.replace(/\D/g, '').length < 10) return json({ error: 'bad_input', message: 'Укажите имя и номер телефона' }, { status: 400 });
    await ensureTable(env);
    await env.DB.prepare('INSERT INTO naz_leads (created_at, name, phone, service, date, comment) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
      .bind(new Date().toISOString(), lead.name, lead.phone, lead.service, lead.date, lead.comment).run();
    const digits = lead.phone.replace(/\D/g, '').replace(/^8(?=\d{10}$)/, '7');
    const text = ['📸 Новая заявка с сайта', '', `Имя: ${lead.name}`, `Телефон: +${digits}`, lead.service && `Услуга: ${lead.service}`,
      lead.date && `Дата: ${lead.date}`, lead.comment && `Комментарий: ${lead.comment}`, '', `WhatsApp клиента: https://wa.me/${digits}`].filter((x) => x !== false && x !== '').join('\n');
    ctx.waitUntil(tgSend(h, env, text).catch(() => {}));
    return json({ ok: true });
  }

  if (p === '/naz/api/login' && method === 'POST') {
    if (await h.tooMany(request, 'nazlogin', 10, 900)) return json({ error: 'slow_down', message: 'Слишком много попыток, подождите 15 минут' }, { status: 429 });
    const b = await request.json().catch(() => ({}));
    const want = (await h.cfg(env, 'naz_pass_hash')) || PASS_HASH_DEFAULT;
    if ((await sha256(PASS_SALT + String(b.password || ''))) !== want) return json({ error: 'bad_password', message: 'Неверный пароль' }, { status: 401 });
    const token = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, '');
    const list = (await sessions(h, env)).slice(-9);
    list.push({ h: await sha256(token), exp: Date.now() + SESSION_DAYS * 864e5 });
    await h.setCfg(env, 'naz_sess', JSON.stringify(list));
    return json({ ok: true }, { headers: { 'set-cookie': cookie(token, SESSION_DAYS * 86400) } });
  }
  if (p === '/naz/api/logout' && method === 'POST') {
    const t = cookieOf(request, 'naz_s');
    if (t) {
      const hash = await sha256(t);
      await h.setCfg(env, 'naz_sess', JSON.stringify((await sessions(h, env)).filter((x) => x.h !== hash)));
    }
    return json({ ok: true }, { headers: { 'set-cookie': cookie('', 0) } });
  }

  /* ---------- всё ниже — только после входа ---------- */
  if (!p.startsWith('/naz/api/admin')) return json({ error: 'not_found' }, { status: 404 });
  if (!(await isAdmin(h, env, request))) return json({ error: 'login', message: 'Войдите заново' }, { status: 401 });

  if (p === '/naz/api/admin' && method === 'GET') {
    await ensureTable(env);
    const leads = (await env.DB.prepare('SELECT * FROM naz_leads ORDER BY id DESC LIMIT 200').all()).results || [];
    const { token } = await h.tgCreds(env);
    return json({
      site: await loadSite(h, env), leads,
      tg: { bot: await h.cfg(env, 'tg_bot'), botReady: !!token, chatName: await h.cfg(env, 'naz_tg_name'), linked: !!(await h.cfg(env, 'naz_tg_chat')) }
    });
  }
  if (p === '/naz/api/admin/site' && method === 'PUT') {
    const raw = await request.text();
    if (raw.length > MAX_SITE_BYTES) return json({ error: 'too_large', message: 'Слишком много данных' }, { status: 413 });
    let b; try { b = JSON.parse(raw); } catch { return json({ error: 'bad_json' }, { status: 400 }); }
    const site = cleanSite(b);
    await h.setCfg(env, 'naz_site', JSON.stringify(site));
    return json({ ok: true, site });
  }
  if (p === '/naz/api/admin/upload' && method === 'POST') {
    const form = await request.formData();
    const file = form.get('file');
    if (!file || typeof file === 'string') return json({ error: 'no_file' }, { status: 400 });
    const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
      'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg', 'audio/opus': 'opus', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/webm': 'webm' };
    // Голосовые из WhatsApp часто приходят без типа — узнаём по расширению
    const byExt = { opus: 'audio/ogg', ogg: 'audio/ogg', m4a: 'audio/mp4', mp3: 'audio/mpeg', wav: 'audio/wav', aac: 'audio/aac' };
    const nameExt = String(file.name || '').split('.').pop().toLowerCase();
    const type = TYPES[file.type] ? file.type : (byExt[nameExt] || '');
    const ext = (type === 'audio/ogg' && nameExt === 'opus') ? 'opus' : TYPES[type];
    if (!ext) return json({ error: 'bad_type', message: 'Можно загружать фото, видео (MP4) или аудио (голосовые, MP3, M4A, OGG)' }, { status: 415 });
    const isVideo = /^video\//.test(type), isAudio = /^audio\//.test(type);
    const limit = isVideo ? MAX_VIDEO_BYTES : isAudio ? 25 * 1024 * 1024 : MAX_IMAGE_BYTES;
    if (file.size > limit) return json({ error: 'too_large', message: isVideo ? 'Видео больше 80 МБ, сократите или сожмите его' : isAudio ? 'Аудио больше 25 МБ' : 'Фото больше 15 МБ' }, { status: 413 });
    const key = `naz/${crypto.randomUUID()}.${ext}`;
    await env.BUCKET.put(key, file.stream(), { httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' } });
    if (!isVideo && !isAudio) { try { await h.makeThumb(env, key); } catch { /* копию сделает /files/_t позже */ } }
    return json({ ok: true, url: `/files/${key}` });
  }
  { const m = p.match(/^\/naz\/api\/admin\/lead\/(\d{1,9})$/);
    if (m && method === 'PUT') {
      const b = await request.json().catch(() => ({}));
      const status = ['new', 'done'].includes(b.status) ? b.status : 'new';
      await env.DB.prepare('UPDATE naz_leads SET status = ?2 WHERE id = ?1').bind(Number(m[1]), status).run();
      return json({ ok: true });
    }
    if (m && method === 'DELETE') {
      await env.DB.prepare('DELETE FROM naz_leads WHERE id = ?1').bind(Number(m[1])).run();
      return json({ ok: true });
    } }
  if (p === '/naz/api/admin/password' && method === 'POST') {
    const b = await request.json().catch(() => ({}));
    const pw = String(b.password || '');
    if (pw.length < 8) return json({ error: 'short', message: 'Пароль — минимум 8 символов' }, { status: 400 });
    await h.setCfg(env, 'naz_pass_hash', await sha256(PASS_SALT + pw));
    // Остальные устройства выходят, текущее остаётся
    const hash = await sha256(cookieOf(request, 'naz_s'));
    await h.setCfg(env, 'naz_sess', JSON.stringify((await sessions(h, env)).filter((x) => x.h === hash)));
    return json({ ok: true });
  }
  /* Привязка Telegram: даём ссылку t.me/<бот>?start=naz-<код>, потом ищем этот /start в getUpdates */
  if (p === '/naz/api/admin/tg/link' && method === 'POST') {
    const { token } = await h.tgCreds(env);
    const bot = (await h.cfg(env, 'tg_bot')).replace(/^@/, '');
    if (!token || !bot) return json({ error: 'no_bot', message: 'Бот tut.menu ещё не настроен' }, { status: 400 });
    const code = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    await h.setCfg(env, 'naz_tg_code', code);
    return json({ ok: true, link: `https://t.me/${bot}?start=naz-${code}` });
  }
  if (p === '/naz/api/admin/tg/check' && method === 'POST') {
    const { token } = await h.tgCreds(env);
    const code = await h.cfg(env, 'naz_tg_code');
    if (!token || !code) return json({ error: 'no_code' }, { status: 400 });
    const up = await h.tgCall(token, 'getUpdates', { limit: 100 });
    if (!up || !up.ok) return json({ error: 'tg', message: 'Telegram не ответил, попробуйте ещё раз' }, { status: 502 });
    const msg = (up.result || []).map((u) => u.message).filter((m) => m && m.chat && m.chat.type === 'private' && (m.text || '').trim() === `/start naz-${code}`).pop();
    if (!msg) return json({ error: 'not_yet', message: 'Бот ещё не получил «Старт». Откройте ссылку, нажмите «Старт» и проверьте снова.' }, { status: 404 });
    const name = [msg.chat.first_name, msg.chat.last_name].filter(Boolean).join(' ') + (msg.chat.username ? ` (@${msg.chat.username})` : '');
    await h.setCfg(env, 'naz_tg_chat', String(msg.chat.id));
    await h.setCfg(env, 'naz_tg_name', name);
    await h.setCfg(env, 'naz_tg_code', '');
    await h.tgCall(token, 'sendMessage', { chat_id: msg.chat.id, text: '✅ Готово! Сюда будут приходить заявки с сайта tutmenu.kz/naz' });
    return json({ ok: true, chatName: name });
  }
  if (p === '/naz/api/admin/tg/test' && method === 'POST') {
    const ok = await tgSend(h, env, '🔔 Проверка: заявки с сайта будут приходить сюда.');
    return ok ? json({ ok: true }) : json({ error: 'not_ready', message: 'Telegram ещё не подключён' }, { status: 400 });
  }
  return json({ error: 'not_found' }, { status: 404 });
}
