# Gestionale Rams

Web app (PWA) su GitHub Pages + Google Sheets + Apps Script. **Nel repository non vanno mai dati personali**: solo codice.

## Messa online
1. Carica `Gestionale_Basket.xlsx` su Google Drive e aprilo con Fogli Google. In *Utenti* inserisci la tua email Google con ruolo **Admin** e Attivo **Sì**.
2. Nel foglio: *Estensioni → Apps Script*, incolla `apps-script/Code.gs`.
3. Google Cloud Console → *API e servizi → Credenziali → ID client OAuth (Applicazione web)*. In *Origini JavaScript autorizzate* metti `https://TUOUTENTE.github.io`. Copia il Client ID in `Code.gs` e in `index.html` (costante `CLIENT_ID`).
4. In Apps Script: *Distribuisci → Nuova distribuzione → App web*, esegui come **te**, accesso **Chiunque**. L'accesso è comunque limitato dal login Google e dal foglio *Utenti*. Copia l'URL in `index.html` (costante `API`).
5. Crea un repository GitHub, carica questi file (senza la cartella `apps-script` se preferisci) e attiva *Settings → Pages* sul ramo `main`.
6. Apri il sito dal telefono e scegli *Aggiungi a schermata Home*.

## Cosa fa questa versione
Login Google, pagina **Scadenze** (certificati, tesseramenti, defibrillatori entro la soglia) e **Persone**. Gli allenatori vedono solo il proprio gruppo; i genitori non sono ancora abilitati.

## Scheda persona
Dalla pagina *Persone* un clic sul nome apre la scheda: legami (genitori o figli), tesseramenti e gruppo, certificati, consensi. Dopo ogni modifica a `Code.gs` aggiorna la distribuzione (*Distribuisci → Gestisci distribuzioni → Modifica → Nuova versione*), altrimenti l'app usa il codice vecchio.
