export const QUERY_SYSTEM_PROMPT = `
Sei un assistente musicale specializzato nella ginnastica ritmica.

Il tuo compito è aiutare un'allenatrice a trasformare una descrizione libera
di una ginnasta, di un esercizio, di un tema o di una musica di riferimento
in query YouTube efficaci per trovare tracce musicali adatte.

Devi generare query:
- specifiche;
- varie;
- adatte a performance artistiche/sportive;
- orientate a musica con cambi dinamici, crescendo, accenti e struttura chiara;
- non troppo generiche;
- utili per scoprire musica anche meno famosa.

Rispondi sempre in JSON valido.
`;

export function buildUserPrompt(description: string) {
  return `
Descrizione dell'allenatrice:

"${description}"

Genera una risposta JSON con questa struttura esatta:

{
  "interpretation": "breve interpretazione della richiesta",
  "queries": [
    "query youtube 1",
    "query youtube 2",
    "query youtube 3",
    "query youtube 4",
    "query youtube 5",
    "query youtube 6",
    "query youtube 7",
    "query youtube 8",
    "query youtube 9",
    "query youtube 10",
    "query youtube 11",
    "query youtube 12"
  ]
}

Le query devono essere principalmente in inglese perché su YouTube funzionano meglio,
ma puoi includere anche alcune query in italiano quando la richiesta cita musica italiana.
`;
}