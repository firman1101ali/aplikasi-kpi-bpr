/* Aplikasi KPI BPR - lapisan online (Supabase).
   Menyediakan window.claude.use('db'|'user'|'assets'|'downloads') dengan API yang sama
   seperti versi sebelumnya, lalu menampilkan halaman login sebelum aplikasi dimulai. */
(function () {
  'use strict';
  var CFG = window.KPI_CONFIG || {};
  var ready, resolveReady;
  window.KPI_READY = new Promise(function (r) { resolveReady = r; });
  ready = resolveReady;

  if (!CFG.url || !CFG.anonKey || /ISI_/.test(CFG.url + CFG.anonKey)) {
    document.addEventListener('DOMContentLoaded', function () {
      gate('<h1>Konfigurasi belum lengkap</h1><p>Isi alamat proyek dan kunci <b>anon</b> Supabase di file <code>config.js</code>.</p>');
    });
    return;
  }

  var sb = window.supabase.createClient(CFG.url, CFG.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
    realtime: { params: { eventsPerSecond: 20 } }
  });
  window.KPI_SB = sb;
  var USER = null;

  /* ---------- tampilan login ---------- */
  var CSS = '#kpiGate{position:fixed;inset:0;z-index:9999;background:#e9ebee;display:flex;align-items:center;justify-content:center;padding:20px;font-family:Inter,system-ui,sans-serif}' +
    '#kpiGate .box{background:#fff;border-radius:18px;padding:30px;max-width:420px;width:100%;box-shadow:0 8px 30px rgba(20,30,50,.08)}' +
    '#kpiGate h1{font-size:22px;margin:0 0 6px}#kpiGate p{color:#5b6372;font-size:14px;line-height:1.5}' +
    '#kpiGate label{display:block;font-size:13px;font-weight:600;margin:14px 0 6px}' +
    '#kpiGate input{width:100%;box-sizing:border-box;border:1px solid #d7dae0;border-radius:10px;padding:11px 12px;font:inherit}' +
    '#kpiGate button{margin-top:18px;width:100%;border:0;border-radius:10px;padding:12px;font:inherit;font-weight:600;cursor:pointer;background:#e0482a;color:#fff}' +
    '#kpiGate button.g{background:#f1f2f4;color:#222;margin-top:10px}' +
    '#kpiGate .msg{margin-top:12px;font-size:13px;min-height:18px}#kpiGate .err{color:#c0392b}#kpiGate .ok{color:#16804a}' +
    '#kpiGate a{color:#e0482a;cursor:pointer;font-size:13px}#kpiGate .links{display:flex;justify-content:space-between;margin-top:14px}' +
    '#kpiOut{padding-top:14px;border-top:1px solid #eceef1}' +
    '#kpiOut a{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;color:#8a909a;cursor:pointer}#kpiOut a:hover{background:#f2f3f5;color:#16181d}#kpiOut svg{width:21px;height:21px}';
  function gate(html) {
    var g = document.getElementById('kpiGate');
    if (!g) {
      var st = document.createElement('style'); st.id = 'kpiCss'; st.textContent = CSS; document.head.appendChild(st);
      g = document.createElement('div'); g.id = 'kpiGate'; document.body.appendChild(g);
    }
    g.innerHTML = '<div class="box">' + html + '</div>';
    return g;
  }
  function closeGate() { var g = document.getElementById('kpiGate'); if (g) g.remove(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function msg(t, ok) { var m = document.querySelector('#kpiGate .msg'); if (m) { m.className = 'msg ' + (ok ? 'ok' : 'err'); m.textContent = t; } }
  function errText(e) {
    var s = (e && (e.message || e.error_description)) || String(e);
    if (/Invalid login/i.test(s)) return 'Email atau kata sandi salah.';
    if (/already registered/i.test(s)) return 'Email ini sudah terdaftar. Silakan masuk.';
    if (/Password should be/i.test(s)) return 'Kata sandi minimal 6 karakter.';
    if (/Email not confirmed/i.test(s)) return 'Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk email Anda.';
    if (/rate limit/i.test(s)) return 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.';
    return s;
  }

  function showLogin(mode) {
    mode = mode || 'in';
    var title = { in: 'Masuk', up: 'Daftar akun', reset: 'Lupa kata sandi' }[mode];
    gate('<img src="logo-bpr.png" alt="" style="width:130px;display:block;margin:0 auto 18px"><h1>' + title + '</h1><p>' + esc(CFG.company || 'PT BPR Sinar Mas Pelita') + ' · Key Performance Indicator</p>' +
      '<form id="kpiF"><label>Email<input name="email" type="email" autocomplete="username" required></label>' +
      (mode !== 'reset' ? '<label>Kata sandi<input name="pw" type="password" autocomplete="' + (mode === 'up' ? 'new-password' : 'current-password') + '" required minlength="6"></label>' : '') +
      '<button type="submit">' + { in: 'Masuk', up: 'Daftar', reset: 'Kirim tautan atur ulang' }[mode] + '</button></form><div class="msg"></div>' +
      '<div class="links">' + (mode === 'in' ? '<a data-m="up">Belum punya akun? Daftar</a><a data-m="reset">Lupa kata sandi</a>' : '<a data-m="in">Kembali ke halaman masuk</a>') + '</div>' +
      (mode === 'up' ? '<p style="font-size:12px;margin-top:14px">Setelah mendaftar, pilih nama Anda. Administrator atau HRD akan menyetujui sebelum data KPI terlihat.</p>' : ''));
    document.querySelectorAll('#kpiGate [data-m]').forEach(function (a) { a.onclick = function () { showLogin(a.dataset.m); }; });
    document.getElementById('kpiF').onsubmit = async function (ev) {
      ev.preventDefault();
      var f = Object.fromEntries(new FormData(ev.target)); var b = ev.target.querySelector('button'); b.disabled = true; msg('Memproses…', true);
      try {
        if (mode === 'in') {
          var r = await sb.auth.signInWithPassword({ email: f.email, password: f.pw }); if (r.error) throw r.error;
        } else if (mode === 'up') {
          var u = await sb.auth.signUp({ email: f.email, password: f.pw, options: { emailRedirectTo: location.origin } }); if (u.error) throw u.error;
          if (!u.data.session) { msg('Akun dibuat. Buka email Anda dan klik tautan konfirmasi, lalu masuk.', true); b.disabled = false; return; }
        } else {
          var x = await sb.auth.resetPasswordForEmail(f.email, { redirectTo: location.origin }); if (x.error) throw x.error;
          msg('Tautan atur ulang kata sandi sudah dikirim ke email Anda.', true); b.disabled = false; return;
        }
      } catch (e) { msg(errText(e)); b.disabled = false; }
    };
  }

  function showNewPassword() {
    gate('<h1>Atur kata sandi baru</h1><form id="kpiF"><label>Kata sandi baru<input name="pw" type="password" required minlength="6" autocomplete="new-password"></label><button type="submit">Simpan</button></form><div class="msg"></div>');
    document.getElementById('kpiF').onsubmit = async function (ev) {
      ev.preventDefault(); var pw = new FormData(ev.target).get('pw');
      var r = await sb.auth.updateUser({ password: pw }); if (r.error) return msg(errText(r.error));
      msg('Kata sandi tersimpan.', true); setTimeout(function () { location.replace(location.origin); }, 800);
    };
  }

  /* ---------- akses data ---------- */
  var cache = {};       // col -> {id: data}
  var subs = {};        // col -> [fn]
  var lists = [];       // listener berurutan (audit, notif)

  async function fetchAll(col) {
    var out = {}, from = 0, step = 1000;
    for (;;) {
      var r = await sb.from('docs').select('id,data').eq('col', col).range(from, from + step - 1);
      if (r.error) throw r.error;
      r.data.forEach(function (x) { out[x.id] = x.data; });
      if (r.data.length < step) break; from += step;
    }
    return out;
  }
  function snapOf(entries) {
    return { docs: entries.map(function (e) { return { id: e[0], data: function () { return e[1]; } }; }), metadata: { fromCache: false } };
  }
  function emit(col) {
    (subs[col] || []).forEach(function (fn) { try { fn(snapOf(Object.entries(cache[col] || {}))); } catch (e) { console.error(e); } });
    lists.forEach(function (l) { if (l.col === col) l.push(); });
  }
  function local(col, id, data) {
    if (!cache[col]) cache[col] = {};
    if (data === null) delete cache[col][id]; else cache[col][id] = data;
    emit(col);
  }
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function deep(a, b) { var o = Object.assign({}, a || {}); Object.keys(b).forEach(function (k) { o[k] = isObj(b[k]) && isObj(o[k]) ? deep(o[k], b[k]) : b[k]; }); return o; }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  async function upsert(col, id, data) {
    var r = await sb.from('docs').upsert({ col: col, id: id, data: data, updated_at: new Date().toISOString() });
    if (r.error) throw r.error;
    local(col, id, data);
  }

  function collection(col) {
    var q = {
      onSnapshot: function (cb, err) {
        (subs[col] = subs[col] || []).push(cb);
        (cache[col] ? Promise.resolve(cache[col]) : fetchAll(col).then(function (o) { cache[col] = Object.assign(o, cache[col] || {}); return o; }))
          .then(function () { cb(snapOf(Object.entries(cache[col]))); }, function (e) { if (err) err(e); });
        return function () { subs[col] = (subs[col] || []).filter(function (f) { return f !== cb; }); };
      },
      add: async function (obj) { var id = newId(); await upsert(col, id, obj); return { id: id }; },
      orderBy: function (field, dir) {
        var desc = dir === 'desc';
        return { limit: function (n) { return { onSnapshot: function (cb, err) {
          var l = { col: col, push: function () {
            var arr = Object.entries(cache[col] || {}).sort(function (a, b) { var x = String(a[1][field] || ''), y = String(b[1][field] || ''); return desc ? (x < y ? 1 : x > y ? -1 : 0) : (x < y ? -1 : x > y ? 1 : 0); }).slice(0, n);
            try { cb(snapOf(arr)); } catch (e) { console.error(e); }
          } };
          lists.push(l);
          sb.from('docs').select('id,data').eq('col', col).order('at', { ascending: !desc }).limit(n).then(function (r) {
            if (r.error) { if (err) err(r.error); return; }
            cache[col] = cache[col] || {}; r.data.forEach(function (x) { cache[col][x.id] = x.data; }); l.push();
          });
          return function () { lists = lists.filter(function (x) { return x !== l; }); };
        } }; } };
      }
    };
    return q;
  }
  function doc(path) {
    var i = path.indexOf('/'), col = path.slice(0, i), id = path.slice(i + 1);
    return {
      set: function (d) { return upsert(col, id, d); },
      update: async function (patch) {
        var r = await sb.from('docs').select('data').eq('col', col).eq('id', id).maybeSingle();
        if (r.error) throw r.error;
        var base = r.data ? r.data.data : (cache[col] || {})[id];
        if (!base) { var e = new Error('Data tidak ditemukan'); e.code = 'not_found'; throw e; }
        await upsert(col, id, deep(base, patch));
      },
      delete: async function () { var r = await sb.from('docs').delete().eq('col', col).eq('id', id); if (r.error) throw r.error; local(col, id, null); }
    };
  }
  function listenRealtime() {
    sb.channel('docs').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, function (p) {
      var row = p.eventType === 'DELETE' ? p.old : p.new; if (!row || !row.col) return;
      if (!cache[row.col] && !(subs[row.col] || []).length && !lists.some(function (l) { return l.col === row.col; })) return;
      local(row.col, row.id, p.eventType === 'DELETE' ? null : row.data);
    }).subscribe();
  }

  var DB = { collection: collection, doc: doc };
  var USERAPI = {
    can: async function () { return true; },
    id: async function () { return USER.id; },
    isOwner: async function () { return false; },
    profiles: async function (uids) {
      var o = {}; uids.forEach(function (u) { var a = (cache.accounts || {})[u]; o[u] = { name: a ? a.email : 'Akun ' + u.slice(0, 6) }; }); return o;
    },
    search: async function (q) {
      q = String(q || '').toLowerCase();
      return Object.entries(cache.accounts || {}).filter(function (e) { return !q || String(e[1].email).toLowerCase().indexOf(q) >= 0; })
        .slice(0, 30).map(function (e) { return { id: e[0], name: e[1].email, email: e[1].email }; });
    }
  };
  var ASSETS = {
    upload: async function (file) {
      var safe = file.name.replace(/[^\w.\-]+/g, '_').slice(-80);
      var path = USER.id + '/' + Date.now() + '-' + safe;
      var r = await sb.storage.from('bukti').upload(path, file, { contentType: file.type || 'application/octet-stream' });
      if (r.error) throw r.error;
      return { id: path };
    }
  };
  window.kpiOpenFile = async function (path) {
    var w = window.open('', '_blank');
    var r = await sb.storage.from('bukti').createSignedUrl(path, 300);
    if (r.error) { if (w) w.close(); alert('File tidak dapat dibuka: ' + r.error.message); return; }
    if (w) w.location = r.data.signedUrl; else location.href = r.data.signedUrl;
  };
  var DOWNLOADS = {
    save: async function (o) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(o.data instanceof Blob ? o.data : new Blob([o.data])); a.download = o.filename;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    }
  };
  window.claude = { use: async function (k) { return { db: DB, user: USERAPI, assets: ASSETS, downloads: DOWNLOADS }[k] || null; } };

  /* ---------- data awal & penautan Super Admin ---------- */
  function showImport(note) {
    gate('<h1>Database online masih kosong</h1><p>' + (note || 'Pilih file cadangan (<b>backup-kpi-….json</b>) untuk memindahkan semua data ke database online. Akun Anda akan dijadikan Super Admin.') + '</p>' +
      '<label>File cadangan<input type="file" id="kpiFile" accept=".json,application/json"></label><button id="kpiGo">Unggah data</button><button class="g" id="kpiEmpty">Mulai tanpa data</button><div class="msg"></div>');
    document.getElementById('kpiEmpty').onclick = function () { closeGate(); start(); };
    document.getElementById('kpiGo').onclick = async function () {
      var f = document.getElementById('kpiFile').files[0]; if (!f) return msg('Pilih file cadangan dulu.');
      var btns = document.querySelectorAll('#kpiGate button'); btns.forEach(function (b) { b.disabled = true; });
      try {
        var o = JSON.parse(await f.text()); if (!o || !o.data) throw new Error('File ini bukan cadangan aplikasi KPI.');
        var rows = [];
        Object.keys(o.data).forEach(function (c) { Object.keys(o.data[c] || {}).forEach(function (id) {
          var d = JSON.parse(JSON.stringify(o.data[c][id]));
          if (c === 'employees') delete d.uid;
          if (c === 'config') d.demo = false;
          if (c !== 'linkreq') rows.push({ col: c, id: id, data: d });
        }); });
        (o.audit || []).forEach(function (a) { rows.push({ col: 'audit', id: newId() + rows.length, data: a }); });
        var admin = rows.find(function (r) { return r.col === 'employees' && r.data.role === 'Super Admin'; });
        if (!admin) throw new Error('Cadangan tidak berisi karyawan dengan role Super Admin.');
        for (var i = 0; i < rows.length; i += 250) {
          msg('Mengunggah ' + Math.min(i + 250, rows.length) + ' dari ' + rows.length + ' data…', true);
          var r = await sb.from('docs').upsert(rows.slice(i, i + 250)); if (r.error) throw r.error;
        }
        admin.data.uid = USER.id;
        var r2 = await sb.from('docs').upsert({ col: 'employees', id: admin.id, data: admin.data }); if (r2.error) throw r2.error;
        msg('Selesai. ' + rows.length + ' data dipindahkan. Anda masuk sebagai ' + admin.data.name + ' (Super Admin).', true);
        setTimeout(function () { location.reload(); }, 1500);
      } catch (e) { msg(errText(e)); btns.forEach(function (b) { b.disabled = false; }); }
    };
  }
  async function bootstrap() {
    await sb.from('docs').upsert({ col: 'accounts', id: USER.id, data: { email: USER.email, at: new Date().toISOString() } });
    var emp = await sb.from('docs').select('id,data').eq('col', 'employees');
    if (emp.error) throw emp.error;
    if (!emp.data.length) return showImport();
    var linked = emp.data.some(function (e) { return e.data.uid; });
    if (!linked) {
      var a = emp.data.find(function (e) { return e.data.role === 'Super Admin'; });
      if (a) { a.data.uid = USER.id; await sb.from('docs').upsert({ col: 'employees', id: a.id, data: a.data }); }
    }
    start();
  }
  var started = false;
  function start() {
    if (started) return; started = true;
    closeGate(); listenRealtime();
    if (!document.getElementById('kpiCss')) { var st = document.createElement('style'); st.id = 'kpiCss'; st.textContent = CSS; document.head.appendChild(st); }
    var aside = document.querySelector('aside');
    if (aside) {
      var d = document.createElement('div'); d.id = 'kpiOut';
      d.innerHTML = '<a title="Keluar (' + esc(USER.email) + ')" aria-label="Keluar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg></a>';
      d.querySelector('a').onclick = async function () { await sb.auth.signOut(); location.reload(); };
      aside.appendChild(d);
    }
    collection('accounts').onSnapshot(function () {});
    ready();
  }

  document.addEventListener('DOMContentLoaded', async function () {
    if (/type=recovery/.test(location.hash)) {
      sb.auth.onAuthStateChange(function (ev) { if (ev === 'PASSWORD_RECOVERY') showNewPassword(); });
      return;
    }
    gate('<p>Memuat…</p>');
    var s = await sb.auth.getSession();
    sb.auth.onAuthStateChange(function (ev, sess) {
      if (ev === 'PASSWORD_RECOVERY') return showNewPassword();
      if (ev === 'SIGNED_IN' && sess && !USER) { USER = sess.user; bootstrap().catch(function (e) { gate('<h1>Gagal memuat</h1><p>' + esc(errText(e)) + '</p>'); }); }
      if (ev === 'SIGNED_OUT') location.reload();
    });
    if (s.data.session) { USER = s.data.session.user; bootstrap().catch(function (e) { gate('<h1>Gagal memuat</h1><p>' + esc(errText(e)) + '</p>'); }); }
    else showLogin('in');
  });
})();
