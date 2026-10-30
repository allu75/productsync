# Analyse af Centrano XML-katalog

## Kilde og håndtering

- **Analyseret:** 30. oktober 2026
- **Kilde:** XML-katalog downloadet af brugeren fra Centrano.
- **Original fil:** `catalog (1).xml`, cirka 3,1 MB.
- **Repositorypolitik:** Originalfilen kopieres ikke til repositoryet. Kun strukturelle fund og senere et lille, kontrolleret testudsnit gemmes i projektet.

Analysen beskriver én konkret leverandørkilde og anvendes som referencecase. Den må ikke behandles som bevis for, at alle leverandørfeeds har samme struktur eller betydning.

Andre leverandørers XML- og CSV-feeds kan være strukturelt forskellige. Feltnavne som `group_id`, `model` og `in_stock` er derfor kildespecifikke input—not navne, som den normaliserede domænemodel skal bygges omkring.

## Omfang

| Måling | Resultat |
|---|---:|
| Produkt-/variantposter | 7.198 |
| Unikke `group_id` | 2.646 |
| Gennemsnitlige poster pr. gruppe | 2,72 |
| Grupper med én post | 1.216 |
| Grupper med flere poster | 1.430 |
| Grupper med mere end 10 poster | 62 |
| Største gruppe | 40 poster |

`group_id` fungerer i feedet som gruppering af poster, mens `model` er unik for alle 7.198 poster. Det understøtter ProductSyncs skelnen mellem et hovedprodukt/en produktgruppe og de enkelte varianter.

## XML-struktur

Rodstrukturen er:

```xml
<data>
  <product>
    <group_id>...</group_id>
    <model>...</model>
    <product_name>...</product_name>
    <in_stock>...</in_stock>
    <price>...</price>
    <srp>...</srp>
    <ean>...</ean>
    <suggested_offer>...</suggested_offer>
    <dimensions>
      <depth>...</depth>
      <width>...</width>
      <height>...</height>
      <volume>...</volume>
      <weight>...</weight>
    </dimensions>
  </product>
</data>
```

Alle poster har `group_id`, `model`, `product_name`, `in_stock`, `price`, `srp` og alle fem dimensionsfelter. `ean` er valgfrit, og `suggested_offer` forekommer på et mindre antal poster.

Feedet indeholder ikke beskrivelser, tekniske specifikationer, billeder, brand eller kategori. Disse oplysninger findes på leverandørens webvisning, men ikke i denne konkrete XML-kilde. ProductSync må derfor skelne mellem data, der findes i feedet, og data, der findes andre steder.

## Identifikatorer

| Måling | Resultat |
|---|---:|
| Unikke modeller/SKU'er | 7.198 |
| Manglende modeller/SKU'er | 0 |
| Dublerede modeller/SKU'er | 0 |
| EAN-værdier | 7.010 |
| Manglende EAN | 188 |
| Dublerede EAN-værdier | 0 |
| Tilstedeværende EAN med ugyldigt GTIN-kontrolciffer | 0 |

Fundene støtter den valgte matchrækkefølge: EAN først og model/SKU derefter. De 188 poster uden EAN viser samtidig, at EAN ikke kan være eneste matchmetode.

## Produktnavne og varianter

Variantoplysninger er ofte indlejret i produktnavnet, eksempelvis:

```text
Supreme Turbo 33 Nylon Støvle (Army Green|37)
```

Feedet har ikke særskilte felter for farve og størrelse i denne post. En generisk motor bør ikke antage, at tekst i parentes altid kan opdeles sikkert. I MVP'en kan `group_id` og de individuelle modeller bruges til gruppering og identifikation, mens udledning af strukturerede variantattributter fra produktnavnet kræver en dokumenteret, leverandørspecifik regel eller manuel mapping.

## Lager

`in_stock` har heltalsværdier fra 0 til 20:

- 565 poster har værdien `0`.
- 2.929 poster har værdien `20`.
- Der findes præcis 21 forskellige værdier: 0–20.

Den store koncentration ved 20 og fraværet af højere værdier indikerer, at `20` sandsynligvis betyder "20 eller flere" frem for en præcis beholdning. Dette er en inferens, som bør bekræftes med leverandørens dokumentation. ProductSync bør indtil da behandle feltet som tilgængelighed eller en begrænset lagerindikator—not som en præcis lagerbeholdning.

## Priser

- `price` forekommer på alle poster og kan fortolkes med dansk talformat og `kr`.
- `srp` forekommer som element på alle poster, men er tom på 18 poster.
- `suggested_offer` har en værdi på 780 poster.
- To poster har en numerisk `srp`, der er lavere end `price`.

Det bekræfter behovet for at:

- opbevare leverandørpris og vejledende salgspris som forskellige felter,
- parse dansk decimal- og tusindtalsformat eksplicit,
- tillade manglende værdier,
- validere mistænkelige prisrelationer og vise dem som datakvalitetsadvarsler,
- undgå at bruge `srp` som webshoppens salgspris uden medarbejderens beslutning.

## Dimensioner og datakvalitet

Alle poster indeholder `depth`, `width`, `height`, `volume` og `weight`, men en tilstedeværende værdi er ikke nødvendigvis meningsfuld:

| Felt | Mangler | Har værdien 0 |
|---|---:|---:|
| Dybde | 0 | 122 |
| Bredde | 0 | 122 |
| Højde | 0 | 122 |
| Volumen | 0 | 865 |
| Vægt | 0 | 750 |

ProductSync skal derfor skelne mellem:

- manglende XML-element,
- tom værdi,
- værdien nul,
- en plausibel positiv værdi.

Nul må ikke automatisk overskrive en eksisterende positiv PrestaShop-værdi uden en eksplicit feltregel og brugerens kontrol.

## Kravmæssige konsekvenser

1. MVP'en bør kunne analysere mindst 7.500 variantposter i én import, så referencefilen kan behandles med margin.
2. `group_id` skal kunne mappes til ProductSyncs eksterne grupperingsreference.
3. `model` skal mappes til variantens SKU/varenummer.
4. `ean` skal være valgfrit, men valideres som GTIN, når det findes.
5. Prisparseren skal forstå værdier som `1.299,00 kr`.
6. Lagerfeltet skal modelleres som begrænset leverandørinformation, indtil betydningen af værdien 20 er bekræftet.
7. Nulværdier i dimensioner og vægt skal give en datakvalitetsvurdering frem for ukritisk opdatering.
8. Feedets manglende beskrivelser, billeder og specifikationer skal vises som kildebegrænsning—not som tomme værdier, der rydder eksisterende data.

## Åbne undersøgelser

- Bekræfter Centrano, at `in_stock = 20` betyder 20 eller flere?
- Hvilke enheder anvendes for dybde, bredde, højde, volumen og vægt?
- Er `price` eksklusive eller inklusive moms, og hvilken valuta er implicit?
- Er `group_id` stabil over tid og unik for et produkt på tværs af feedversioner?
- Findes beskrivelser, billeder og specifikationer i et separat feed eller API?
- Hvordan skal `suggested_offer` fortolkes for webshoppens forretningsregler?
