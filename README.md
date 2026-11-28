# davidekrm — sito / hub creator

Sito statico: HTML + CSS + JS senza librerie. Node serve solo per aggiornare i dati di YouTube.

## Comandi

```
npm run dev       # aggiorna video + numeri e avvia il sito su http://localhost:5500
npm start         # solo il sito
npm run update    # aggiorna video, short e numeri
npm run videos    # solo video e short
npm run stats     # solo numeri YouTube (serve la chiave API)
```

Funziona anche con doppio clic su `index.html`: in quel caso i video si aprono su YouTube
invece che dentro la pagina (il player richiede http/https).

## Dove sta cosa

```
index.html                  struttura e testi della pagina
styles.css                  stile (colori e misure in cima al file)
script.js                   interazioni: hero, numeri, in evidenza, video, servizi, copia email
assets/logo-davidekrm.png   logo (header, footer, favicon, anteprima social)

data/stats.js      numeri (YouTube automatico con chiave / TikTok a mano)
data/videos.js     elenco Video e Short (generato: non modificarlo a mano)
data/featured.js   contenuti "In evidenza" (automatici o scelti da te)
data/services.js   schede Servizi & commissioni

scripts/update-videos.mjs   feed RSS di YouTube -> data/videos.js
scripts/update-stats.mjs    YouTube Data API v3 -> data/stats.js
scripts/lib.mjs             funzioni comuni (ID canale, lettura .env)
.github/workflows/pages.yml   pubblicazione su GitHub Pages + aggiornamento ogni 6 ore
```

I file in `data/` sono caricati come normali `<script>`: il browser non chiama nessuna API,
quindi niente CORS, niente chiavi esposte, nessun errore anche offline.

## Pubblicazione (GitHub Pages)

Repository: https://github.com/daviros218-dotcom/davidekrm-sito

- Impostazione da fare una volta: *Settings > Pages > Build and deployment > Source* → **GitHub Actions**.
- Il workflow `Pubblica sito` parte a ogni push su `main`, ogni 6 ore e a mano
  (*Actions > Pubblica sito > Run workflow*). Aggiorna video e numeri, poi pubblica.
- Indirizzo: https://daviros218-dotcom.github.io/davidekrm-sito/

Per pubblicare una modifica fatta in locale:
```
git add -A
git commit -m "Descrizione della modifica"
git pull --rebase
git push
```
(`git pull --rebase` serve perché il workflow può aver salvato dati nuovi nel frattempo.)

## Chiave YouTube Data API v3 (facoltativa)

Senza chiave il sito funziona lo stesso: elenco video dal feed RSS e numeri presi da `data/stats.js`.
Con la chiave si aggiornano da soli **iscritti, video pubblicati, visualizzazioni totali** e compare
la **durata** sulle card.

1. Vai su https://console.cloud.google.com/ e crea un progetto (gratis).
2. *API e servizi > Libreria* → cerca **YouTube Data API v3** → **Abilita**.
3. *API e servizi > Credenziali* → **Crea credenziali > Chiave API**.
4. Consigliato: *Modifica chiave > Restrizioni API* → limita a "YouTube Data API v3".
5. Nella cartella del sito copia `.env.example` in `.env` e incolla la chiave:
   ```
   YT_API_KEY=la-tua-chiave
   ```
6. Lancia `npm run update`.

Il file `.env` resta solo sul tuo computer (è in `.gitignore`): **non mettere mai la chiave
dentro `index.html` o `script.js`**, sarebbe visibile a chiunque.
Il consumo è minimo (poche unità per aggiornamento su 10.000 gratuite al giorno).

Per l'aggiornamento automatico su GitHub: *Repository > Settings > Secrets and variables > Actions >
New repository secret* → nome `YT_API_KEY`, valore la chiave.

Se la chiave manca, è sbagliata o la rete non risponde, gli script lo scrivono e **lasciano i
dati precedenti**: il sito non si rompe mai.

## TikTok: perché il numero è manuale

TikTok non offre un modo gratuito e affidabile per leggere i follower dal browser: la pagina del
profilo è bloccata ai programmi e la loro API ufficiale richiede un'app approvata e un login.
Qualsiasi "contatore live" trovato in giro è uno scraping che smette di funzionare senza preavviso.

Quindi in `data/stats.js`:
```js
"tiktok": {
  "followers": 12400,          // il numero che vedi sul profilo
  "source": "manual",
  "updatedAt": "2026-12-01"    // il sito mostra "Dato al 1 dic"
}
```
Con `"followers": null` (com'è ora) il sito mostra un riquadro **"Seguimi su TikTok →"** al posto
del numero: niente valori inventati.

Anche i numeri di YouTube attuali (2,6K iscritti, 75 video) sono stati letti a mano dalla pagina
pubblica del canale il 28/11/2026 e sono segnati come "Dato al 28 nov". Con la chiave API
diventano automatici ("Aggiornato il …").

## Servizi & commissioni

Tutto in `data/services.js`. Per ogni scheda puoi cambiare:

| Campo | Cosa fa |
|---|---|
| `title`, `pitch` | nome e frase di presentazione |
| `includes` | elenco puntato (aggiungi o togli righe) |
| `idealFor` | "Per chi" |
| `price` | ora "Su preventivo"; quando vuoi, es. `"da 80 €"` |
| `delivery` | ora "Da concordare"; es. `"3–5 giorni lavorativi"` |
| `subject` | oggetto precompilato della mail |
| `featured` | `true` = scheda evidenziata in rosso (una sola) |

Il pulsante "Richiedi un preventivo" apre la mail a **davidekrmcollab@gmail.com** con oggetto e
una traccia già scritta. I pulsanti "Copia indirizzo" copiano l'email negli appunti.
Per aggiungere un servizio copia un blocco `{ ... }` e incollalo nell'elenco (attenzione alle virgole).

## In evidenza

In `data/featured.js`:
- `"mode": "auto"` (ora): il video lungo più visto in apertura, poi i due contenuti più visti.
- `"mode": "manual"`: scegli tu fino a 3 contenuti con ID, tipo ed etichetta (esempio nel file).

## Cose che puoi ancora personalizzare (facoltative)

- Link a playlist dedicate nelle schede **Format** (cerca `SEGNAPOSTO` in `index.html`; ora puntano a Video/Short del canale).
- Una riga personale nella bio (sezione Chi sono).
- `og:url` con il dominio, quando lo avrai.
- Colori: variabili in cima a `styles.css` (`--accent` = rosso del logo `#ff0000`).
- Quanti video mostrare prima di "Mostra altri": `INITIAL` in `script.js`; badge "Nuovo": `NEW_DAYS`.
