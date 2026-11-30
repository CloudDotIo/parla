/**
 * Einheitlicher JSON-Loader mit In-Memory-Cache für Curriculum, Decks und Guide.
 */

const jsonCache = new Map();

export async function fetchJsonCached(url) {
  if (jsonCache.has(url)) {
    return jsonCache.get(url);
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Konnte Daten nicht laden (${response.status}): ${url}`);
  }

  const data = await response.json();
  jsonCache.set(url, data);
  return data;
}

export function clearDataCache() {
  jsonCache.clear();
}
