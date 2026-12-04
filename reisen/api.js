// ===== Zentrale Datenquelle für alle Seiten =====
const API_URL = 'https://script.google.com/macros/s/AKfycbyp2mi1-QS2JFXfLdIjXlQ2lxMZIQKjuZ-px5xwCsjTZVPn-kFMA4Na48ZuwPxQoefG/exec';
const CACHE_KEY = 'reise_cache_';

// Holt einen Tab ('Länder', 'Flüge', ... oder 'all').
// Bei Fehler oder offline: letzte gespeicherte Daten.
async function ladeDaten(tab = 'Länder') {
  try {
    const res = await fetch(API_URL + '?sheet=' + encodeURIComponent(tab));
    const json = await res.json();
    if (json && json.error) throw new Error(json.error);
    try { localStorage.setItem(CACHE_KEY + tab, JSON.stringify(json)); } catch (e) {}
    return json;
  } catch (err) {
    console.warn('Sheet nicht erreichbar, nutze Cache:', err);
    const cached = localStorage.getItem(CACHE_KEY + tab);
    if (cached) return JSON.parse(cached);
    throw err;
  }
}

// Kompatibilität: alte Seiten lesen MEINE_REISEN direkt.
// Sofort aus dem Cache befüllt, danach per Event aktualisiert.
var MEINE_REISEN = (function () {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY + 'Länder')) || []; }
  catch (e) { return []; }
})();

ladeDaten('Länder')
  .then(d => {
    MEINE_REISEN = d;
    window.dispatchEvent(new Event('daten-geladen'));
  })
  .catch(() => window.dispatchEvent(new Event('daten-fehler')));
