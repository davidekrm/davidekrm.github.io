// Funzioni condivise dagli script di aggiornamento.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// ID del canale @davidekrm (YouTube > Impostazioni > Impostazioni avanzate)
export const CHANNEL_ID = process.env.YT_CHANNEL_ID || "UCid0xD7r9LCawptjKSV2HQQ";
export const HANDLE = "davidekrm";

/** Carica le variabili da un file .env nella cartella del progetto (se esiste). */
export async function loadEnv() {
  try {
    const text = await readFile(resolve(ROOT, ".env"), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !line.trim().startsWith("#") && !(m[1] in process.env)) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    }
  } catch {
    /* nessun .env: va bene */
  }
}

export const apiKey = () => (process.env.YT_API_KEY || "").trim();

/** Legge un file data/*.js nel formato `window.NOME = {...};` e restituisce l'oggetto. */
export async function readDataFile(relPath) {
  try {
    const text = await readFile(resolve(ROOT, relPath), "utf8");
    const m = text.match(/window\.\w+\s*=\s*/);
    const end = text.lastIndexOf(";");
    return JSON.parse(text.slice(m.index + m[0].length, end));
  } catch {
    return null;
  }
}

/** Scrive un file data/*.js leggibile dal browser senza fetch (niente CORS, funziona anche da file://). */
export async function writeDataFile(relPath, globalName, data, header) {
  const out = resolve(ROOT, relPath);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, `${header.trim()}\nwindow.${globalName} = ${JSON.stringify(data, null, 2)};\n`, "utf8");
}

/** Chiamata alla YouTube Data API v3. */
export async function ytApi(endpoint, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  for (const [k, v] of Object.entries({ ...params, key: apiKey() })) url.searchParams.set(k, v);
  const res = await fetch(url);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `${res.status} ${res.statusText}`);
  return json;
}

/** "PT1H2M10S" -> 3730 secondi */
export function isoDurationToSeconds(iso = "") {
  const m = iso.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return null;
  const [, d = 0, h = 0, min = 0, s = 0] = m.map((x) => Number(x) || 0);
  return d * 86400 + h * 3600 + min * 60 + s;
}
