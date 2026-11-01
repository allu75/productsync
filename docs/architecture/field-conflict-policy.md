# Feltvis konfliktpolitik

## Formål

Konfliktmotoren sammenligner en eksisterende, normaliseret destinationsværdi med en normaliseret leverandørværdi. Den afgør, hvordan forskellen må præsenteres og behandles, men foretager ingen lagring eller skrivning til PrestaShop.

Implementationen ligger i `apps/api/src/conflicts/field-comparison.ts`. Alle forskelle har `keep-existing` som standardhandling. Leverandørværdien anvendes aldrig automatisk.

## Forudsætning: afklaret match

Feltforskelle kan kun åbnes for behandling efter et sikkert automatisk eller manuelt bekræftet match. Ved et uafklaret match bliver forskellen `blocked`, og den eneste tilladte handling er at bevare den eksisterende værdi.

## Feltkategorier

| Feltgruppe | Klassifikation | Tilladt behandling |
|---|---|---|
| Tekniske specifikationer, mål og vægt | `review` | Bevar eller anvend leverandørværdi; kan senere godkendes samlet som `technical-data` |
| Beskrivelse | `explicit-approval` | Særskilt godkendelsesgruppe; eksisterende værdi er standard |
| Indkøbspris | `explicit-approval` | Særskilt godkendelsesgruppe; valuta og momsgrundlag skal være kendt |
| Salgspris og kategorier | `protected` | Kun bevar eksisterende værdi |
| Eksisterende EAN og billeder | `protected` | Leverandørdata må ikke erstatte eller fjerne værdien |
| Manglende EAN eller billeder | `explicit-approval` | Må foreslås efter afklaret match og kræver aktiv godkendelse |
| Leverandørlager | `informational` | Kan vises, men kan ikke indgå som PrestaShop-lagerændring i MVP'en |

Hvis leverandørværdien mangler, dannes der ikke et forslag om at rydde destinationsfeltet. Ens værdier klassificeres som uændrede.

## Resultatkontrakt

Hver sammenligning bevarer:

- feltets navn,
- eksisterende værdi og leverandørværdi,
- matchgrundlagets sikkerhed,
- klassifikation og maskinlæsbar årsag,
- eventuel godkendelsesgruppe,
- standardhandling og tilladte handlinger.

Kontrakten er grundlag for den senere sammenligningsvisning, konfliktbeslutninger og ændringsplan. En efterfølgende beslutningsservice skal tilføje bruger-id og tidspunkt og må ikke omgå `protected`, `informational` eller `blocked`.

## Konfliktbeslutninger

`apps/api/src/conflicts/conflict-decision.ts` registrerer et konkret valg som enten `keep-existing` eller `use-supplier`. Handlingen valideres mod sammenligningens `allowedActions`; en manipuleret kommando kan derfor ikke anvende leverandørværdien på et låst, informativt eller blokeret felt.

Brugerkommandoen indeholder kun handling og en valgfri note. Backenden leverer beslutnings-id, importkørsel, kandidat, kildevariant, PrestaShop-destination, bruger-id og tidspunkt. Den valgte værdi gemmes eksplicit sammen med et uafhængigt øjebliksbillede af hele sammenligningen.

Dette lag lagrer endnu ikke beslutningen. Den senere service skal persistere den transaktionelt og sikre, at klienten ikke kan levere sin egen auditidentitet eller omgå feltpolitikken.

## Afgrænsning

Værdierne skal være normaliseret før sammenligning. Første version sammenligner dem strukturelt og foretager ikke skjult HTML-normalisering, afrunding, valutakonvertering eller semantisk sammenligning af fritekst. Sådanne regler skal være eksplicitte og felt- eller leverandørspecifikke, hvis de senere tilføjes.
