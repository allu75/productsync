# Samlet ændringsplan

## Formål

Ændringsplanen samler godkendte feltændringer og planlagte produktoprettelser i en read-only kontrakt, før noget kan skrives til PrestaShop. Implementationen ligger i `apps/api/src/planning/change-plan.ts`.

Planen har to mulige tilstande:

- `ready-for-approval`: alle nødvendige beslutninger findes, men planen er endnu ikke godkendt eller udført.
- `blocked`: mindst ét uafklaret forhold forhindrer godkendelse og synkronisering.

## Sikkerhedsregler

- Kun en eksplicit konfliktbeslutning med `use-supplier` bliver til en feltændring.
- `keep-existing` registreres i opsummeringen, men skaber ingen skriveoperation.
- Beskyttede, informative og uændrede felter bliver aldrig til skriveoperationer.
- Et uafklaret match eller en manglende beslutning blokerer planen.
- Beslutningens gemte sammenligningsøjebliksbillede skal være identisk med den aktuelle sammenligning. Dermed kan en gammel godkendelse ikke genbruges efter ændrede data.
- Dublerede og forældreløse beslutninger blokerer planen.
- Hver feltændring bevarer den forventede eksisterende værdi. Den skal senere genkontrolleres mod PrestaShop umiddelbart før skrivning.

## Nye produkter

Planlagte produktoprettelser markeres eksplicit som inaktive, skjulte og ikke-bestilbare kladder. Planen opretter ikke selv produktet og aktiverer det aldrig.

I importflowets første ændringsplanforhåndsvisning holdes nye varianter helt uden for planen. Antallet vises særskilt, og oprettelser behandles senere i et selvstændigt flow med egne sikkerhedsregler.

## Skrivefri API-forhåndsvisning

Det sessionsbeskyttede endpoint `POST /api/import/change-plan-preview` genopbygger leverandørgrundlaget og konfliktforhåndsvisningen på serveren. Derefter indlæses den aktuelle brugers seneste gemte konfliktbeslutninger, og den centrale planbygger danner resultatet.

Browseren indsender ikke en færdig plan eller aktuelle PrestaShop-værdier. Endpointet gemmer eller godkender heller ikke planen og udfører ingen PrestaShop-skrivning. Hvis grundlaget er forældet, mangler beslutninger eller indeholder overflødige beslutninger, returneres planen som blokeret.

## Opsummering

Opsummeringen indeholder antal nye og opdaterede produkter, berørte varianter, feltændringer, bevarede værdier, beskyttede felter, informative felter, uændrede felter, ignorerede varianter og uafklarede blokeringer.

## Afgrænsning

Dette trin danner kun planen. Persistens, brugerens endelige plangodkendelse, kontrol mod nyere PrestaShop-værdier, udførelse, delresultater og genforsøg implementeres i senere trin.

## Eksplicit godkendelse

`apps/api/src/planning/change-plan-approval.ts` registrerer en eksplicit bekræftelse af en plan med backend-styret bruger-id og tidspunkt. En blokeret plan kan ikke godkendes.

Godkendelsen indeholder et uafhængigt øjebliksbillede af planen og et deterministisk SHA-256-fingeraftryk. Før senere udførelse skal både den aktuelle plan og det gemte øjebliksbillede fortsat passe til fingeraftrykket. En ændret plan kræver derfor en ny godkendelse.

Godkendelsen udfører ikke selv planen og er endnu ikke persisteret. Databasepersistens og transaktionel sammenkobling med en synkroniseringskørsel følger senere.

## Friskhedskontrol før skrivning

`apps/api/src/planning/pre-write-check.ts` sammenholder hver godkendt feltændrings `expectedExistingValue` med en ny værdi fra destinationen. Kontrollen afviser først hele grundlaget, hvis godkendelsen ikke længere matcher planen.

Hver feltændring klassificeres derefter selvstændigt:

- `ready`, når den aktuelle værdi stadig svarer til planens forventede eksisterende værdi,
- `CURRENT_VALUE_MISSING`, når værdien ikke kunne genlæses,
- `CURRENT_VALUE_DUPLICATE`, når kontrollen gav et tvetydigt resultat,
- `DESTINATION_VALUE_CHANGED`, når nogen har ændret værdien efter planlægningen.

Resultatet kan være `ready`, `partially-blocked` eller `blocked`. Dermed bevares præcis status for alle ændringer, mens en forældet ændring ikke får lov at overskrive nyere data. Dette lag modtager de genlæste værdier; adapterfunktionen, som henter dem umiddelbart før skrivning, implementeres separat.

### Første PrestaShop-kobling

`apps/api/src/adapters/prestashop/freshness.ts` genlæser beskrivelsen for et standardprodukt i forbindelsens valgte sprog og sender værdien direkte til den generiske friskhedskontrol. En lokal diagnose kan køres uden skrivning med scriptet `prestashop:freshness`.

Første kobling understøtter bevidst kun feltet `description` på et hovedprodukt. Kombinationer og øvrige felter afvises eksplicit, indtil den præcise PrestaShop-repræsentation, enhedskonvertering og variantsemantik er dokumenteret og testet.
