/* Klien Web Push. Dimuat SETELAH script utama (berbagi variabel global: st, toast, loc, rem, OFFLINE, playAdzan). */
(() => {
  // ISI dengan URL server push kamu (tanpa slash di akhir). Bisa juga diubah dari tombol "Alamat server".
  const SERVER_URL = 'https://adzan.zamzzx.my.id';
  const SRV = (st('srv') || SERVER_URL).replace(/\/$/, '');
  const H = { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': '1' };
  const b64 = s => { const r = (s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(r), c => c.charCodeAt(0)); };
  const api = (p, body) => fetch(SRV + p, body ? { method: 'POST', headers: H, body: JSON.stringify(body) } : { headers: H }).then(r => { if (!r.ok) throw new Error('Server ' + r.status); return r.json(); });
  window.PUSH_ON = false;

  async function getSub(create) {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('Push tidak didukung. Di iPhone: Bagikan > Tambah ke Layar Utama, lalu buka dari ikon.');
    const reg = await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
    let s = await reg.pushManager.getSubscription();
    if (!s && create) {
      const { key } = await api('/api/vapid');
      s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    }
    return s;
  }
  async function sync() {
    const s = await getSub(true);
    await api('/api/subscribe', {
      subscription: s.toJSON(), prov: loc.p, kab: loc.k, lat: OFFLINE.lat, lng: OFFLINE.lng,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone, offset: rem.off,
      prayers: ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']
    });
    window.PUSH_ON = true;
  }
  async function enable() {
    try {
      if (Notification.permission === 'default') await Notification.requestPermission();
      if (Notification.permission !== 'granted') throw new Error('Izin notifikasi ditolak');
      await sync(); toast('Push aktif: notif adzan datang dari server');
    } catch (e) { window.PUSH_ON = false; toast('Push gagal: ' + e.message); }
  }
  async function disable() {
    try { const s = await getSub(false); if (s) { await api('/api/unsubscribe', { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); } } catch (_) {}
    window.PUSH_ON = false;
  }

  // ikuti saklar & pengaturan yang sudah ada (handler lama jalan lebih dulu, jadi rem sudah terbarui)
  $('#rem').addEventListener('change', e => e.target.checked ? enable() : disable());
  ['#remo', '#pv', '#kb'].forEach(s => $(s).addEventListener('change', () => { if (rem.on) setTimeout(() => sync().catch(() => {}), 800); }));

  // tombol tambahan
  const bar = $('#adzTest').parentElement;
  const mk = (t, f) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.onclick = f; bar.appendChild(b); };
  mk('Tes push', async () => { try { const s = await getSub(false); if (!s) return toast('Aktifkan "Ingatkan saya" dulu'); await api('/api/test', { endpoint: s.endpoint }); toast('Tes dikirim, tunggu notifikasi'); } catch (e) { toast('Gagal: ' + e.message); } });
  mk('Alamat server', () => { const v = prompt('URL server push', st('srv') || SERVER_URL); if (v !== null) { st('srv', v.trim().replace(/\/$/, '')); location.reload(); } });

  // klik notifikasi → putar adzan di halaman
  navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'adzan') playAdzan(e.data.prayer); });
  const q = new URLSearchParams(location.search).get('adzan');
  if (q) setTimeout(() => playAdzan(q), 1200);

  // sinkron ulang saat dibuka
  if (rem.on && 'Notification' in window && Notification.permission === 'granted') sync().catch(() => {});
})();
