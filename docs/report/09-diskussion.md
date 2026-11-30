# Kapitel 9 — Diskussion

## 9.1 Resultaternes betydning

ProductSyncs tre mål hænger sammen, men kan ikke opfyldes af én mekanisme. Pålidelighed betyder her, at godkendelsesgrundlag, forsøgte handlinger og sluttilstand kan fastslås. Delvise fejl kan fortsat opstå, fordi systemerne ikke deler transaktion; styrken er isolering, klassifikation og selektivt genforsøg.

Databeskyttelsen består af sikker standard, feltpolitik, servergenopbygget plan, indholdsbundet godkendelse, friskhed og efterverifikation. Påstanden er stærkest for beskrivelsesopdatering og restriktiv produktoprettelse, ikke for alle felter i den brede model.

Én deltager gennemførte de tre afsluttende risikoscenarier uden hjælp. Det sandsynliggør, at konflikter kan forklares gennem lokal visning af årsag og konsekvens, men dokumenterer ikke alle medarbejderes første brug.

## 9.2 Sikkerhed og arbejdsgang

En tidlig model krævede administratorstart af alle kørsler. Funktionsadskillelsen er tydelig, men kan gøre ejeren til flaskehals i en lille virksomhed og blive rutinegodkendelse uden ekstra produktkendskab. Den endelige model lader derfor planens ejer godkende og starte almindelige understøttede handlinger, mens serveren håndhæver ejerskab og audit.

Modellen er proportional med referencecasen, men ikke bredt valideret. Større virksomheder kan kræve dobbeltgodkendelse. En produktionspolitik bør derfor afhænge af handlingstype, beløb, omfang og rolle. Almindelig aktivering behøver ikke altid administrator, mens massepublicering eller manglende pris kan være højrisiko.

De mange trin gør sideeffekter tydelige, men øger den kognitive belastning. Første brugertest viste, at mere synlig teknik ikke nødvendigvis giver mere forståelse. En videre løsning bør bruge risikobaseret progressiv visning: opsummér sikre match, men giv tvetydige og omfattende handlinger mere plads.

## 9.3 Generisk fundament og platformsgrænse

Den neutrale model, profilerne, normaliseringen og matchmotoren er ikke bundet til PrestaShops transportformat. Det giver et genanvendeligt beslutnings- og planlægningsfundament, men ikke dokumenteret platformuafhængighed. PrestaShop har konkrete regler for kombinationer, sprog, egenskaber og formater, og live-testen viste, at et lovligt svarformat kunne stoppe den første fortolkning.

CSV- og XML-testene dokumenterer to kildestrukturer, ikke vilkårlige filer. Eksplicit separator, enkel XML-sti og begrænset dybde er en del af kontrakten. Hver ny destination kræver egne snapshots, executors, friskhedskontroller og efterverifikation.

MVP'en holder feltændringer og produktoprettelse i separate kørsler. Det gør status og genforsøg entydige, men opdeler brugerens samlede intention. En blandet kørsel kræver regler for rækkefølge, parallelitet, kompensation og genforsøg og er derfor mere end en fjernet validering.

## 9.4 Friskhed, idempotens og rollback

Friskhed forhindrer en gammel plan i at overskrive nyere data. Idempotens gør samme lokale request sikker, mens genoptagelse undgår ny skrivning, når målet allerede findes. RFC 9110 advarer mod automatisk genforsøg af ikke-idempotente requests, medmindre klienten ved, at gentagelsen er sikker (Fielding, Nottingham and Reschke 2022). ProductSync bruger derfor stabile id'er, persistens, genlæsning og efterverifikation frem for HTTP-metoden alene.

Mekanismerne er ikke rollback. Et eksternt kald kan lykkes, før det lokale resultat gemmes. Live-forløbet viste, at genoptagelse kan være sikrere end automatisk sletning, som kunne fjerne viderebehandlede data. Fremtidig rollback bør være en eksplicit kompensationsplan med ny friskhedskontrol og audit.

## 9.5 Ukendt semantik

Korrekt parsing er ikke nødvendigvis korrekt forretningsbetydning. Valuta, moms, prisfelter, `in_stock`, enheder og `group_id` er ikke fuldt afklaret. ProductSync bevarer derfor rå værdier og proveniens, gør lager informativt, beskytter salgspris og undlader en generel prisexecutor. Det begrænser automatiseringen, men styrker databeskyttelsen.

Før skriveadgangen udvides, bør leverandørprofilen have dokumenterede og versionsstyrede regler for disse forhold. Globale standardantagelser vil blot skjule usikkerheden.

## 9.6 Overførbarhed og validitet

Det lokale PrestaShop 9.2.1-miljø giver reproducerbare live-kontroller, men repræsenterer ikke produktionsnetværk, plugins, rettigheder eller samtidige brugere. Praktikstedets 1.7.8.11 er reference, men skrivekompatibilitet er ikke testet. Hver understøttet version kræver derfor en adaptermatrix og regression.

Produktion kræver HTTPS, sikre cookies, secret store, backup og gendannelse, overvågning, rate limiting, retention og hændelseshåndtering. Det påvirker både adgang og auditintegritet og er ikke blot efterfølgende driftspolering.

Den tekniske evidens er stærkest, hvor samme regel testes på flere niveauer, men test og implementation kan dele antagelser. Fixtures er konstruerede, og udvikleren har defineret acceptkriterierne. Uafhængige datasæt, review eller mutationstest kunne styrke validiteten.

Brugerevalueringen begrænses af én deltager, læring og testlederens udviklerrolle. Referencevirksomhedens fejlhyppighed, tidsforbrug og rollefordeling er heller ikke målt. Projektet dokumenterer derfor en begrundet løsning, ikke en dokumenteret forretningsgevinst.

## 9.7 Samlet diskussion

Projektets bidrag er en kontrolleret vej fra usikre leverandørdata til forklarlige handlinger, ikke maksimal automatisk skrivning. Kontrollerne reducerer risiko, men flytter arbejde til mapping, vurdering og godkendelse. Om balancen er økonomisk fordelagtig afhænger af datakvalitet, katalogstørrelse, roller og fejlkostnad.

Inden for MVP'en er balancen fagligt forsvarlig: uafklaret semantik får ikke brede skriverettigheder, og brugertesten viser, at sikkerhed også kræver en forståelig grænseflade. Evidens og skriveflade bør derfor udvides gradvist pr. operation.

## Kildegrundlag for kapitlet

Diskussionen bygger på kapitel 7–8 og Bilag E. Risiko- og arkitekturgrundlaget findes i Bilag B og udvalgte beslutninger i Bilag H. Dokumenterede resultater, fortolkning og fremtidige forslag holdes adskilt.
