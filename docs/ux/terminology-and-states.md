# Brugerrettet terminologi, fejl og tilstande

## Formål

Dokumentet fastholder det sprog og de tilstande, som den afsluttende ProductSync-MVP bruger. Interne domæne- og kodebegreber må gerne være præcise, men grænsefladen skal formulere dem som opgaver og konsekvenser, brugeren kan handle på.

## Terminologi

| Internt eller teknisk begreb | Brugerrettet formulering | Begrundelse |
|---|---|---|
| Mapping / feltmapping | **Hvad betyder kolonnerne i denne fil?** / **Forbind leverandørfelt** | Forklarer opgaven uden at kræve integrationsfagligt ordforråd. |
| Mapping profile | **Tidligere leverandøropsætning** | Fremhæver genbrug af en kendt opsætning frem for dokumenttypen. |
| Parse / parser | **Kontrollér fil** / **Vis filens indhold** | Beskriver resultatet, ikke teknikken. |
| Normalisering | **Fortolket værdi** | Gør omformningen synlig ved siden af den oprindelige værdi. |
| Candidate | **Produktgruppe** eller **leverandørvariant** | Knytter objektet til brugerens produktarbejde. |
| Destination | **PrestaShop-produkt** eller **PrestaShop-variant** | Fortæller direkte, hvor data sammenlignes. |
| Ambiguous match | **Kræver manuel vurdering** med forklaring af EAN- og SKU-kandidat | Status alene er ikke nok; årsagen og konsekvensen vises ved valget. |
| Unmatched | **Intet match** / **Uden match** | Kombineres med tydelige valg: opret som ny, vælg eksisterende eller ignorér. |
| Conflict | **Forskel** eller **datakonflikt** | “Forskel” bruges i opgaven; “datakonflikt” kan bruges som sektionens faglige betegnelse. |
| Keep existing | **Behold eksisterende** | Sikker standard med tydelig konsekvens. |
| Use supplier | **Brug leverandørværdi** | Navngiver værdikilden frem for en abstrakt accept. |
| Change plan | **Ændringsplan** med overskriften **Dette vil en senere godkendelse ændre** | Planen skal forstås som et skrivefrit preview, ikke som allerede udførte ændringer. |
| Prepare run | **Forbered kørsel** | Skal ledsages af “Intet er startet endnu”. |
| Execute | **Start synkronisering** | Reserveres til den handling, der faktisk kan ændre PrestaShop. |
| Retry | **Forbered sikkert genforsøg** / **Start genforsøg** | Skelner mellem skrivefri forberedelse og udførelse. |
| Partially failed | **Delvist gennemført** | Viser både succes og ikke-gennemførte handlinger. |

Kode, API-kontrakter og auditdata må fortsat bruge stabile engelske maskinbegreber. Oversættelsen til brugerens sprog sker ved UI-grænsen.

## Importens fire tilstande

| Fase | Brugerens opgave | Sikkerhedsforklaring |
|---|---|---|
| 1. Vælg fil | Vælg og kontrollér leverandørfilen | Filen læses kun; intet gemmes eller sendes til PrestaShop. |
| 2. Forstå data | Fortæl, hvad leverandørens kolonner betyder | Forslag kan rettes; PrestaShop ændres ikke. |
| 3. Sammenlign | Sammenlign med PrestaShop og gennemgå forskelle | Valg kan gemmes som dokumentation, men ændrer ikke PrestaShop. |
| 4. Godkend | Kontrollér den samlede plan | Godkendelse og synkronisering er separate handlinger. |

En senere fase er deaktiveret, indtil dens nødvendige grundlag findes. Brugeren kan gå tilbage og rette tidligere valg.

## Status- og tomme tilstande

Hver asynkron sektion skal kunne vise:

- **Indlæser:** konkret nutidsform, eksempelvis “Kontrollerer fil…” eller “Henter opsætninger…”.
- **Klar:** resultat og næste relevante handling, ikke kun ordet “succes”.
- **Delvist klar:** antal poster der kan fortsætte og antal feltfejl.
- **Tom:** forklaring på hvorfor listen er tom, eksempelvis ingen planer eller ingen kørsler.
- **Midlertidigt utilgængelig:** hvad der ikke kunne hentes, hvad der stadig virker, og mulighed for at prøve igen.
- **Blokeret:** konkret årsag og hvilket tidligere trin brugeren skal kontrollere.

Eksempler fra MVP'en:

- “Du har endnu ingen gemte synkroniseringskørsler.”
- “PrestaShop kunne ikke læses lige nu. Feltforbindelserne kan stadig kontrolleres.”
- “Planen kunne ikke dannes, fordi data eller gemte valg er ændret. Kontrollér konflikterne igen.”
- “De godkendte ændringsplaner kunne ikke hentes. Prøv igen.”

## Valideringsfejl

### Maskinkategorier

Klienten skelner mindst mellem:

| Kode/kategori | Betydning | Brugerreaktion |
|---|---|---|
| `INVALID_FILE` | Fil, format, poststi eller transformationsgrundlag er ugyldigt | Vis serverens sikre, konkrete forklaring og behold filvalget, så brugeren kan rette indstillingen. |
| `REQUEST_FAILED` | Server eller netværk kunne ikke gennemføre anmodningen | Fortæl hvad der ikke kunne hentes og tilbyd nyt forsøg. |
| `INVALID_RESPONSE` | Serverens svar havde ikke den forventede kontrakt | Vis en generisk fejl; tekniske detaljer hører til serverloggen. |
| `CONFLICT` | Gemte valg eller data er ændret siden previewet | Bed brugeren genindlæse eller gennemgå det relevante trin igen. |
| Feltfejl | Én konkret værdi kunne ikke fortolkes | Vis post, kildefelt, rå værdi og forståelig årsag; uafhængige poster må fortsætte. |
| Profilfejl | Den samlede leverandøropsætning er inkonsistent | Stop previewet og vis alle relevante profilproblemer. |

### Skriveprincipper

En brugerrettet fejl skal så vidt muligt svare på:

1. Hvad kunne ikke gennemføres?
2. Hvad er den konkrete årsag, hvis den er sikker at vise?
3. Er noget gemt eller ændret?
4. Hvad kan brugeren gøre nu?

Fejl må ikke indeholde stack traces, databaseoplysninger, cookies, API-nøgler eller rå eksterne svar. Ukendte interne fejl oversættes til en generisk besked og logges kun ved den kontrollerede servergrænse.

## Feltfejl med placering

- CSV-fejl knyttes til den fysiske række og kildekolonnen.
- XML-fejl knyttes til elementstien og forekomstnummeret.
- Mapping-previewet viser post, kildefelt, oprindelig værdi og enten fortolket værdi eller fejlbesked.
- Tekniske detaljer er lukkede ved et fejlfrit resultat og åbnes automatisk, når der er feltfejl.

Det gør fejlene handlingsorienterede uden at belaste et normalt forløb med alle tekniske transformationstrin.

## Sikkerhedsord

Disse formuleringer skal bruges konsekvent:

- **Kun forhåndsvisning** når handlingen hverken gemmer beslutninger eller ændrer PrestaShop.
- **Gemt som dokumentation** når en beslutning er auditeret, men endnu ikke godkendt som ændring.
- **Ikke godkendt** når planen kun vises.
- **Intet er startet endnu** efter forberedelse af en kørsel eller et genforsøg.
- **Start synkronisering** eller **Start genforsøg** kun på den endelige eksterne handling.

## Resultat af gennemgangen

Den nuværende hovedgrænseflade anvender opgaveorienterede betegnelser i de fire faser. “Mapping” forekommer fortsat internt i kode, typer og CSS-klasser, men vises ikke som det primære ord for brugerens opgave. Brugertesten viste, at tydelig forklaring ved tvetydigt match og genforsøg er vigtigere end at fjerne faglige ord som EAN og SKU; disse beholdes derfor, men forklares gennem kandidater og konsekvenser.

