#!/usr/bin/env node
/**
 * Aggiorna i numeri di YouTube in data/stats.js tramite YouTube Data API v3.
 *
 *   npm run stats
 *
 * - Serve la variabile YT_API_KEY (file .env oppure secret di GitHub, vedi README).
 * - Senza chiave o in caso di errore NON tocca nulla: restano i valori già presenti
 *   in data/stats.js (che puoi sempre modificare a mano).
 * - TikTok non viene toccato: si aggiorna a mano in data/stats.js.
 */
import { CHANNEL_ID, loadEnv, apiKey, ytApi, readDataFile, writeDataFile } from "./lib.mjs";

const FILE = "data/stats.js";
const HEADER = `// Numeri mostrati nel sito.
// - "youtube" viene aggiornato da scripts/update-stats.mjs se c'è la chiave API;
//   altrimenti puoi modificarlo a mano (source: "manual").
// - "tiktok" si aggiorna SOLO a mano: scrivi il numero in "followers" e la data in "updatedAt".
//   Lascia "followers": null per mostrare il link al profilo invece del numero.
// Mantieni il formato JSON (virgolette doppie, niente virgole finali).`;

async function main() {
  await loadEnv();
  const stats = await readDataFile(FILE);
  if (!stats) throw new Error(`${FILE} mancante o non valido.`);

  if (!apiKey()) {
    console.log("Nessuna YT_API_KEY: lascio invariati i numeri di YouTube (valori manuali).");
    return;
  }

  const json = await ytApi("channels", { part: "statistics", id: CHANNEL_ID });
  const s = json.items?.[0]?.statistics;
  if (!s) throw new Error("Canale non trovato nella risposta API.");

  stats.youtube = {
    subscribers: s.hiddenSubscriberCount ? null : Number(s.subscriberCount),
    videoCount: Number(s.videoCount),
    viewCount: Number(s.viewCount),
    source: "api",
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  await writeDataFile(FILE, "DKRM_STATS", stats, HEADER);
  console.log(`OK: ${stats.youtube.subscribers} iscritti, ${stats.youtube.videoCount} video, ${stats.youtube.viewCount} visualizzazioni.`);
}

main().catch((err) => {
  console.error(`Aggiornamento numeri non riuscito (${err.message}). Restano i valori precedenti.`);
  process.exit(0); // non blocca né "npm run update" né il workflow
});
