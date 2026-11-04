# Persistens af manuelle matchbeslutninger

## Formål

En medarbejders manuelle matchvalg skal kunne forklares efterfølgende. Derfor gemmes både medarbejderens valg og det automatiske matchresultat, som var synligt på beslutningstidspunktet.

Dette trin etablerer kun databasestrukturen. Det kobler endnu ikke matchvalgene i brugerfladen til lagring, opretter ingen ændringsplan og skriver ikke til PrestaShop.

## Gemt beslutning

Tabellen `manual_match_decisions` bevarer:

- et serveroprettet beslutnings-id,
- den importkørsel, kandidat og variant beslutningen vedrører,
- kildepostens placering,
- den personlige bruger, som traf beslutningen,
- beslutningstidspunktet,
- handlingen `select-existing`, `create-new` eller `ignore`,
- en eventuel PrestaShop-destination og note,
- et JSON-øjebliksbillede af hele det automatiske matchresultat.

PrestaShop-id'er er eksterne referencer og har derfor ingen fremmednøgle til ProductSync-databasen. Bruger-id'et har derimod en beskyttet reference til `users`, så en auditaktør ikke kan slettes uden videre.

## Append-only audit

Beslutninger er append-only: en senere ændring skal gemmes som en ny beslutning med et nyt id. Tabellen har derfor ikke en unik begrænsning, som overskriver et tidligere valg for samme variant. Den gældende beslutning kan senere findes ud fra importkørsel, kandidat, variant og beslutningstidspunkt.

Databasen kontrollerer, at en eksisterende destination kun bruges sammen med `select-existing`, og at `create-new` og `ignore` ikke indeholder destinations-id'er. Repository-laget skal senere validere hele domænedokumentet og håndtere gentagne requests idempotent via beslutnings-id'et.

## Næste trin

Repositoryet validerer både databasekolonnerne og det gemte matchøjebliksbillede mod domænekontrakten. Samme beslutnings-id med identisk indhold behandles idempotent, mens genbrug af id'et til andet indhold afvises som konflikt. Historikken for en variant læses nyeste først.

Næste trin er en sessionsbeskyttet API, der henter brugeridentiteten fra serveren og gemmer UI-valgene eksplicit.

Den lokale MySQL-kontrol verificerer rigtig indsættelse, genlæsning, historikopslag og idempotent gentagelse. Kontrollen bruger en eksisterende aktiv administratorkonto som auditaktør og fjerner sin midlertidige beslutning igen.
