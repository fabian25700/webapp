// Groundhopping API
// Nur diese Datei kennt die API-URL. Das Token steht NICHT hier,
// sondern wird einmalig in der App eingegeben und nur im Browser
// dieses Geräts gespeichert (localStorage).
window.GroundhoppingAPI = (() => {
  const API_URL = 'https://script.google.com/macros/s/AKfycbyaSLiAVwdS40UOPQjlmekpJ4VflgVA-aArFn1QWt-w2rntfY5MEJn2tPiXYIYOalFAnw/exec';
  const TOKEN_KEY = 'groundhopping_token';
  const CACHE_KEY = 'groundhopping_data_v1';

  const getToken = () => localStorage.getItem(TOKEN_KEY) || '';
  const setToken = token => localStorage.setItem(TOKEN_KEY, String(token || '').trim());
  const clearToken = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(CACHE_KEY);
  };

  async function request(action) {
    const token = getToken();
    if (!token) throw new Error('TOKEN_MISSING');

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token, action })
    });
    if (!response.ok) throw new Error('API_HTTP_' + response.status);

    const payload = await response.json();
    if (!payload.ok) {
      if (String(payload.error || '').includes('Nicht autorisiert')) {
        throw new Error('TOKEN_INVALID');
      }
      throw new Error(payload.error || 'API_ERROR');
    }
    return payload;
  }

  async function loadData({ force = false } = {}) {
    if (!force) {
      try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
        if (cached && cached.data) return { ...cached, fromCache: true };
      } catch (_) {}
    }

    const payload = await request('data');
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
    } catch (_) {
      // Cache ist optional. Wenn der Browser-Speicher voll ist,
      // funktioniert die App trotzdem mit den frisch geladenen Daten.
    }
    return { ...payload, fromCache: false };
  }

  return { API_URL, getToken, setToken, clearToken, loadData };
})();
