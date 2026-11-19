# Normaliseret produktmodel — MVP-kontrakt

## Formål

Den normaliserede produktmodel er ProductSyncs fælles sprog mellem leverandørmapping, validering, matching, konfliktbehandling og PrestaShop-adapteren.

Leverandørfelter som Centranos `group_id`, `model` og `in_stock` må kun eksistere i kilde- og mappinglaget. Efter normalisering arbejder resten af systemet med neutrale begreber.

Modellen er implementeret som en backend-intern Zod-kontrakt i `apps/api/src/importing/normalized-product.ts`. Den er hverken en database- eller frontendkontrakt.

## Dataflow

```text
Rå CSV/XML
    ↓ parser
Kildeposter med placering og rå værdier
    ↓ leverandørprofil og mapping
Normaliserede produktgrupper og varianter
    ↓ validering
Gyldige poster + feltfejl/advarsler
    ↓ matching og sammenligning
Matchresultater + ændringsforslag + konflikter
    ↓ godkendt ændringsplan
PrestaShop-adapter
```

## Modelgrænser

Der skal skelnes mellem:

1. **Rå kildedata:** Leverandørens oprindelige tekst og struktur.
2. **Normaliserede importdata:** Fælles betydning, enheder og formater.
3. **Eksisterende destinationsdata:** Aktuelle værdier fra PrestaShop.
4. **Ændringsforslag:** Feltvise forskelle med regel og beslutning.
5. **Domæne-/databaseobjekter:** ProductSyncs egne persistente data.
6. **API-kontrakter:** Data som frontenden må se og sende.

Disse modeller må ikke blive én stor delt type.

## Normaliseret produktgruppe

En produktgruppe repræsenterer et hovedprodukt, som kan have én eller flere varianter.

| Felt | Type/betydning | MVP | Bemærkning |
|---|---|---|---|
| `supplierProfileId` | Leverandørprofil | Must | Angiver den godkendte mappingkontekst |
| `importRunId` | Importkørsel | Must | Binder kandidaten til den konkrete kørsel |
| `externalGroupReference` | Leverandørens gruppe-/hovedreference | Nullable | Fx mappet fra `group_id` |
| `mainReference` | Medarbejderens hovedreference | Nullable; Must ved oprettelse | Manuel i MVP, hvis leverandøren mangler en |
| `name` | Fælles produktnavn | Nullable; Must ved oprettelse | Variantdetaljer bør så vidt muligt holdes separat |
| `brand` | Mærke/producent | Should | Kan mangle i feedet |
| `description` | Leverandørens beskrivelse | Must, nullable | Eksisterende tekst kræver særskilt godkendelse |
| `specifications` | Fleksible tekniske attributter | Must | Navn/værdi med eventuel enhed |
| `images` | Billedreferencer | Should | Nye billeder kræver godkendelse; eksisterende erstattes ikke |
| `variants` | Én eller flere varianter | Must | Variantniveau er matchniveauet |

## Normaliseret variant

| Felt | Type/betydning | MVP | Bemærkning |
|---|---|---|---|
| `sourceRecordIndex` | Rå kildepost | Must | Knytter varianten til parserresultatet |
| `supplierSku` | Leverandørens varenummer/SKU | Nullable; Must ved oprettelse | Primær fallback efter EAN |
| `ean` | Normaliseret EAN-kandidat som tekst | Must, nullable | Checksumvalidering afgrænses særskilt; 188 poster mangler i referencefeedet |
| `name` | Variantnavn | Nullable | Må ikke være eneste automatiske matchgrundlag |
| `attributes` | Fx farve, størrelse, diameter | Must | Liste af normaliserede navn/værdi-par |
| `description` | Variantbeskrivelse | Could | Kun hvis kilden skelner mellem gruppe og varianttekst |
| `dimensions.depthMillimeters` | Dybde i millimeter | Must, nullable | Nul bevares, men er ikke automatisk en gyldig opdatering |
| `dimensions.widthMillimeters` | Bredde i millimeter | Must, nullable | Enheden fremgår af feltnavnet |
| `dimensions.heightMillimeters` | Højde i millimeter | Must, nullable | Enheden fremgår af feltnavnet |
| `dimensions.weightGrams` | Vægt i gram | Must, nullable | Enheden fremgår af feltnavnet |
| `dimensions.volumeCubicCentimeters` | Volumen i cm³ | Should, nullable | Kan beregnes eller leveres; oprindelse skal kendes |
| `purchasePrice` | Leverandør-/indkøbspris | Should, nullable | Beløb, valuta og momsgrundlag skal være eksplicit |
| `suggestedRetailPrice` | Vejledende pris | Could, nullable | Må ikke overskrive webshoppens salgspris |
| `suggestedOfferPrice` | Leverandørens kampagneforslag | Could, nullable | Betydning skal dokumenteres |
| `supplierStock` | Leverandørtilgængelighed | Must, nullable | Informativ i MVP; skriver ikke PrestaShop-lager |
| `images` | Variantbilleder | Should | Kræver manuel godkendelse ved manglende billeder |

## Fleksible specifikationer

Tekniske specifikationer varierer mellem produktkategorier og repræsenteres foreløbigt som:

```text
Navn: Hjul hårdhed
Værdi: 88
Enhed: A
```

Hver specifikation skal mindst have:

- et normaliseret visningsnavn,
- en værdi,
- en valgfri enhed,
- reference til kildens felt og rå værdi.

MVP'en skal ikke forsøge at skabe en global datatype eller databasekolonne for enhver tænkelig produktegenskab.

## Penge

Et pengebeløb må ikke repræsenteres som et JavaScript-decimaltal eller en leverandørformateret tekststreng efter normalisering. Det består af:

```text
Decimaltekst: "649.50"
Valuta: DKK
Momsgrundlag: ukendt | eksklusive_moms | inklusive_moms
```

Værdier som `649,50 kr` bevares samtidig som rå kildeværdi til sporbarhed.

## Leverandørlager

Lagerinformationen må ikke antages at være en præcis beholdning. Den normaliserede model skal kunne udtrykke:

```text
Status: unavailable | limited | available | unknown
Rapporteret antal: 0..n eller ukendt
Er minimum/cap: ja/nej/ukendt
Kildetidspunkt: tidspunkt eller ukendt
```

For Centrano tyder værdien `20` på "20 eller flere". Det skal være en leverandørspecifik mappingregel, ikke global logik.

## Billeder

Et billedforslag skal mindst kunne indeholde:

- kilde-URL eller anden kildeidentitet,
- tilknytning til produktgruppe eller variant,
- foreslået rækkefølge,
- eventuel alt-tekst,
- status for hentning og validering.

Originale URL'er må ikke antages at være permanente. Download, rettigheder, format, størrelse og dubletkontrol kræver særskilte regler.

## Kildeproveniens

ProductSync skal kunne forklare en normaliseret værdi. Proveniens gemmes separat fra produktværdierne og indeholder:

```text
Normaliseret feltsti
Kildepostens indeks
Kilde-feltnavn
Rå værdi
Valgt transformation
```

Det understøtter fejlfinding, mappingforhåndsvisning og audit.

## Feltstatus efter normalisering

Efter normalisering kan valideringslaget klassificere et felt som:

- `valid` — kan anvendes videre,
- `missing` — kilden leverede ikke værdien,
- `invalid` — værdien kan ikke valideres,
- `warning` — værdien kan anvendes, men er mistænkelig.

`protected` og `requires_approval` hører til den senere sammenlignings- og ændringsplansmodel, ikke til den normaliserede kildeværdi.

Manglende kildeelement og værdien nul er ikke det samme.

Den samlede regel for manglende, ugyldige og mistænkelige nulværdier findes i `data-quality-policy.md`.

## Første MVP-feltliste

Den oprindelige modelbredde nedenfor beskriver kandidatmodellen. Den endelige afgrænsning af import, match, konfliktbehandling og faktisk skriveunderstøttelse findes i `mvp-field-scope.md`.

### Must

- Leverandør og importkørsel
- Produktgruppe/reference
- Produktnavn, når kilden leverer det; obligatorisk ved oprettelse
- Hovedreference og variant-SKU; obligatoriske ved oprettelse
- EAN, hvis tilgængeligt
- Variantattributter
- Beskrivelse, hvis tilgængelig
- Tekniske specifikationer
- Dybde, bredde, højde og vægt
- Leverandørlager som information
- Rå kildeværdi og fejlplacering

### Should

- Brand
- Indkøbspris med valuta/momsgrundlag
- Volumen
- Produkt- og variantbilleder

### Could

- Vejledende salgspris og kampagneforslag som informationsfelter
- Avancerede billedmetadata
- Kategori-specifikke, stærkt typede specifikationsmodeller

### Won't i MVP'en

- Leverandørdata som automatisk webshopsalgspris
- Leverandørens kategori som automatisk PrestaShop-kategori
- Leverandørlager som automatisk PrestaShop-beholdning
- En global fast kolonne for enhver teknisk specifikation

## Kontekstafhængige minimumskrav

- **Matching:** Ufuldstændige kandidater må fortsætte til klassificering og eventuel manuel vurdering. EAN og SKU er tekst og valideres særskilt.
- **Opdatering:** Kun de foreslåede felter behøver være til stede og gyldige; et sikkert eller manuelt bekræftet variantmatch kræves senere.
- **Oprettelse:** Produktnavn, unik hovedreference og mindst én variant med unik SKU er obligatoriske. PrestaShop-adapterens restriktive kladdepolitik gælder derudover.

## Åbne designspørgsmål

- Hvordan navngives og normaliseres variantattributter på tværs af leverandører?
- Skal billeder være Should eller flyttes til en senere version, hvis tiden bliver knap?
- Hvor længe opbevares rå importdata og feltproveniens?
