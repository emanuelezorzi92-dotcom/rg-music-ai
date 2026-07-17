# RG Music AI Starter

Prima V1 tecnica per testare l'idea: descrizione libera dell'esercizio → query AI → ricerca YouTube → risultati con player e feedback.

## Setup

1. Installa Node.js.
2. Copia `.env.example` in `.env.local`.
3. Inserisci le chiavi:

```env
OPENAI_API_KEY=...
YOUTUBE_API_KEY=...
```

4. Installa e avvia:

```bash
npm install
npm run dev
```

5. Apri `http://localhost:3000`.

## Cosa fa

- Prende una descrizione libera dell'allenatrice.
- Genera query YouTube tramite OpenAI.
- Cerca video tramite YouTube Data API.
- Mostra i player YouTube incorporati.
- Permette di salvare/scartare risultati nella sessione.

## Cosa NON fa ancora

- Login.
- Database persistente.
- Preferiti salvati tra sessioni.
- Editing audio.
- Timeline.
- Generazione musicale.

## Prossimi step

1. Farlo provare a Erika con 3 ricerche reali.
2. Annotare quali risultati sono utili e perché.
3. Aggiungere Supabase per salvare ricerche, preferiti e feedback.
