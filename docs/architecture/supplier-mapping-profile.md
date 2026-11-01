# Leverandørprofil og mappingkontrakt

## Formål

En leverandørprofil beskriver medarbejderens godkendte fortolkning af en bestemt leverandørkilde. Profilen forbinder dynamiske CSV-kolonner eller XML-stier med ProductSyncs normaliserede produktmodel.

Profilen er backend-intern og implementeret i `apps/api/src/importing/mapping-profile.ts`. Den er ikke en frontendkontrakt, databaseimplementering eller automatisk mappingmotor.

## Kildeindstilling

Profilen vælger ét kildeformat:

- CSV med komma eller semikolon som separator, eller
- XML med en eksplicit poststi som `data.product`.

Et valgfrit `groupingSourceField` angiver, hvilket kildefelt der samler varianter under samme produktgruppe. Hvis en leverandør ikke har en hovedreference, må profilen ikke opfinde en. Kandidaten skal senere gå til manuel gruppering og hovedreference.

Når et grupperingsfelt er valgt, skal det samme kildefelt være mappet til produktgruppens eksterne reference. Det er feltets transformerede værdi, ikke den rå leverandørtekst, der bruges som grupperingsnøgle.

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
- ikke-negative heltal, eksempelvis et rapporteret lagerantal,
- millimeter eller centimeter til millimeter,
- gram eller kilogram til gram,
- konfigurerede lagertekster til `available`, `limited`, `unavailable` eller `unknown`.

Transformationernes rækkefølge gemmes og udføres af `apps/api/src/importing/transformation-engine.ts`. Hvert trin registrerer input og output, så det senere kan vises i en forhåndsvisning. Vilkårlige scripts, regulære udtryk indtastet af brugeren og automatisk valutakonvertering er fortsat fravalgt.

## Transformationsresultat og fejl

En vellykket felttransformation returnerer den endelige værdi og en ordnet sporingskæde med transformationstype, input og output. Tomme værdier kan fortsætte som `null`, mens nul bevares som en værdi.

En fejl indeholder:

- klassificeret fejlkode og forståelig teknisk besked,
- kildepostens indeks og kildefelt,
- den oprindelige rå værdi,
- indekset og typen på det fejlede transformationstrin,
- alle trin, der lykkedes før fejlen.

Motoren gætter ikke. En ukendt lagertekst, et ugyldigt decimaltal eller en uforenelig transformationsrækkefølge giver en sporbar feltfejl, som den senere importvisning skal oversætte til en brugerrettet forklaring.

## Validering mod en kilde

Før en profil kan bruges, kontrolleres den mod det konkrete parserresultat:

- profilens format skal svare til kildens format,
- grupperingsfeltet skal findes, hvis det er valgt,
- grupperingsfeltet skal være mappet til produktgruppens eksterne reference,
- alle aktive kildefelter skal findes,
- målfelter må ikke være dubleret,
- konfigurerede lagertekster skal være entydige med den valgte forskel på store og små bogstaver.

Automatiske forslag kan senere vises som forslag, men de må ikke gemmes eller anvendes uden medarbejderens aktive bekræftelse.

## Read-only forhåndsvisning

`apps/api/src/importing/mapping-preview.ts` forbinder et parserresultat med en valideret profil og transformationsmotoren. Funktionen foretager ingen lagring og ingen kald til PrestaShop.

Resultatet viser:

- kildepostens indeks og CSV-række eller XML-forekomst,
- den rå grupperingsværdi, hvis profilen har valgt et grupperingsfelt,
- hvert kildefelt og det valgte ProductSync-målfelt,
- rå værdi, transformeret værdi og alle transformationstrin,
- poststatus samt samlet antal poster og feltfejl.

Profilfejl stopper hele forhåndsvisningen, fordi fortolkningen ikke er sikker. En transformationsfejl er derimod lokal for feltet og posten; øvrige uafhængige poster vises fortsat. UI'et og de endelige brugerrettede fejltekster implementeres senere oven på denne backendmodel.

## Normaliserede produktkandidater

`apps/api/src/importing/normalized-candidate-builder.ts` omsætter en godkendt forhåndsvisning til ufuldstændige, normaliserede produktkandidater. Én kildepost bliver til én variant. Poster med samme transformerede eksterne gruppereference samles under samme produktgruppe.

Hvis grupperingsfeltet mangler, er tomt eller fejler under transformation, holdes posten i sin egen kandidat og markeres til manuel gruppering. ProductSync opfinder ikke en hovedreference. Modstridende værdier på gruppeniveau registreres som problemer; den senere værdi overskriver ikke lydløst den første. En lokal mappingfejl bevares på den berørte post, mens øvrige brugbare felter fortsat indgår.

Hver accepteret værdi får proveniens med kildepost, kildefelt, rå værdi og anvendte transformationer. Byggeren foretager ingen lagring, matching eller kald til PrestaShop.
