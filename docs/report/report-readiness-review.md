# Samlet afleveringskontrol for rapporten

## Status

Rapportens ti planlagte hovedkapitler foreligger som sammenhængende udkast. Efter tredje forkortelsesrunde udgør de cirka 7.201 ord eksklusive resumé, disposition, litteraturliste, bilag og øvrige projektfiler. Resumé- og abstractfilen indeholder yderligere cirka 404 ord. Tegnestimatet for resumé, abstract og kapitel 1–10 er reduceret fra cirka 119.271 til 60.238 anslag inklusive mellemrum, svarende til cirka 25,1 normalsider.

| Kapitel | Omfang |
|---|---:|
| 1. Indledning og problemfelt | 572 ord |
| 2. Krav og afgrænsning | 607 ord |
| 3. Metode | 616 ord |
| 4. Analyse af data og integration | 902 ord |
| 5. Design og arkitektur | 935 ord |
| 6. Implementering af det vertikale flow | 916 ord |
| 7. Test og resultater | 760 ord |
| 8. Brugerevaluering og iteration | 723 ord |
| 9. Diskussion | 759 ord |
| 10. Konklusion og perspektivering | 411 ord |

Kapitlerne følger problemformuleringens argument og skelner gennemgående mellem dokumenteret MVP-resultat, begrænsning og fremtidigt arbejde. Terminologien om roller, separate kørselstyper, PrestaShop-version og brugerens genforsøg er konsistent på tværs af kapitlerne.

## Kontrolleret sammenhæng

- Problemformuleringen gengives ens i indledning og konklusion.
- Den endelige rollemodel er konsekvent: planens ejer kan starte egne almindelige kørsler; administrator er ikke obligatorisk dobbeltgodkender for alle handlinger.
- Feltændringer og produktoprettelser beskrives som separate MVP-kørsler.
- Verificeret PrestaShop-version er 9.2.1; 1.7.8.11 er kun referencecase.
- Brugerevalueringen omtales som kvalitativ evidens fra én deltager og ikke som statistisk generaliserbar.
- Testantal anvendes som regressionskontekst og ikke som et selvstændigt kvalitetsbevis.
- Den isolerede kapacitetsmåling er 408 ms/229,8 MiB, mens den senest registrerede samlede parallelle regression målte 781 ms/209,9 MiB.
- Uafklaret valuta, moms, rabatgrundlag, lagerbetydning, enheder og `group_id`-stabilitet fremstilles ikke som bekræftede fakta.

## Skal færdiggøres i rapportskabelonen

### Formelle oplysninger

- [ ] Indsæt titelblad efter uddannelsens skabelon med udgangspunkt i den samlede [titelblads- og afleveringskontrol](title-page-and-submission-data.md).
- [ ] Indsæt navn, studienummer, endelig projekttitel og offentlig produkt-URL; uddannelse, hold, vejleder og frist er registreret.
- [x] Maksimum er 30 normalsider ved individuelt projekt; forside, indholdsfortegnelse, litteraturliste, kodeeksempler og bilag tæller ikke med.
- [x] Bekræft definitionen af en normalside som 2.400 tegn inklusive mellemrum og fodnoter og maksimum som 72.000 tegn for ét individuelt projekt.
- [x] Markdown-estimatet er reduceret til cirka 60.238 anslag og ligger dermed under maksimum på 72.000 og arbejdsbudgettet på 69.600.
- [ ] Kontrollér det officielle tegnantal efter samling, figurer og tabeller i rapportskabelonen.
- [x] Opret et konservativt [arbejdsbudget på 29 sider](page-budget.md), inklusive resumé, abstract, figurer og tabeller, indtil optællingsreglen er bekræftet.
- [ ] Indsæt en tydelig URL til den online tilgængelige prototype på forsiden.
- [ ] Kontrollér afleveringsdatoen 11. december 2026 og eksamensdatoen i WISEflow; projektbeskrivelsens eksamensår er kronologisk modstridende.
- [x] Kontrollér, at det [danske resumé og engelske abstract](00-resume-og-abstract.md) dækker problem, metode, resultater, konklusion og begrænsninger uden ny evidens.
- [ ] Tilpas længde og placering af resumé og abstract efter IBA's skabelonkrav og rapportens samlede tegnbudget.
- [ ] Generér indholdsfortegnelse, figurfortegnelse og bilagsoversigt i den endelige rapportskabelon.
- [ ] Kontrollér, at indholdsfortegnelsens overskrifter og sidetal er identiske med rapporten, og at alle sider er sidenummereret.
- [ ] Anvend A4, 1,5 linjeafstand, 3,5 cm topmargin, 2,5 cm venstremargin og 2,0 cm højre- og bundmargin, medmindre den institutionelle skabelon angiver andet.
- [ ] Anvend IBA's institutionelle forside ved den endelige WISEFLOW-aflevering.

Bilagskontrollen viser, at kapiteludkastene selv indeholder de centrale påstande og resultater. Bilag A–H anvendes til uddybning og sporbar dokumentation og bærer ikke rapportens argumentation alene.

### Kilder og henvisninger

- Arbejdsgrundlag: [plan for kilder og henvisninger](source-and-citation-plan.md) og [foreløbig litteraturliste](reference-list-draft.md).
- [x] Referencestandarden er fastlagt til Coventry University Harvard og indarbejdet i arbejdslisten.
- [x] Anvend Coventry University Harvard konsekvent som den konkrete eksamensbeskrivelses gældende referencestandard, også ved dokumentation af AI-anvendelsen.
- [x] Erstat interne repositoryhenvisninger i kapitelafslutninger med endelige kilde- eller bilagshenvisninger.
- [x] Tilføj primær dokumentation for metode, sikkerhed, HTTP-semantik og relevante PrestaShop-kontrakter.
- [x] Skeln tydeligt mellem eksterne kilder, egen analyse, projektartefakter og testresultater.
- [x] Kontrollér med en dokumenteret [tovejskontrol](citation-audit.md), at alle kilder i teksten findes i den foreløbige litteraturliste og omvendt.

### Figurer og tabeller

- Arbejdsgrundlag: [figurgrundlag med diagrammer, billedtekster og placering](figure-plan.md).
- [x] Udskil de tre diagrammer som selvstændige [Mermaid-figurkildefiler](figures/README.md).
- [x] Indsæt brødteksthenvisninger, placeringsmarkører og foreløbige billedtekster i kapitel 5 og 6.
- [x] Indsæt brødteksthenvisninger, placeringsmarkører og foreløbige billedtekster til de tre skærmbilleder i kapitel 8.
- Arbejdsgrundlag: [plan for tre argumentbærende og anonymiserede skærmbilleder](screenshot-plan.md).
- Arbejdsgrundlag: [samlet register over figurer og tabeller](figure-and-table-register.md).
- [ ] Indsæt et forenklet systemkontekstdiagram i arkitekturkapitlet.
- [ ] Indsæt ét dataflow fra rå fil til godkendt plan.
- [ ] Indsæt én tilstandstegning for plan, kørsel og selektivt genforsøg, hvis pladsen tillader det.
- [ ] Udvælg få læsbare skærmbilleder fra det endelige flow: tvetydigt match, feltkonflikt/plan og delvist resultat/genforsøg.
- [ ] Giv alle figurer nummer, titel, kilde og henvisning i brødteksten.
- [ ] Undgå skærmbilleder med e-mailadresse, lokale absolutte stier eller andre unødvendige personoplysninger.

### Evidens og versionsbinding

- Arbejdsgrundlag: [versions- og evidenspost til den endelige aflevering](submission-version-record.md).
- [ ] Angiv afleveringscommit eller release-tag i rapporten eller på bilagsforsiden.
- [ ] Angiv dato og miljøversioner for den afsluttende regression.
- [ ] Kontrollér, at Bilag A–H anvender samme betegnelser i tekst, indholdsfortegnelse og filnavne.
- [ ] Dokumentér AI-genererede dele tydeligt, og vedlæg prompts samt fulde AI-svar i det format, IBA accepterer. AI-log og beslutningslog kan supplere, men ikke erstatte, dette krav.
- [x] Gennemfør en foreløbig [credential- og persondatakontrol](privacy-and-credential-audit.md) af rapportens Markdown-materiale.
- [ ] Gentag credential- og persondatakontrollen på den endelige PDF, billeder, bilag og kodeleverance.
- [ ] Dokumentér brugertestens samtykke, anonymisering og databehandling, og afklar status for IBA's Research Ethics Approval Form med vejleder. Efterkonstruér ikke en forhåndsgodkendelse.

### Sproglig og argumentativ slutkontrol

- [x] Kontrollér kapiteludkastene for identiske og stærkt overlappende sætninger; kun den tilsigtede gentagelse af problemformuleringen i kapitel 1 og 10 blev fundet.
- [ ] Gentag kontrollen efter samling i rapportskabelonen, hvor overgange og placerede figurer kan skabe nye gentagelser.
- [x] Kontrollér konsekvent brug af kursiv, kodeord, danske citationstegn og statusnavne i kapiteludkastene.
- [x] Kontrollér, at observation, fortolkning og konklusion er adskilt i bruger- og testafsnit.
- [x] Kontrollér, at ingen afgrænset Should-funktion fremstilles som implementeret.
- [x] Kontrollér, at konklusionen ikke introducerer ny evidens.
- [ ] Få om muligt en anden person til at læse den samlede PDF med fokus på forståelighed og manglende forudsætninger.

## Åbne eksterne forhold

Følgende kan kun lukkes med ekstern evidens og må ellers forblive tydelige begrænsninger:

- den korrekte eksamensdato og eventuelle ændringer i WISEflow,
- titelblads-, resumé- og abstractkrav fra IBA's Canvas-vejledning; de generelle typografikrav er fundet, men den institutionelle skabelon har forrang,
- status for etisk forhåndsgodkendelse og samtykkedokumentation til brugertesten,
- formatet for AI-markering og bilaget med prompts og fulde svar,
- den endelige offentlige URL til ProductSync,
- validering af referencevirksomhedens konkrete arbejdsgang og rollefordeling,
- leverandørens valuta-, moms- og rabatgrundlag,
- betydningen af lagergrænsen 20,
- enheder for mål og vægt,
- stabiliteten af `group_id`,
- eventuelle separate feeds for beskrivelser, billeder og specifikationer.

Disse punkter må ikke udfyldes med antagelser for at gøre rapporten tilsyneladende komplet.

## Anbefalet rækkefølge

De resterende afhængigheder er samlet i den [prioriterede liste over afleveringsblokeringer](submission-blockers.md).

1. Afklar eksamensdatoen, titelbladskravene, forskningsetikken, AI-dokumentationen og den endelige offentlige produkt-URL. Normalsidebegrebet er nu bekræftet i institutionsdelen.
2. Flyt kapitlerne ind i rapportskabelonen uden at ændre argumentets rækkefølge.
3. Indsæt kildehenvisninger, figurer og bilag.
4. Bind al teknisk evidens til én afleveringscommit eller release.
5. Gennemfør samlet sproglig redigering og PDF-kontrol.
6. Kør den afsluttende regression fra den afleverede version og opdatér kun resultatfelterne, hvis målingen faktisk ændres.
