# Kapitel 5 — Design og arkitektur

## 5.1 Arkitekturens formål

ProductSync er designet som en lokal modulær monolit med en Vue-klient, et Express-API, en separat ProductSync-database og en adapter til PrestaShop Webservice. Arkitekturen skal ikke alene transportere data. Den skal bevare sammenhængen mellem kilde, brugerens beslutning, den godkendte ændring, den eksterne handling og det observerede resultat.

Den centrale arkitekturregel er, at browseren ikke er en autoritativ sikkerhedsgrænse. Klienten viser data og indsamler valg, men API'et validerer session, ejerskab, anmodning og domæneregler. Serveren genopbygger match, konflikter og planer fra det aktuelle grundlag frem for at stole på en færdig plan eller brugeridentitet fra browseren. Dermed kan en manipuleret anmodning ikke gøre en beskyttet handling gyldig.

Sikkerheden opstår gennem flere lag. Personlige sessioner fastlægger aktøren, feltpolitikken begrænser valgmuligheder, append-only beslutninger bevarer historik, ændringsplanen konkretiserer skriveomfanget, godkendelsen bindes til planens indhold, destinationsværdier genlæses før skrivning, og resultatet registreres pr. handling. Ingen enkelt mekanisme kan stå alene.

## 5.2 Systemkontekst og tillidsgrænser

Brugeren arbejder i Vue-grænsefladen og vælger aktivt en lokal CSV- eller XML-fil. Filen behandles som utroværdigt input og valideres, før den kan indgå i match eller ændringsplan. Automatisk URL-hentning er ikke implementeret, fordi den ville udvide tillidsgrænsen med blandt andet redirect-, netværks- og SSRF-risici. OWASP Foundations vejledning om SSRF fremhæver netop behovet for kontrol af destinationer, IP-adresser og redirects ved serverbaserede kald til brugerbestemte adresser (OWASP Foundation n.d.b).

Klienten kommunikerer med Express-API'et gennem sessionsbeskyttede endpoints. Sessionen er serverlagret, og browserens token anvendes kun som reference til sessionen. Bruger-id og rolle kommer fra serverkonteksten; klienten kan ikke vælge aktør gennem body eller en særlig header. Dette er afgørende for ejerskab og audit, fordi et gemt valg ellers kunne tilskrives en vilkårlig person. Princippet følger den generelle anbefaling om, at adgang og forretningsflow håndhæves på serveren ved hvert relevant endpoint og ikke overlades til klientens rækkefølge eller visning (OWASP Foundation n.d.a).

ProductSync har sin egen MySQL-database til brugere, sessionshashes, leverandørprofiler, beslutninger, planer, godkendelser, kørsler og resultater. PrestaShop har en separat intern database, som ProductSync ikke tilgår direkte. Al katalogadgang går gennem den versionsbevidste Webservice-adapter. PrestaShops officielle Webservice-reference beskriver de eksponerede ressourcer, tilladte metoder og ressourceskemaer, som adapteren må forholde sig til (PrestaShop Project n.d.b). Adskillelsen respekterer dermed platformens offentlige kontrakt og reducerer koblingen til dens interne tabeller.

PrestaShop-nøgler opbevares på serversiden og opdeles efter læse- og skrivebehov. Adapteroperationerne anvender mindst mulige rettigheder og en fælles requestgrænse med timeout og klassificerede HTTP- og netværksfejl. Ukendte interne fejl oversættes til en generisk offentlig fejl, så credentials, URL'er eller tekniske detaljer ikke kopieres til klienten eller auditsporet.

Figur 5.1 viser, at browseren og leverandørfilen befinder sig uden for den autoritative servergrænse, mens ProductSync kun tilgår kataloget gennem PrestaShops Webservice.

*[Indsæt figur 5.1 her: ProductSyncs systemkontekst og centrale tillidsgrænser i det lokale MVP-miljø. Kilde: Egen tilvirkning.]*

## 5.3 Modulær monolit og adaptergrænse

Den modulære monolit samler idriftsættelse og transaktionel persistens i én serverapplikation, men opdeler koden i moduler for import, match, konflikter, planlægning, synkronisering, adgang, persistens og PrestaShop-adaptere. Domænelogikken modtager neutrale kontrakter og er ikke afhængig af PrestaShops rå XML- eller JSON-format. Adapterne oversætter eksterne data til disse kontrakter og udfører de få tilladte operationer.

Denne opdeling gør det muligt at teste regler uden en live-webshop. Matchmotoren kan eksempelvis arbejde på et neutralt destinationsindeks, mens synkroniseringsorkestratoren kan afprøves med simulerede adapterresultater og rigtig databasepersistens. En live-kontrol bruges derefter til at verificere den konkrete adapterkontrakt, ikke hele domænelogikken på ny.

Skrivefladen er operationel frem for generisk. Browseren kan ikke sende et vilkårligt feltnavn og en ny værdi til en universel PrestaShop-skrivefunktion. Hver handlingstype kræver en afgrænset executor med kendt semantik, nødvendig friskhedskontrol, efterverifikation og egne fejlregler. I MVP'en findes dette for beskrivelsesopdatering og restriktiv produktoprettelse, som udføres i separate kørselstyper.

## 5.4 Identitet, roller og ejerskab

Medarbejder og administrator anvender personlige konti. Administratoren kan administrere brugere og har ansvar for systemkritisk konfiguration, men almindelige understøttede produkthandlinger kræver ikke generelt dobbeltgodkendelse. Planens ejer kan selv godkende, forberede og starte sin kørsel efter eksplicitte bekræftelser. Modellen undgår en unødvendig organisatorisk flaskehals i mindre virksomheder.

Denne brugervenlighed ændrer ikke backendgrænsen. En bruger kan kun se egne relevante planer og kørsler og kan ikke starte en andens kørsel ved at kende id'et. Ved forberedelse og start kontrollerer serveren sessionens bruger mod planens godkendelse og kørslens initiativtager. Den udførende identitet registreres særskilt ved start.

Højrisikohandlinger kan senere kræve en stærkere rolle- eller dobbeltgodkendelsesmodel. Arkitekturen fastlægger dog ikke, at alle aktiveringer eller almindelige opdateringer per definition er højrisiko; klassifikationen skal knyttes til handlingens konkrete konsekvens.

## 5.5 Append-only beslutninger og audit

Manuelle matchvalg og feltvalg gemmes som append-only beslutninger. Når en bruger ændrer et valg, opdateres den tidligere række ikke; der oprettes en ny beslutning med nyt id og servertidspunkt. Den gældende beslutning findes som den seneste gyldige beslutning for den konkrete import, kandidat, variant eller felt.

En matchbeslutning indeholder både handlingen og et øjebliksbillede af det automatiske matchresultat. Dermed kan det senere forklares, hvilke kandidater systemet viste, og hvorfor brugeren valgte en eksisterende destination, oprettelse som ny eller ignorering. En konfliktbeslutning gemmer tilsvarende den eksisterende værdi, leverandørværdien, risikoklassifikationen, de tilladte handlinger og den faktisk valgte værdi.

Også **Behold eksisterende** gemmes. Fraværet af en skriveoperation betyder derfor ikke fravær af beslutning. Auditsporet kan skelne mellem et felt, der aldrig blev vurderet, og et felt, hvor brugeren aktivt beskyttede den eksisterende værdi.

Serveren genberegner det autoritative grundlag, før en beslutning gemmes. Et klientvalg kan kun accepteres, hvis kandidaten, destinationen, sammenligningen og den ønskede handling stadig er gyldige. Ved genlæsning valideres de gemte dokumenter igen mod runtime-kontrakter. Gamle eller modstridende formater behandles ikke automatisk som gyldige beslutninger.

## 5.6 Uforanderlig ændringsplan og indholdsbundet godkendelse

Ændringsplanen er grænsen mellem analyse og mulig udførelse. Den samler konkrete feltændringer med forventet førværdi og foreslået efterværdi. Beskyttede, informative og uændrede felter bliver aldrig til skrivehandlinger, og **Behold eksisterende** registreres kun i opsummeringen. Uafklarede match, manglende valg, forældreløse eller dublerede beslutninger blokerer planen.

Planen dannes på serveren fra den aktuelle fil, de aktuelle destinationsdata og brugerens seneste gyldige beslutninger. Browseren indsender ikke en færdig plan. Previewet er skrivefrit og gemmer eller godkender intet. Brugeren kan dermed kontrollere konsekvensen, før en separat handling gemmer planen og godkendelsen.

Godkendelsen bindes til planens indhold med et deterministisk SHA-256-fingeraftryk og et uafhængigt snapshot. Flygtige felter som plan-id og oprettelsestid udelades fra sammenligningsgrundlaget, mens handlinger, værdier, blokeringer og opsummering indgår. Hvis det autoritative grundlag ændres mellem preview og godkendelse, afvises godkendelsen, og brugeren skal gennemgå en ny plan. Denne binding følger det generelle sikkerhedsprincip om, at en autorisation skal knyttes til den konkrete handling og dens data og valideres på serversiden (OWASP Foundation n.d.c).

En godkendelse starter ikke synkroniseringen. Denne adskillelse gør brugerens hensigt tydelig og forhindrer, at et dokumentations- eller kontroltrin samtidig bliver en ekstern skriveoperation.

## 5.7 Forberedelse, start og friskhedskontrol

En godkendt plan kan forberedes som en synkroniseringskørsel. Forberedelsen kontrollerer planens fingeraftryk og opretter deterministisk én handling pr. understøttet planændring. Klienten sender et stabilt request-id, som gør en identisk gentagelse idempotent. Resultatet er alene status `prepared`; PrestaShop ændres ikke.

Start er et efterfølgende endpoint med en ny eksplicit bekræftelse. Serveren vælger executor ud fra den persistente handlingstype, ikke ud fra et frit klientvalg. Før en feltændring udføres, genlæses den relevante destinationsværdi og sammenlignes med planens `expectedExistingValue`. Handlingen er kun klar, hvis værdien stadig er den forventede.

Hvis værdien mangler, forekommer flere gange eller er ændret efter planlægningen, blokeres handlingen med en stabil årsagskode. Nyere arbejde i PrestaShop bliver dermed ikke overskrevet af en ældre godkendelse. Kontrollen foretages pr. handling, så én forældet ændring ikke behøver skjule status for uafhængige handlinger.

Efter en ekstern skrivning genlæser executoren målværdien. En operation registreres først som gennemført, når det tilsigtede resultat kan observeres. Denne efterverifikation reducerer risikoen for falsk succes, men kan ikke gøre PrestaShop-kaldet og den lokale databaseopdatering til én transaktion.

## 5.8 Kørsler, delvise fejl og genoptagelse

En kørsel bevæger sig fra `prepared` til `running` og derefter til `completed`, `partially-failed` eller `failed`. Hver handling har sin egen status: `pending`, `succeeded`, `blocked` eller `failed`. Samlet slutstatus beregnes af serveren fra de gemte handlinger og kan ikke angives frit af klienten.

En produktspecifik fejl afslutter handlingen med en klassificeret kode og forståelig meddelelse. Uafhængige handlinger kan fortsætte, så resultatet kan være delvist gennemført uden at blive fremstillet som enten fuld succes eller total fiasko. Overgangene udføres under databaselås og kræver forventet tidligere status. Identiske gentagelser accepteres idempotent, mens en modstridende gentagelse afvises.

Arkitekturen håndterer også afbrud mellem ekstern og lokal tilstand. Hvis PrestaShop allerede har den godkendte målværdi, men det lokale resultat ikke blev gemt, kan orkestratoren genoptage kørslen og registrere succes uden endnu en skrivning. Hvis handlingsresultatet er gemt, men samlet slutstatus mangler, udføres kun den deterministiske afslutning.

Denne observerbare genoptagelse er vigtig, fordi ProductSync og PrestaShop ikke deler en database og derfor ikke kan indgå i én atomisk transaktion. Et netværksudfald kan stadig efterlade en uklar ekstern sluttilstand. I sådanne tilfælde skal destinationen diagnosticeres, før en ny skriveoperation tillades.

## 5.9 Selektivt genforsøg

Et sikkert genforsøg oprettes som en ny kørsel med reference til den oprindelige. Det medtager kun handlinger, der sluttede som `failed` eller `blocked`; registrerede succeser kopieres ikke. Den oprindelige kørsel ændres ikke, og relationen mellem forsøgene bevares i auditsporet.

Forberedelse af genforsøget starter heller ikke udførelse. Brugeren ser, hvor mange tidligere ikke-gennemførte handlinger der medtages, og skal derefter bekræfte selve starten særskilt. Et stabilt request-id gør gentagen forberedelse idempotent.

Selektivt genforsøg reducerer risikoen for dobbeltskrivning, men ophæver ikke friskhedskontrollen. En tidligere blokeret handling skal stadig vurderes mod den aktuelle destination ved udførelse. For produktoprettelse bruges stabile referencer og efterverifikation til at genbruge en eksisterende korrekt kladde eller kombination, mens en eksisterende reference med andet indhold blokerer forløbet.

## 5.10 Restriktiv produktoprettelse

Produktoprettelse har en særskilt executor og kørselstype. Den godkendte handling er selvbærende og indeholder produktplanen samt snapshots af variantens SKU, EAN, egenskaber og vægt. Udførelsen behøver derfor ikke at genlæse den oprindelige leverandørfil.

Før første skrivning kontrolleres PrestaShop-versionen og alle nødvendige egenskabsværdier. Hver egenskabsgruppe og værdi skal findes entydigt; ProductSync opretter ikke nye globale egenskaber automatisk. Produktet oprettes inaktivt, skjult, ikke-bestilbart og uden synlig pris. Det genlæses og sammenholdes med planen, før kombinationer oprettes og verificeres enkeltvis.

Restriktive standarder betyder, at en teknisk gennemført oprettelse ikke samtidig publicerer et salgbart produkt. En medarbejder kan efter faglig kontrol aktivere det i PrestaShop efter virksomhedens almindelige arbejdsgang. Produktoprettelse er desuden deaktiveret som standard i konfigurationen og kræver eksplicit aktivering efter migration og kontroller.

## 5.11 Arkitekturmæssige konsekvenser og begrænsninger

Designet prioriterer forklarlighed og kontrollerbarhed frem for maksimal automatisering. Det medfører flere eksplicitte trin og flere persistente dokumenter, men gør det muligt at fastslå, hvem der valgte hvad, hvilket grundlag der blev godkendt, og hvad den eksterne platform faktisk returnerede.

MVP'ens stærkeste evidens gælder de implementerede operationer i det lokale miljø. Hver ny feltexecutor kræver egen semantik, rettighedsafgrænsning, friskhedskontrol, idempotens og efterverifikation. Arkitekturen mangler desuden produktionsfunktioner som HTTPS, secret store, backup og gendannelse, retention, overvågning og formaliseret dokumentmigration. Disse forhold er ikke detaljer omkring deployment, men nødvendige krav før egentlig drift.

Samlet understøtter arkitekturen problemformuleringen ved at gøre synkronisering til en sporbar tilstandsmaskine frem for et enkelt API-kald. Eksisterende data beskyttes gennem serverregler og aktuelle destinationskontroller, mens brugeren får særskilte tidspunkter til at vælge, kontrollere, godkende og starte. Pålideligheden består dermed ikke i, at fejl aldrig kan opstå, men i at de begrænses, klassificeres og efterlader en sandfærdig tilstand, som kan forklares og håndteres.

## Kildegrundlag for kapitlet

Systemkontekst, ændringsplan, synkroniseringskørsler, adgangsgrænser og de forenklede rapportdiagrammer dokumenteres samlet i Bilag B. Udvalgte arkitekturbeslutninger kan desuden spores i Bilag H. Den fulde implementering bindes ved aflevering til repositoryets angivne commit eller release-tag.
