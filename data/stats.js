// Numeri mostrati nel sito.
// - "youtube" viene aggiornato da scripts/update-stats.mjs se c'è la chiave API;
//   altrimenti puoi modificarlo a mano (source: "manual").
// - "tiktok" si aggiorna SOLO a mano: scrivi il numero in "followers" e la data in "updatedAt".
//   Lascia "followers": null per mostrare il link al profilo invece del numero.
// Mantieni il formato JSON (virgolette doppie, niente virgole finali).
window.DKRM_STATS = {
  "youtube": {
    "subscribers": 2590,
    "videoCount": 75,
    "viewCount": null,
    "source": "manual",
    "updatedAt": "2026-11-28"
  },
  "tiktok": {
    "followers": null,
    "source": "manual",
    "updatedAt": null
  }
};
