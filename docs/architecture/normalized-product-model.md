# Normaliseret produktmodel — første udkast

## Formål

Den normaliserede produktmodel er ProductSyncs fælles sprog mellem leverandørmapping, validering, matching, konfliktbehandling og PrestaShop-adapteren.

Leverandørfelter som Centranos `group_id`, `model` og `in_stock` må kun eksistere i kilde- og mappinglaget. Efter normalisering arbejder resten af systemet med neutrale begreber.

Modellen er et krav- og designudkast, ikke en færdig TypeScript-, database- eller API-model.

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
| `internalId` | ProductSync-ID | Must | Stabil teknisk identitet; ikke leverandørens reference |
| `supplierId` | Leverandørprofil | Must | Angiver datakilden |
| `externalGroupReference` | Leverandørens gruppe-/hovedreference | Must, nullable | Fx mappet fra `group_id` |
| `internalMainReference` | Medarbejderens hovedreference | Must ved ny gruppe | Manuel i MVP, hvis leverandøren mangler en |
| `name` | Fælles produktnavn | Must | Variantdetaljer bør så vidt muligt holdes separat |
| `brand` | Mærke/producent | Should | Kan mangle i feedet |
| `description` | Leverandørens beskrivelse | Must, nullable | Eksisterende tekst kræver særskilt godkendelse |
| `specifications` | Fleksible tekniske attributter | Must | Navn/værdi med eventuel enhed |
| `images` | Billedreferencer | Should | Nye billeder kræver godkendelse; eksisterende erstattes ikke |
| `variants` | Én eller flere varianter | Must | Variantniveau er matchniveauet |

## Normaliseret variant

| Felt | Type/betydning | MVP | Bemærkning |
|---|---|---|---|
| `internalId` | ProductSync-ID | Must | Stabil teknisk identitet |
| `supplierSku` | Leverandørens varenummer/SKU | Must | Primær fallback efter EAN |
| `ean` | Valideret GTIN/EAN | Must, nullable | Matchnøgle; 188 poster mangler i referencefeedet |
| `name` | Variantnavn | Must | Må ikke være eneste automatiske matchgrundlag |
| `attributes` | Fx farve, størrelse, diameter | Must | Liste af normaliserede navn/værdi-par |
| `description` | Variantbeskrivelse | Could | Kun hvis kilden skelner mellem gruppe og varianttekst |
| `dimensions.depth` | Dybde | Must, nullable | Normaliseret enhed skal være kendt |
| `dimensions.width` | Bredde | Must, nullable | Nul er ikke automatisk en gyldig opdatering |
| `dimensions.height` | Højde | Must, nullable | Nul er ikke automatisk en gyldig opdatering |
| `dimensions.weight` | Vægt | Must, nullable | Foreslået intern enhed: gram |
| `dimensions.volume` | Volumen | Should, nullable | Kan beregnes eller leveres; oprindelse skal kendes |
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

Et pengebeløb må ikke repræsenteres som en formateret tekststreng efter normalisering. Det skal mindst bestå af:

```text
Beløb: 649.50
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

ProductSync skal kunne forklare en normaliseret værdi. For et felt skal systemet efter behov kunne vise:

```text
Leverandørprofil
Importkørsel
Kildepost/række eller XML-sti
Kilde-feltnavn
Rå værdi
Valgt transformation
Normaliseret værdi
Valideringsresultat
```

Det understøtter fejlfinding, mappingforhåndsvisning og audit.

## Feltstatus efter normalisering

Et felt bør kunne klassificeres som:

- `valid` — kan anvendes videre,
- `missing` — kilden leverede ikke værdien,
- `invalid` — værdien kan ikke valideres,
- `warning` — værdien kan anvendes, men er mistænkelig,
- `protected` — må ikke indgå som ændring på eksisterende produkt,
- `requires_approval` — må kun indgå efter aktiv godkendelse.

Manglende kildeelement og værdien nul er ikke det samme.

## Første MVP-feltliste

### Must

- Leverandør og importkørsel
- Produktgruppe/reference
- Internt hovedprodukt-ID
- Produktnavn
- Variant-SKU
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

## Åbne designspørgsmål

- PrestaShops tekniske API-minimum ved inaktiv oprettelse skal verificeres; ProductSyncs faglige minimum er navn, unik hovedreference og mindst én variant med unik SKU.
- Hvilke standardenheder anvendes internt for længde og volumen?
- Hvordan navngives og normaliseres variantattributter på tværs af leverandører?
- Skal billeder være Should eller flyttes til en senere version, hvis tiden bliver knap?
- Hvor længe opbevares rå importdata og feltproveniens?
