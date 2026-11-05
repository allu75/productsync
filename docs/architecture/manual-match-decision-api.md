# API til manuelle matchbeslutninger

`POST /api/manual-match-decisions` gemmer et personligt matchvalg uden at starte import eller ændre PrestaShop.

`GET /api/manual-match-decisions?importRunId=...` returnerer den aktuelle brugers seneste append-only valg for hver leverandørvariant i importforhåndsvisningen. Ældre valg bevares i auditloggen, men blandes ikke ind i det aktuelle konfliktgrundlag.

## Request

Requesten indeholder:

- `decisionId`: klientgenereret id til sikkert genforsøg
- `importRunId`: reference til den aktuelle importforhåndsvisning
- `automaticMatch`: det fulde matchøjebliksbillede, som medarbejderen så
- `command`: `select-existing`, `create-new` eller `ignore`

Bruger-id og tidspunkt accepteres ikke fra browseren. Serveren henter brugeren fra den validerede session og anvender sit eget ur.

## Svar og idempotens

- `201`: beslutningen blev oprettet
- `200`: samme beslutning var allerede gemt og blev returneret
- `401`: personlig session mangler
- `422`: requesten eller matchdokumentet er ugyldigt
- `409`: beslutnings-id'et er allerede brugt med andet indhold

Idempotensen beskytter mod dubletter, hvis browseren ikke modtager det første svar og derfor prøver igen.

## Sikkerhedsgrænse

Det gemte matchøjebliksbillede dokumenterer beslutningsgrundlaget. Det er ikke en skriveinstruktion og må ikke alene bruges til at ændre PrestaShop. En senere ændringsplan skal genlæse destinationen, kontrollere friskhed og kræve sin egen godkendelse.

Læsningen bruger altid bruger-id'et fra serversessionen. En importreference kan derfor ikke bruges til at hente en anden medarbejders valg.
