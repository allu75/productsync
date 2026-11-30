# Kapitel 5 — Design og arkitektur

## 5.1 Arkitekturprincip

ProductSync er en lokal modulær monolit med Vue-klient, Express-API, egen MySQL-database og en adapter til PrestaShop Webservice. Arkitekturen skal bevare kæden fra kilde og brugerbeslutning til godkendt ændring, ekstern handling og observeret resultat.

Browseren er ikke en autoritativ sikkerhedsgrænse. API'et validerer session, ejerskab og domæneregler og genopbygger match, konflikter og planer fra det aktuelle grundlag. Sikkerheden består af flere lag: personlige sessioner, feltpolitik, append-only beslutninger, indholdsbundet godkendelse, genlæsning før skrivning og resultat pr. handling.

## 5.2 Systemkontekst og tillidsgrænser

En lokal CSV- eller XML-fil behandles som utroværdigt input. Automatisk URL-hentning er fravalgt, da den ville introducere redirect-, netværks- og SSRF-risici. OWASP fremhæver kontrol af destinationer, IP-adresser og redirects ved serverkald til brugerbestemte adresser (OWASP Foundation n.d.b).

Klienten bruger sessionsbeskyttede endpoints. Sessionen er serverlagret; bruger og rolle udledes af serverkonteksten og kan ikke vælges i requesten. Adgang og forretningsflow skal håndhæves på serveren ved hvert relevant endpoint (OWASP Foundation n.d.a).

ProductSync gemmer brugere, sessionshashes, profiler, beslutninger, planer, godkendelser og kørsler i egen database. PrestaShops interne database tilgås ikke direkte. Den versionsbevidste adapter bruger platformens offentlige Webservice-kontrakt med ressourcer, metoder og skemaer (PrestaShop Project n.d.b). Læse- og skrivenøgler holdes på serveren og opdeles efter behov. Timeout og klassificerede fejl forhindrer, at credentials eller interne detaljer når klient og auditspor.

Figur 5.1 viser browser og leverandørfil uden for serverens autoritative grænse og katalogadgang gennem PrestaShop Webservice.

*[Indsæt figur 5.1 her: ProductSyncs systemkontekst og centrale tillidsgrænser i det lokale MVP-miljø. Kilde: Egen tilvirkning.]*

## 5.3 Modulær monolit og adaptere

Serveren er opdelt i moduler for import, match, konflikter, planlægning, synkronisering, adgang, persistens og PrestaShop. Domænelogikken anvender neutrale kontrakter, mens adapterne oversætter eksterne formater og udfører få tilladte operationer. Regler kan derfor testes uden en live-webshop og suppleres af målrettede adapterkontroller.

Skrivefladen er operationel, ikke generisk. Klienten kan ikke sende et vilkårligt felt til en universel skrivefunktion. Hver handlingstype kræver kendt semantik, friskhedskontrol, efterverifikation og egne fejlregler. MVP'en understøtter beskrivelsesopdatering og restriktiv produktoprettelse i separate kørselstyper.

## 5.4 Identitet, ejerskab og audit

Medarbejder og administrator har personlige konti. Administratoren håndterer brugere og systemkritisk konfiguration, men almindelige understøttede produkthandlinger kræver ikke dobbeltgodkendelse. Planens ejer kan selv godkende, forberede og starte efter eksplicitte bekræftelser. Serveren kontrollerer ejerskab ved visning, forberedelse og start og registrerer den udførende identitet. Senere højrisikohandlinger kan få stærkere godkendelseskrav.

Manuelle match- og feltvalg gemmes append-only. Et ændret valg skaber en ny række; den seneste gyldige beslutning er gældende. Matchbeslutningen indeholder det automatiske resultat og kandidaterne. Feltbeslutningen indeholder eksisterende værdi, leverandørværdi, risikoklasse, tilladte handlinger og valg. Også **Behold eksisterende** gemmes, så audit kan skelne et aktivt fravalg fra et felt, der aldrig blev vurderet.

Serveren genberegner grundlaget før lagring, og gemte dokumenter valideres igen ved læsning. Et klientvalg accepteres kun, hvis kandidat, destination og handling stadig er gyldige. Gamle eller modstridende dokumentformater bliver ikke stiltiende gyldige.

## 5.5 Uforanderlig plan og godkendelse

Ændringsplanen er grænsen mellem analyse og mulig udførelse. Den indeholder konkrete handlinger med forventet førværdi og foreslået efterværdi. Beskyttede og informative felter bliver ikke handlinger; uafklarede match samt manglende, dublerede eller forældreløse valg blokerer planen.

Serveren danner planen fra fil, friske destinationsdata og seneste gyldige beslutninger. Previewet er skrivefrit. Ved godkendelse bindes planens forretningsindhold til et deterministisk SHA-256-fingeraftryk og et selvstændigt snapshot. Ændringer mellem preview og godkendelse udløser en ny gennemgang. Det følger princippet om, at autorisation knyttes til den konkrete handling og dens data (OWASP Foundation n.d.c). Godkendelsen starter ikke synkronisering.

## 5.6 Forberedelse, start og friskhed

En godkendt plan forberedes deterministisk som en kørsel med én handling pr. understøttet ændring. Et stabilt request-id gør gentagelse idempotent. Status er alene `prepared`, og PrestaShop ændres ikke.

Start sker gennem et nyt endpoint og en ny bekræftelse. Serveren vælger executor ud fra den gemte handlingstype. Umiddelbart før skrivning genlæses destinationsværdien og sammenlignes med planens `expectedExistingValue`. En manglende, dubleret eller ændret værdi blokerer handlingen, så nyere arbejde ikke overskrives. Efter skrivning genlæses målet; først et observeret resultat registreres som succes.

## 5.7 Kørsler, fejl og genoptagelse

En kørsel går fra `prepared` til `running` og ender som `completed`, `partially-failed` eller `failed`. Handlinger er `pending`, `succeeded`, `blocked` eller `failed`. Serveren beregner slutstatus. En produktspecifik fejl kan isoleres, mens uafhængige handlinger fortsætter. Statusovergange kræver forventet tidligere status; identiske gentagelser er idempotente, modstridende gentagelser afvises.

ProductSync og PrestaShop deler ikke transaktion. Hvis målværdien findes eksternt efter et afbrud, men lokalt resultat mangler, kan orkestratoren registrere succes uden ny skrivning. Hvis kun samlet slutstatus mangler, udføres den deterministiske afslutning. Ved uklar ekstern tilstand kræves diagnose før en ny skrivning.

Et genforsøg er en ny kørsel, der refererer til originalen og kun medtager `failed` eller `blocked`. Registrerede succeser gentages ikke. Forberedelse starter heller ikke her udførelse, og friskhedskontrollen gentages ved start.

## 5.8 Restriktiv produktoprettelse

Produktoprettelsens selvbærende handling indeholder snapshots af produkt, SKU, EAN, egenskaber og vægt. Før skrivning kontrolleres PrestaShop-version og nødvendige egenskabsværdier; ProductSync opretter ikke globale egenskaber automatisk. Produktet oprettes inaktivt, skjult, ikke-bestilbart og uden synlig pris, genlæses og verificeres før kombinationerne.

En teknisk oprettelse publicerer dermed ikke et salgbart produkt. Medarbejderen kan aktivere det i PrestaShop efter faglig kontrol. Funktionen er deaktiveret som standard og kræver eksplicit konfiguration.

## 5.9 Konsekvenser og begrænsninger

Designet prioriterer forklarlighed frem for maksimal automatisering. Hver ny executor kræver egen semantik, rettigheder, friskhed, idempotens og efterverifikation. Før drift mangler blandt andet HTTPS, secret store, backup og gendannelse, retention, overvågning og formaliseret dokumentmigration.

Arkitekturen gør synkronisering til en sporbar tilstandsmaskine frem for ét API-kald. Pålidelighed betyder ikke fravær af fejl, men at fejl begrænses, klassificeres og efterlader en sandfærdig tilstand.

## Kildegrundlag for kapitlet

Systemkontekst, planer, kørsler og adgangsgrænser dokumenteres i Bilag B. Arkitekturbeslutninger kan spores i Bilag H. Implementeringen bindes ved aflevering til repositoryets angivne commit eller release-tag.
