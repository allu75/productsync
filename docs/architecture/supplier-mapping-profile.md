# Leverandørprofil og mappingkontrakt

## Formål

En leverandørprofil beskriver medarbejderens godkendte fortolkning af en bestemt leverandørkilde. Profilen forbinder dynamiske CSV-kolonner eller XML-stier med ProductSyncs normaliserede produktmodel.

Profilen er backend-intern og implementeret i `apps/api/src/importing/mapping-profile.ts`. Den er ikke en frontendkontrakt, databaseimplementering eller automatisk mappingmotor.

## Kildeindstilling

Profilen vælger ét kildeformat:

- CSV med komma eller semikolon som separator, eller
- XML med en eksplicit poststi som `data.product`.

Et valgfrit `groupingSourceField` angiver, hvilket kildefelt der samler varianter under samme produktgruppe. Hvis en leverandør ikke har en hovedreference, må profilen ikke opfinde en. Kandidaten skal senere gå til manuel gruppering og hovedreference.

## Feltmapping

Hver mapping har:

- ét kildefelt fra parserens `discoveredFields`,
- ét understøttet ProductSync-målfelt,
- en ordnet liste af synlige transformationer.

Første målfeltsæt omfatter:

- produktgruppens eksterne reference og navn,
- variantens SKU, EAN og navn,
- dybde, bredde, højde og vægt,
- indkøbspris med valuta og momsgrundlag,
- leverandørlagerets status og rapporterede antal,
- navngivne variantattributter,
- navngivne tekniske specifikationer.

Et almindeligt målfelt eller samme navngivne attribut/specifikation må kun have én aktiv mapping. Ét kildefelt må godt anvendes til flere forskellige målfelter, når medarbejderen har valgt det eksplicit.

## Afgrænsede transformationer

Kontrakten kan beskrive:

- trimning af ydre mellemrum,
- tom tekst til `null`,
- decimaltekst med komma eller punktum,
- millimeter eller centimeter til millimeter,
- gram eller kilogram til gram,
- konfigurerede lagertekster til `available`, `limited`, `unavailable` eller `unknown`.

Transformationernes rækkefølge gemmes. Udførelse, feltkompatibilitet og forhåndsvisning implementeres i et efterfølgende trin. Vilkårlige scripts, regulære udtryk indtastet af brugeren og automatisk valutakonvertering er fortsat fravalgt.

## Validering mod en kilde

Før en profil kan bruges, kontrolleres den mod det konkrete parserresultat:

- profilens format skal svare til kildens format,
- grupperingsfeltet skal findes, hvis det er valgt,
- alle aktive kildefelter skal findes,
- målfelter må ikke være dubleret,
- konfigurerede lagertekster skal være entydige med den valgte forskel på store og små bogstaver.

Automatiske forslag kan senere vises som forslag, men de må ikke gemmes eller anvendes uden medarbejderens aktive bekræftelse.
