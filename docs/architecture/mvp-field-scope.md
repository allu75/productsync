# Endelig feltafgrænsning for MVP'en

## Formål

Dokumentet fastlægger, hvilke produktdata ProductSync faktisk understøtter i MVP'en. Det skelner mellem fem forskellige niveauer, som ikke må blandes sammen:

1. data, der kan importeres og normaliseres,
2. data, der bruges til produktmatch,
3. data, der kan sammenlignes og indgå i en ændringsplan,
4. data, der faktisk kan skrives til et eksisterende PrestaShop-produkt,
5. data, der kan indgå ved oprettelse af en ny restriktiv produktkladde.

Et felt er ikke automatisk skrivbart, blot fordi ProductSync kan læse eller vise det.

## Samlet feltmatrix

| Feltgruppe | Import/normalisering | Match | Sammenligning og plan | Eksisterende produkt | Ny restriktiv kladde |
|---|---|---|---|---|---|
| Produkt-/gruppereference | Ja | Hjælper gruppering, ikke automatisk variantmatch | Nej | Ingen executor | Ja, som unik hovedreference |
| Produktnavn | Ja | Nej | Ikke som almindelig feltændring | Ingen executor | Ja, obligatorisk |
| Variant-SKU | Ja | Ja, fallback efter EAN | Identificerer kildevariant | Beskyttes som identitet; ingen executor | Ja, obligatorisk og unik pr. variant |
| EAN | Ja, nullable tekst | Ja, første prioritet | Manglende EAN kan vælges; eksisterende EAN er beskyttet | Ingen executor i MVP'en | Ja, valgfri pr. variant |
| Variantattributter | Ja, navngivne værdier | Nej | Ikke som opdatering af eksisterende variant | Ingen executor | Ja, hvis hver værdi findes entydigt i PrestaShop |
| Beskrivelse | Modellen understøtter feltet | Nej | Kræver særskilt eksplicit valg | Ja, eneste generelle feltopdatering med friskheds- og efterkontrol | Ikke medtaget i den restriktive oprettelsespayload |
| Indkøbspris | Ja, aktuelt som DKK-decimal i UI-flowet | Nej | Kræver særskilt eksplicit valg | Ingen executor | Nej; ny kladde får pris `0` og skjult pris |
| Dybde, bredde og højde | Ja, normaliseret til millimeter | Nej | Politik og planmodel understøtter tekniske data | Ingen executor | Nej |
| Vægt | Ja, normaliseret til gram | Nej | Kan vurderes og vælges | Ingen generel opdateringsexecutor | Ja, som variantens vægt eller vægtpåvirkning |
| Fleksible specifikationer | Ja, som navn/værdi/enhed | Nej | Konfliktmodellen kan klassificere dem som tekniske data | Ingen executor | Nej |
| Leverandørlager | Ja, som informativ status og eventuelt antal | Nej | Kun information; kan ikke vælges som lagerændring | Nej | Nej; ny kladde efterverificeres med lager `0` |
| Billeder | Modellen og read-only-adapteren understøtter billedreferencer | Nej | Manglende billeder kan kræve aktiv beslutning; eksisterende billeder er beskyttet | Ingen uploadexecutor | Nej |
| Salgspris | Kun eventuel leverandørinformation | Nej | Beskyttet; leverandørværdi kan ikke vælges | Nej | Nej; ny kladde bruger teknisk pris `0` og `show_price=0` |
| Kategorier | PrestaShop-kontekst kan læses | Nej | Beskyttet; leverandørkategori kan ikke vælges | Nej | Kun én lokalt konfigureret standardkategori, ikke leverandørens kategori |
| Brand/producent | Feltet findes i den brede model og PrestaShop-konteksten kan læses | Nej | Ikke med i det udførte konfliktflow | Ingen executor | Nej |
| Volumen | Mulig normaliseret Should-værdi | Nej | Ikke med i det udførte konfliktflow | Ingen executor | Nej |

## Prioritering

### Implementeret kerne

- Gruppereference, produktnavn, SKU, EAN, variantnavn og navngivne attributter.
- Dybde, bredde, højde og vægt med eksplicit enhed.
- Indkøbspris som decimalværdi i det afgrænsede lokale DKK-flow.
- Leverandørlager som informativ status.
- Fleksible tekniske specifikationer uden globale, kategori-specifikke kolonner.
- Rå kildeværdi, kildeplacering og transformationsspor til forklaring af resultatet.

### Match og konflikter

- Variantniveau er matchniveauet.
- EAN anvendes først, derefter unik SKU. Modstridende identifikatorer kræver manuelt valg.
- EAN, indkøbspris, vægt og leverandørlager er ført gennem den afsluttende brugerrettede sammenligning.
- Den generelle konflikt- og planmodel har desuden politik for beskrivelse, tekniske data, mål, billeder, salgspris og kategorier.

### Faktisk skriveunderstøttelse

- **Eksisterende produkter:** Kun standardproduktets beskrivelse har en implementeret generel executor med versionskontrol, genlæsning, minimal `PATCH` og efterverifikation.
- **Nye produkter:** Én komplet, godkendt produktkladde kan oprettes med navn, hovedreference, lokalt konfigurerede PrestaShop-standarder og en eller flere varianter med SKU, valgfri EAN, egenskaber og vægt.
- Feltændringer og produktoprettelser udføres i separate kørsler.
- Produktoprettelse er deaktiveret som standard med `PRESTASHOP_PRODUCT_CREATE_ENABLED=false`.

## Regler for nye produkter

En ny produktkladde kræver:

- et produktnavn,
- en unik hovedreference,
- mindst én variant med unik SKU,
- entydige eksisterende PrestaShop-egenskabsværdier ved kombinationer,
- en gyldig lokal standardkategori, butik, sprog og momsregelgruppe.

Kladder oprettes altid med:

- `active = false`,
- `visibility = none`,
- `available_for_order = false`,
- `show_price = false`,
- pris `0`,
- lager `0` i det efterverificerede testforløb.

ProductSync opretter ikke automatisk globale egenskaber, kategorier eller salgspriser. Endelig faglig kontrol og aktivering foretages direkte i PrestaShop.

## Bevidste fravalg

- Leverandørens pris bliver ikke automatisk webshoppens salgspris.
- Leverandørens lager bliver ikke PrestaShop-beholdning.
- Leverandørens kategori bliver ikke automatisk PrestaShop-kategori.
- Eksisterende EAN, billeder, salgspris og kategorier erstattes ikke af leverandørdata.
- Tekniske specifikationer modelleres fleksibelt som navn/værdi/enhed; MVP'en definerer ikke kategori-specifikke typer for eksempelvis hårdhed, akseldiameter eller materiale.
- Billeddownload, rettighedskontrol, dubletkontrol og upload er ikke en del af MVP'ens skriveflow.
- Brand, volumen, vejledende pris og kampagnepris er ikke en del af det udførte synkroniseringsflow.

## Åbne faglige regler

Indkøbspris kan vises og vælges i den kontrollerede planmodel, men må ikke få en generel skriveexecutor, før valuta, momsgrundlag og eventuelle rabatbetingelser er eksplicit konfigureret. Tilsvarende kræver mistænkelige nulværdier og leverandørspecifikke lagerbetydninger en dokumenteret datakvalitetspolitik.

## Konklusion

MVP'en demonstrerer en bredere import- og beslutningsmodel end dens eksterne skriveflade. Det er bevidst: ProductSync kan forklare og godkende flere feltforskelle, men kun handlingstyper med særskilt semantik, friskhedskontrol, mindst mulige API-rettigheder og efterverifikation må udføres. Denne afgrænsning er central for påstanden om beskyttelse af eksisterende produktdata.

