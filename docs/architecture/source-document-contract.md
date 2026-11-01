# Fælles kontrakt for parsede importkilder

## Formål

CSV- og XML-parserne skal levere samme neutrale kontrakt til mappinglaget. Kontrakten repræsenterer rå, tekstlige kildeværdier med deres placering og er bevidst adskilt fra både den normaliserede produktmodel og PrestaShop-adapteren.

```text
CSV/XML bytes
    ↓ formatspecifik parser
ParsedSourceDocument
    ↓ leverandørprofil og mapping
Normaliseret produktmodel
```

## Dokument

Et `ParsedSourceDocument` indeholder:

- `format`: `csv` eller `xml`,
- `sourceName`: filens brugerrettede navn,
- `discoveredFields`: unikke kolonnenavne eller simple XML-stier,
- `records`: rå poster i samme rækkefølge som kilden.

Kontrakten indeholder ikke leverandørnavne som `group_id` eller `parent_code` som faste egenskaber. De forekommer kun som dynamiske nøgler i `values` og får først fælles betydning gennem en godkendt mappingprofil.

## Rå post og placering

Hver post har:

- et nulbaseret `recordIndex` til intern rækkefølge,
- en formatspecifik placering,
- `values` som tekst eller `null`.

CSV-poster bruger den fysiske række (`rowNumber`, hvor 1 er overskriftsrækken). XML-poster bruger den valgte elementsti og et menneskeligt læsbart forekomstnummer. Placeringen skal senere bruges i forhåndsvisning, fejlrapport og audit.

XML-underfelter flades til simple relative stier, eksempelvis `dimensions.weight`. Dette er ikke XPath og understøtter ikke den vilkårlige XML-kompleksitet, som er fravalgt i MVP'en.

## Bevidste grænser

- Parseren fortolker ikke EAN, beløb, lager eller enheder.
- Ydre mellemrum og tomme værdier behandles først efter dokumenterede parser-/mappingregler.
- Rå tekst bevares, så transformationer og fejl kan forklares.
- Kontrakten importerer ikke typer fra PrestaShop-adapteren.
- Kontrakten er foreløbig backend-intern; frontenden får senere en afgrænset visningskontrakt.

## Referencefiler

- `samples/xml/centrano-sanitized.xml` er et lille, manuelt renset strukturelt udsnit baseret på den analyserede Centrano-kilde. Det indeholder bl.a. manglende EAN, tom vejledende pris og nulværdier.
- `samples/csv/alternate-supplier.csv` er en konstrueret, strukturelt anderledes semikolonsepareret kilde med separate farve- og størrelseskolonner samt en citeret værdi med komma.

Filerne er testdata og dokumenterer ikke fuld leverandørkompatibilitet. Først når begge parsere og mappingprofiler fører filerne til den samme normaliserede model, er den tilsigtede generiske arkitektur demonstreret.

## CSV-parser

MVP-parseren bruger `csv-parse` og kræver, at kaldet vælger komma eller semikolon som separator. Automatisk gæt af separatoren er fravalgt, så importens fortolkning er synlig og reproducerbar.

Første ikke-tomme række er kolonneoverskriften. Kolonnenavne trimmes og skal være udfyldte og unikke, og alle datarækker skal have samme antal felter. Parseren understøtter citerede værdier, UTF-8 BOM og tomme linjer. Ydre mellemrum i feltværdier bevares, så en eventuel trimning bliver en eksplicit og sporbar transformation. Parseren konverterer kun den præcist tomme streng til `null`; typer, enheder og forretningsbetydning hører fortsat til mapping- og normaliseringslaget.

## XML-parser

MVP-parseren bruger `fast-xml-parser` og kræver en eksplicit, punktsepareret poststi som `data.product`. Det sidste element kan gentages og bliver til én rå post pr. forekomst. Simple attributter skrives med `@`, eksempelvis `@id`, mens simple underfelter flades til stier som `dimensions.weight`.

Rå XML-værdier forbliver tekst, og tomme eller manglende felter bliver `null`. Feltstier må højst have to segmenter inden for en post. Namespaces, `DOCTYPE`, brugerdefinerede entities, mixed content, gentagne felter i samme post og dybere strukturer afvises. Grænserne gør parsing reproducerbar og undgår, at MVP'en lover vilkårlig XML-understøttelse.
