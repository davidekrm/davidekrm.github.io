#!/usr/bin/env node
/**
 * Aggiorna data/videos.js con gli ultimi Video e Short del canale.
 *
 *   npm run videos
 *
 * - Elenco: feed RSS pubblici di YouTube (nessuna chiave necessaria).
 *     playlist UULF<id> -> solo video lunghi
 *     playlist UUSH<id> -> solo Short
 *   Se non rispondono, usa il feed generale e riconosce gli Short dal link "/shorts/".
 * - Durata e visualizzazioni precise: solo se è impostata YT_API_KEY (vedi README).
 *   Senza chiave il sito mostra data e visualizzazioni del feed, senza durata.
 * - Se qualcosa va storto, data/videos.js resta com'era: il sito non si rompe.
 */
import { CHANNEL_ID, HANDLE, loadEnv, apiKey, ytApi, isoDurationToSeconds, writeDataFile } from "./lib.mjs";

const MAX_PER_TYPE = 12;
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; site-feed-updater/1.0)" };

async function getText(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${url}`);
  return res.text();
}

const decode = (s = "") =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&")
    .trim();

const pick = (xml, re) => decode((xml.match(re) || [])[1]);

function parseFeed(xml) {
  return (xml.match(/<entry>[\s\S]*?<\/entry>/g) || []).map((e) => {
    const link = pick(e, /<link[^>]+href="([^"]+)"/);
    return {
      id: pick(e, /<yt:videoId>([^<]+)<\/yt:videoId>/),
      title: pick(e, /<title>([\s\S]*?)<\/title>/),
      published: pick(e, /<published>([^<]+)<\/published>/),
      views: Number(pick(e, /<media:statistics[^>]+views="(\d+)"/)) || null,
      isShort: /\/shorts\//.test(link),
    };
  });
}

const feedUrl = (param, value) => `https://www.youtube.com/feeds/videos.xml?${param}=${value}`;

async function fetchLists() {
  const suffix = CHANNEL_ID.slice(2);
  try {
    const [videos, shorts] = await Promise.all([
      getText(feedUrl("playlist_id", `UULF${suffix}`)).then(parseFeed),
      getText(feedUrl("playlist_id", `UUSH${suffix}`)).then(parseFeed).catch(() => []),
    ]);
    return { videos, shorts };
  } catch (err) {
    console.warn(`Playlist separate non disponibili (${err.message}). Uso il feed generale.`);
    const all = parseFeed(await getText(feedUrl("channel_id", CHANNEL_ID)));
    return { videos: all.filter((x) => !x.isShort), shorts: all.filter((x) => x.isShort) };
  }
}

/** Con la chiave API aggiunge durata e visualizzazioni aggiornate. */
async function enrich(items) {
  if (!apiKey() || !items.length) return items;
  try {
    const json = await ytApi("videos", { part: "contentDetails,statistics", id: items.map((i) => i.id).join(",") });
    const byId = new Map(json.items.map((v) => [v.id, v]));
    return items.map((i) => {
      const v = byId.get(i.id);
      if (!v) return i;
      return {
        ...i,
        duration: isoDurationToSeconds(v.contentDetails?.duration),
        views: Number(v.statistics?.viewCount ?? i.views) || i.views,
      };
    });
  } catch (err) {
    console.warn(`API YouTube non disponibile per le durate (${err.message}). Continuo senza.`);
    return items;
  }
}

async function main() {
  await loadEnv();
  console.log(`Canale: @${HANDLE} (${CHANNEL_ID})${apiKey() ? " — con chiave API" : ""}`);

  const lists = await fetchLists();
  const shape = (list, type) =>
    list.slice(0, MAX_PER_TYPE).map(({ isShort, ...rest }) => ({
      ...rest,
      url: type === "short" ? `https://www.youtube.com/shorts/${rest.id}` : `https://www.youtube.com/watch?v=${rest.id}`,
    }));

  const videos = shape(lists.videos, "video");
  const shorts = shape(lists.shorts, "short");
  const enriched = await enrich([...videos, ...shorts]);

  const data = {
    channelId: CHANNEL_ID,
    handle: HANDLE,
    updatedAt: new Date().toISOString(),
    videos: enriched.slice(0, videos.length),
    shorts: enriched.slice(videos.length),
  };

  await writeDataFile("data/videos.js", "DKRM_VIDEOS", data,
    "// File generato da scripts/update-videos.mjs — non modificarlo a mano.");
  console.log(`OK: ${data.videos.length} video e ${data.shorts.length} short salvati in data/videos.js`);
}

main().catch((err) => {
  console.error(`Aggiornamento video non riuscito: ${err.message}`);
  process.exit(1);
});
