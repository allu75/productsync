# MVP-evaluering

## Formål og vurderingsgrundlag

Denne evaluering sammenholder ProductSync med problemformuleringen og de tre succeskriterier i `REQUIREMENTS.md`: pålidelig synkronisering, beskyttelse af eksisterende produktdata og understøttelse af konflikthåndtering.

Vurderingen er en status på den nuværende prototype, ikke en påstand om produktionsmodenhed. Den bygger på automatiserede tests, databasekontroller, afgrænsede live-tests mod PrestaShop 9.2.1 og en iterativ brugertest med én deltager. Resultater fra én deltager kan beskrive konkrete problemer og forbedringer, men kan ikke generaliseres statistisk.

Status anvendes sådan:

- **Opfyldt:** kriteriet er demonstreret med relevant evidens i den aftalte MVP-afgrænsning.
- **Delvist opfyldt:** centrale dele virker, men væsentlig ende-til-ende- eller evalueringsevidens mangler.
- **Ikke dokumenteret:** funktionen eller den krævede evidens er endnu ikke tilstrækkelig.

## Samlet konklusion

ProductSync demonstrerer et sammenhængende og sikkerhedsorienteret integrationsflow fra leverandørfil til godkendt ændringsplan og kontrolleret synkroniseringskørsel. Prototypen viser dermed, at problemformuleringens tilgang er teknisk og brugsmæssigt realistisk: leverandørdata kan normaliseres, matches og sammenlignes, mens feltpolitik, eksplicitte valg, friskhedskontrol og auditspor begrænser utilsigtede ændringer.

Problemformuleringen er **dokumenteret besvaret inden for MVP-afgrænsningen**, men ikke som dokumentation for produktionsmodenhed. De stærkeste resultater er fejlisolering, selektivt genforsøg, kapacitet, credential- og feltbeskyttelse, friskhedskontrol, auditspor samt restriktiv oprettelse af nye produkter. Den afsluttende kvalitative test supplerer dette med et gennemført forløb for tvetydigt match, ændringsplan og sikkert genforsøg efter iteration. Begrænsningerne er især én deltager, et lokalt testmiljø og separate kørsler for feltændringer og produktoprettelser.

## 1. Pålidelig synkronisering — delvist opfyldt

| Succeskriterium | Status | Evidens og begrænsning |
|---|---|---|
| Kun eksplicit godkendte og gemte planhandlinger må sendes til PrestaShop | Delvist opfyldt | En flerhandlingsintegrationstest beviser præcis ét executor-kald pr. godkendt beskrivelsessnapshot og nul kald ved ændret snapshot. Blandede planer med både feltændringer og produktoprettelser er endnu ikke dækket som én kørsel. |
| Hver handling får korrekt slutstatus | Opfyldt | Livscyklus og repositories beregner `completed`, `partially-failed` eller `failed` ud fra de gemte handlingsresultater. |
| Produktspecifikke fejl isoleres | Opfyldt | Integrationstesten for delvis fejl bevarer en uafhængig succes og registrerer den anden handling som fejlet. Ugyldige importposter isoleres tilsvarende før match. |
| Genforsøg må ikke gentage succesfulde handlinger | Opfyldt | Et genforsøg oprettes som en ny sammenkædet kørsel med kun `failed`/`blocked` handlinger. Repositorykontrollen og integrationstesten verificerer dette. |
| Mindst 7.500 poster uden datatab eller nedbrud | Opfyldt | Den deterministiske test behandler 7.500 poster og kontrollerer optællinger samt første og sidste normaliserede variant. Målt isoleret til 408 ms og 229,8 MiB maksimal RSS; den senest registrerede samlede parallelle regression målte 781 ms og 209,9 MiB. |
| Restriktiv oprettelse af nyt produkt og varianter | Opfyldt i testmiljøet | Simuleret MySQL-forløb og en særskilt live-test mod PrestaShop 9.2.1 verificerede en inaktiv, skjult og ikke-bestilbar kladde med to kombinationer efter kontrolleret genforsøg. Funktionen er fortsat låst fra som standard. |

Vurderingen er derfor stærk for beskrivelsesændringer, fejlforløb, kapacitet og idempotent genforsøg. Blandet udførelse af feltændringer og produktoprettelser er accepteret som en bevidst MVP-afgrænsning: handlingstyperne udføres i separate kørsler med hvert sit entydige resultat og auditspor.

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

## 3. Understøttelse af konflikthåndtering — opfyldt i den testede MVP

Den første brugertest viste, at det oprindelige flow var for informationstungt. Testen måtte afbrydes, og opgaven om kolonneforståelse krævede hjælpeniveau 3. Efter omstrukturering til fire faser, konkrete forklaringer og valgfrie tekniske detaljer blev samme område først gennemført på fire minutter med hjælpeniveau 1 og senere uden yderligere hjælp.

Testpersonen gennemførte derefter fase 3 uden hjælp, valgte to ikke-matchede poster som nye produkter og godkendte ændringsplanen i fase 4 uden hjælp. Det samlede fire-fase-flow blev på et tidspunkt gennemført på seks minutter. Resultaterne dokumenterer en tydelig forbedring for denne deltager og viser værdien af gradvis information og få relevante valg.

Den afsluttende målrettede test dækkede derefter de resterende risici. Det første forsøg viste, at deltageren ikke kunne se, hvorfor EAN og SKU gjorde et match tvetydigt, og rullemenuerne gjorde konsekvenserne uklare. Efter at grænsefladen viste de relevante kandidater og mærkede dem med `EAN peger hertil` og `SKU peger hertil`, gennemførte deltageren matchvalget uden yderligere hjælp. Deltageren gennemgik derefter ændringsplanen på cirka ét minut uden hjælp og forberedte på cirka tre minutter et genforsøg med kun den ene ikke-gennemførte handling. Genforsøget blev ikke startet.

Testen afdækkede også reelle tekniske fejl i genindlæsning af tekstbaserede konfliktværdier, håndtering af overflødige tidligere feltvalg og visning af historiske planer med ældre dokumentformat. Fejlene blev reproduceret og rettet under iterationen. Det styrker evalueringen, fordi det realistiske forløb ikke alene bekræftede happy path, men også fandt fejl ved grænserne mellem database, plan og historik.

Evidensen er fortsat kvalitativ og begrænset til én deltager. Hele feltpolitikkens bredde blev ikke brugertestet, og deltageren udtrykte lidt usikkerhed om, hvorvidt den allerede gennemførte handling ville blive gentaget. Brugerunderstøttelsen vurderes derfor som opfyldt for det testede MVP-forløb, men resultatet kan ikke generaliseres statistisk.

## Tværgående kvalitetsbevis

Den seneste samlede lokale kørsel bestod med:

- API: 71 testfiler og 367 tests,
- web: 9 testfiler og 42 tests,
- contracts: 2 testfiler og 2 tests,
- browser: 4 Playwright-tests.

CI/Actions var efterfølgende grøn. Testmængden er ikke i sig selv et kvalitetsbevis; dens værdi ligger i sporbarheden til konkrete risici og succeskriterier.

## Rester før aflevering

Den samlede regressionssuite og CI er kørt efter fejlrettelserne fra den afsluttende brugertest. Rapporten skal fortsat fastholde de afkræftende fund, MVP-afgrænsningerne og begrænsningen til én deltager. Bilagsudvælgelsen og den resterende afleveringskontrol er samlet i `docs/report/appendix-index.md`.

Should-funktioner som HTTPS-import, CSV-eksport og kontrolleret rollback kan fortsat afgrænses væk uden at blokere MVP-konklusionen, hvis fravalget beskrives tydeligt.
