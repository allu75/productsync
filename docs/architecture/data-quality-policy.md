# Datakvalitetspolitik for manglende, ugyldige og mistænkelige værdier

## Formål

Politikken fastlægger, hvordan ProductSync skelner mellem en manglende værdi, en ugyldig værdi og en gyldig, men mistænkelig værdi. Formålet er at undgå både skjult datatab og fagligt forkerte ændringer.

## Grundregel

`null`, tom tekst og tallet `0` har forskellig betydning:

- **Manglende (`null`):** Leverandøren har ikke leveret en anvendelig værdi.
- **Ugyldig:** Leverandøren har leveret en værdi, men den kan ikke fortolkes efter den valgte mapping og transformation.
- **Mistænkelig nulværdi (`0`):** Værdien kan teknisk fortolkes, men kan være en placeholder eller fagligt usandsynlig.
- **Gyldig nulværdi:** Nul har en kendt, dokumenteret betydning for den konkrete leverandør og det konkrete felt.

ProductSync må ikke ændre `0` til `null`, gætte en anden værdi eller afvise nul alene på baggrund af tallet. Den rå værdi og dens kilde bevares.

## Klassifikation pr. feltgruppe

| Felt | `null` | `0` | Standardbehandling |
|---|---|---|---|
| Vægt og fysiske mål | Mangler | Mistænkelig, medmindre leverandørprofilen dokumenterer nul som fagligt gyldigt | Bevar værdien i preview; kræv eksplicit vurdering før en eksisterende ikke-nul værdi kan erstattes |
| Volumen | Mangler | Mistænkelig, især når andre mål findes | Kun information i MVP'en |
| Indkøbspris | Mangler | Mistænkelig, medmindre gratis vare er en dokumenteret forretningscase | Kræver eksplicit valg og kendt valuta/moms; ingen skriveexecutor i MVP'en |
| Vejledende salgs-/kampagnepris | Mangler | Mistænkelig | Information; må aldrig blive PrestaShop-salgspris automatisk |
| Rapporteret lagerantal | Ukendt antal | Kan være gyldigt “intet lager” | Betydningen afgøres sammen med leverandørens lagerstatus og mappingregel; ændrer ikke PrestaShop-lager |
| EAN/SKU | Mangler | Teksten `"0"` er ikke en numerisk nulværdi, men normalt en ugyldig eller mistænkelig identifikator | Behandles som tekst; må ikke automatisk matches uden at bestå identifikatorreglerne |
| Prisplaceholder på ny kladde | Ikke relevant | Teknisk sikkerhedsstandard | Ny restriktiv kladde får pris `0` og skjult pris; det er ikke en godkendt salgspris |
| Variantens vægtpåvirkning i PrestaShop | Mangler ikke nødvendigvis | Kan være gyldigt, når hovedproduktet bærer vægten | Sammenligning skal bruge den dokumenterede PrestaShop-semantik og ikke tolke nul som manglende |

## Regler i import og preview

1. Tom tekst kan kun blive `null` gennem den synlige transformation `empty-to-null`.
2. Numeriske transformationer bevarer `0` som tallet nul.
3. En ufortolkelig værdi bliver en lokal feltfejl med post, kildefelt og rå værdi.
4. En mistænkelig nulværdi må fortsætte til preview, men må ikke skjules som en manglende værdi.
5. Uafhængige poster og felter må fortsætte, når det berørte felt ikke er obligatorisk for den aktuelle handling.

Den eksisterende model og tests dokumenterer allerede, at nul, `null` og proveniens bevares som forskellige værdier.

## Regler ved match og konflikter

- Nulværdier må ikke bruges som EAN- eller SKU-match gennem numerisk lighed.
- En manglende leverandørværdi skaber ikke et forslag om at rydde en eksisterende PrestaShop-værdi.
- En vægt på `0`, som afviger fra en eksisterende vægt, behandles som en synlig forskel med **Behold eksisterende** som standard.
- Leverandørværdien kan kun komme med i planen efter et sikkert eller manuelt bekræftet match og et eksplicit valg.
- Beskyttede og informative felter forbliver låst uanset nulværdien.

## Leverandørspecifik bekræftelse

En leverandørprofil kan først klassificere nul som fagligt forventet, når betydningen er dokumenteret for:

- det konkrete kildefelt,
- enheden,
- den relevante produktkategori eller leverandørkontekst,
- forskellen mellem “ukendt”, “ikke relevant” og faktisk nul.

En sådan regel må påvirke advarslen, men må ikke omgå feltpolitik, matchkrav, godkendelse eller friskhedskontrol.

## Brugerrettet visning

Previewet skal vise:

- oprindelig værdi `0`,
- fortolket værdi og enhed,
- en advarsel som “Værdien er 0 og bør kontrolleres”, når feltpolitikken klassificerer den som mistænkelig,
- den eksisterende PrestaShop-værdi ved konflikter,
- **Behold eksisterende** som standard.

Den nuværende MVP bevarer og sammenligner nul korrekt, men har ikke en selvstændig visuel advarselskode for alle mistænkelige nulværdier. Det er en dokumenteret begrænsning; sikkerheden ligger foreløbigt i den synlige sammenligning og det eksplicitte valg.

## Acceptkriterier for en senere fuld advarselsfunktion

- `null`, ugyldig tekst og `0` giver tre forskellige resultater.
- En leverandørprofil kan ikke globalt erklære alle nulværdier gyldige.
- Advarslen viser felt, rå værdi, enhed og kildeplacering.
- Et mistænkeligt nul bliver aldrig automatisk valgt som leverandørværdi.
- En dokumenteret gyldig nulværdi kan fortsætte uden falsk feltfejl.
- Tests dækker mindst vægt, mål, indkøbspris, lagerantal og tekstbaserede identifikatorer.

