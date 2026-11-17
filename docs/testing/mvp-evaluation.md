# Foreløbig MVP-evaluering

## Formål og vurderingsgrundlag

Denne evaluering sammenholder ProductSync med problemformuleringen og de tre succeskriterier i `REQUIREMENTS.md`: pålidelig synkronisering, beskyttelse af eksisterende produktdata og understøttelse af konflikthåndtering.

Vurderingen er en status på den nuværende prototype, ikke en påstand om produktionsmodenhed. Den bygger på automatiserede tests, databasekontroller, afgrænsede live-tests mod PrestaShop 9.2.1 og en iterativ brugertest med én deltager. Resultater fra én deltager kan beskrive konkrete problemer og forbedringer, men kan ikke generaliseres statistisk.

Status anvendes sådan:

- **Opfyldt:** kriteriet er demonstreret med relevant evidens i den aftalte MVP-afgrænsning.
- **Delvist opfyldt:** centrale dele virker, men væsentlig ende-til-ende- eller evalueringsevidens mangler.
- **Ikke dokumenteret:** funktionen eller den krævede evidens er endnu ikke tilstrækkelig.

## Samlet konklusion

ProductSync demonstrerer et sammenhængende og sikkerhedsorienteret integrationsflow fra leverandørfil til godkendt ændringsplan og kontrolleret synkroniseringskørsel. Prototypen viser dermed, at problemformuleringens tilgang er teknisk og brugsmæssigt realistisk: leverandørdata kan normaliseres, matches og sammenlignes, mens feltpolitik, eksplicitte valg, friskhedskontrol og auditspor begrænser utilsigtede ændringer.

Problemformuleringen er dog kun **delvist dokumenteret besvaret** på nuværende tidspunkt. De stærkeste resultater er fejlisolering, selektivt genforsøg, kapacitet, credential- og feltbeskyttelse, friskhedskontrol, auditspor samt restriktiv oprettelse af nye produkter. De vigtigste åbne evidenshuller er den dokumenterede afgrænsning omkring blandede kørsler samt brugertest af synkroniseringsresultat, fejl og genforsøg.

## 1. Pålidelig synkronisering — delvist opfyldt

| Succeskriterium | Status | Evidens og begrænsning |
|---|---|---|
| Kun eksplicit godkendte og gemte planhandlinger må sendes til PrestaShop | Delvist opfyldt | En flerhandlingsintegrationstest beviser præcis ét executor-kald pr. godkendt beskrivelsessnapshot og nul kald ved ændret snapshot. Blandede planer med både feltændringer og produktoprettelser er endnu ikke dækket som én kørsel. |
| Hver handling får korrekt slutstatus | Opfyldt | Livscyklus og repositories beregner `completed`, `partially-failed` eller `failed` ud fra de gemte handlingsresultater. |
| Produktspecifikke fejl isoleres | Opfyldt | Integrationstesten for delvis fejl bevarer en uafhængig succes og registrerer den anden handling som fejlet. Ugyldige importposter isoleres tilsvarende før match. |
| Genforsøg må ikke gentage succesfulde handlinger | Opfyldt | Et genforsøg oprettes som en ny sammenkædet kørsel med kun `failed`/`blocked` handlinger. Repositorykontrollen og integrationstesten verificerer dette. |
| Mindst 7.500 poster uden datatab eller nedbrud | Opfyldt | Den deterministiske test behandler 7.500 poster og kontrollerer optællinger samt første og sidste normaliserede variant. Målt lokalt til 408 ms og 229,8 MiB maksimal RSS; en senere samlet parallel testkørsel målte 1.136 ms og 210,9 MiB. |
| Restriktiv oprettelse af nyt produkt og varianter | Opfyldt i testmiljøet | Simuleret MySQL-forløb og en særskilt live-test mod PrestaShop 9.2.1 verificerede en inaktiv, skjult og ikke-bestilbar kladde med to kombinationer efter kontrolleret genforsøg. Funktionen er fortsat låst fra som standard. |

Vurderingen er derfor stærk for beskrivelsesændringer, fejlforløb, kapacitet og idempotent genforsøg. Blandet udførelse af feltændringer og produktoprettelser er fortsat en dokumenteret afgrænsning.

## 2. Beskyttelse af eksisterende produktdata — delvist opfyldt

| Succeskriterium | Status | Evidens og begrænsning |
|---|---|---|
| Beskyttede felter overskrives ikke i strid med feltpolitikken | Opfyldt for den testede planramme | En samlet integrationstest fører feltpolitikken gennem konfliktbeslutning og ændringsplan. Salgspris og kategorier afviser leverandørvalg, og den godkendelige plan indeholder kun de udtrykkeligt tilladte felter. |
| Manglende EAN/billeder kræver sikkert match og aktiv godkendelse | Opfyldt | Efter et sikkert match indgår manglende EAN og billeder kun i planen, når begge har en aktiv `use-supplier`-beslutning. Uden beslutninger kan planen ikke godkendes. |
| Ingen valgt ændring bevarer eksisterende værdi | Opfyldt | Et udeladt valg skaber ingen opdatering og blokerer godkendelse. Et eksplicit `keep-existing` tælles som bevaret og udelades ligeledes fra planens opdateringer. |
| Nyere PrestaShop-værdi opdages før skrivning | Opfyldt for beskrivelsesexecutoren | En integrationstest starter fra en gemt, godkendt kørsel, genlæser en nyere beskrivelse gennem den rigtige adaptergrænse, registrerer `DESTINATION_VALUE_CHANGED` og bekræfter nul PATCH-kald. Øvrige feltexecutorer er ikke en del af den nuværende MVP. |
| Ingen credentials i fejl, logs eller auditdata | Opfyldt for de testede grænser | En samlet integrationstest fører password-, API-nøgle- og tokenmarkører gennem HTTP-, adapter- og orkestreringsfejl uden læk i svar, logs eller auditinput. |
| Gammel/ny værdi, beslutning, resultat, tid og bruger kan spores | Opfyldt | En samlet MySQL-kontrol gemmer og genlæser personlig bruger, manuel matchbeslutning, konfliktvalg med før/efter-snapshot, godkendt plan, kørsel, handling, resultat og tidsstempler gennem sammenhængende id'er. |

Sikkerhedsdesignet er konsekvent defensivt. De centrale feltbeskyttelsesregler er dokumenteret samlet frem til den godkendte plan, og beskrivelsesexecutorens friskhedskontrol er dokumenteret helt frem til et blokeret kørselsresultat uden skrivning.

## 3. Understøttelse af konflikthåndtering — delvist opfyldt

Den første brugertest viste, at det oprindelige flow var for informationstungt. Testen måtte afbrydes, og opgaven om kolonneforståelse krævede hjælpeniveau 3. Efter omstrukturering til fire faser, konkrete forklaringer og valgfrie tekniske detaljer blev samme område først gennemført på fire minutter med hjælpeniveau 1 og senere uden yderligere hjælp.

Testpersonen gennemførte derefter fase 3 uden hjælp, valgte to ikke-matchede poster som nye produkter og godkendte ændringsplanen i fase 4 uden hjælp. Det samlede fire-fase-flow blev på et tidspunkt gennemført på seks minutter. Resultaterne dokumenterer en tydelig forbedring for denne deltager og viser værdien af gradvis information og få relevante valg.

Evidensen er stadig begrænset:

- kun én deltagers iterationer er dokumenteret,
- testen dækkede ikke en realistisk tvetydig matchbeslutning,
- den dækkede ikke hele feltkonfliktpolitikken,
- den sluttede ved godkendelse og omfattede ikke synkroniseringsresultat, delvis fejl eller genforsøg.

Brugerunderstøttelsen vurderes derfor som lovende, men kun delvist opfyldt. Der bør gennemføres mindst én målrettet gentest af de resterende risikoscenarier, og resultaterne skal fortsat rapporteres kvalitativt.

## Tværgående kvalitetsbevis

Den seneste samlede lokale kørsel bestod med:

- API: 68 testfiler og 358 tests,
- web: 9 testfiler og 41 tests,
- contracts: 2 testfiler og 2 tests,
- browser: 4 Playwright-tests.

CI/Actions var efterfølgende grøn. Testmængden er ikke i sig selv et kvalitetsbevis; dens værdi ligger i sporbarheden til konkrete risici og succeskriterier.

## Prioriterede rester før endelig evaluering

1. Gennemfør brugertest af tvetydigt match, feltkonflikt, kørselsresultat og sikkert genforsøg.
2. Beslut om blandede kørsler med feltændringer og produktoprettelser skal implementeres eller fastholdes som eksplicit MVP-afgrænsning.
3. Opdatér testmatrixen og skriv den endelige vurdering med både understøttende og afkræftende fund.

Should-funktioner som HTTPS-import, CSV-eksport og kontrolleret rollback kan fortsat afgrænses væk uden at blokere MVP-konklusionen, hvis fravalget beskrives tydeligt.
