// Groundhopping API
// Nur diese Datei kennt die API-URL. Das Token steht NICHT hier,
// sondern wird einmalig in der App eingegeben und nur im Browser
// dieses Geräts gespeichert (localStorage).
window.GroundhoppingAPI = (() => {
  const API_URL = 'https://script.google.com/macros/s/AKfycbyaSLiAVwdS40UOPQjlmekpJ4VflgVA-aArFn1QWt-w2rntfY5MEJn2tPiXYIYOalFAnw/exec';
  const TOKEN_KEY = 'groundhopping_token';
  const CACHE_KEY = 'groundhopping_data_v2';
  const OLD_CACHE_KEYS = ['groundhopping_data_v1'];
  const TIMEOUT_MS = 20000;

  const getToken = () => localStorage.getItem(TOKEN_KEY) || '';
  const setToken = token => localStorage.setItem(TOKEN_KEY, String(token || '').trim());
  const clearToken = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(CACHE_KEY);
    OLD_CACHE_KEYS.forEach(key => localStorage.removeItem(key));
  };

  function getCached() {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (cached && cached.payload && cached.payload.data && cached.payload.data.spiele) {
        return {
          ...cached.payload,
          fromCache: true,
          cacheAgeMs: Date.now() - (cached.savedAt || Date.now())
        };
      }
    } catch (_) {}
    return null;
  }

  async function request(action) {
    const token = getToken();
    if (!token) throw new Error('TOKEN_MISSING');

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), TIMEOUT_MS) : null;
    let response;
    try {
      response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ token, action }),
        signal: controller ? controller.signal : undefined
      });
    } catch (error) {
      throw new Error(error && error.name === 'AbortError' ? 'API_TIMEOUT' : 'API_NETWORK');
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (!response.ok) throw new Error('API_HTTP_' + response.status);

    let payload;
    try {
      payload = await response.json();
    } catch (_) {
      throw new Error('API_INVALID_RESPONSE');
    }
    if (!payload.ok) {
      if (String(payload.error || '').includes('Nicht autorisiert')) {
        throw new Error('TOKEN_INVALID');
      }
      throw new Error('API_ERROR');
    }
    if (action === 'data' && (!payload.data || !Array.isArray(payload.data.spiele))) {
      throw new Error('API_INVALID_RESPONSE');
    }
    return payload;
  }

  async function loadData({ force = false } = {}) {
    if (!force) {
      const cached = getCached();
      if (cached) return cached;
    }
    const payload = await request('data');
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), payload }));
    } catch (_) {
      // Cache ist optional. Wenn der Browser-Speicher voll ist,
      // funktioniert die App trotzdem mit den frisch geladenen Daten.
    }
    return { ...payload, fromCache: false, cacheAgeMs: 0 };
  }

  return { getToken, setToken, clearToken, getCached, loadData };
})();
