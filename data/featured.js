// IN EVIDENZA
// mode: "auto"   -> il sito sceglie da solo i 3 contenuti più visti tra Video e Short.
// mode: "manual" -> mostra i contenuti che scegli tu in "items", nell'ordine scritto.
//
// Per ogni contenuto manuale servono:
//   id     l'ID del video (la parte dopo "v=" o dopo "/shorts/" nel link)
//   type   "video" oppure "short"
//   label  etichetta breve, es. "Il più amato", "Da vedere", "Serie CR"
//   title  (facoltativo) se il video non è tra gli ultimi caricati, scrivi qui il titolo
//
// Esempio:
// "mode": "manual",
// "items": [
//   { "id": "zYXTg08r1vs", "type": "video", "label": "Da vedere" },
//   { "id": "Fm1SYSZiF1Q", "type": "video", "label": "Serie CR", "title": "CR #9 - Disastro in pista" }
// ]
window.DKRM_FEATURED = {
  "mode": "auto",
  "items": []
};
