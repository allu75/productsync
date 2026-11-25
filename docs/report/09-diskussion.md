# Kapitel 9 — Diskussion

## 9.1 Problemformuleringens tre dele

ProductSync undersøger, hvordan synkronisering kan gøres pålidelig, hvordan eksisterende produktdata kan beskyttes, og hvordan brugeren kan understøttes i at håndtere konflikter. Resultaterne viser, at de tre mål hænger sammen, men ikke kan reduceres til én mekanisme.

Pålidelighed opstår ikke alene ved, at et API-kald lykkes. I prototypen betyder pålidelighed, at det kan fastslås, hvilket grundlag der blev godkendt, hvilke handlinger der blev forsøgt, og hvilken sluttilstand hver handling fik. Delvise fejl og afbrud kan stadig forekomme, fordi ProductSync og PrestaShop ikke deler en transaktion. Systemets styrke er derfor især, at fejl isoleres, klassificeres og kan danne et selektivt genforsøg uden at skjule tidligere succes.

Databeskyttelsen består tilsvarende af flere lag: sikker standard, feltpolitik, servergenopbygget plan, indholdsbundet godkendelse, friskhedskontrol og efterverifikation. Denne kæde er stærkere end en enkelt godkendelsesknap. Samtidig er skriveevidensen smal. Den generelle planmodel kan repræsentere flere feltforskelle, men beskrivelse er den eneste generelle opdatering af eksisterende produkter med et fuldt dokumenteret executorflow. Påstanden om beskyttelse er derfor stærkest for de faktisk understøttede operationer.

Brugerunderstøttelsen blev forbedret markant gennem iteration, og én deltager gennemførte de tre afsluttende risikoscenarier uden hjælp. Det sandsynliggør, at konflikter kan gøres forståelige, når årsag, kandidater og konsekvens vises ved beslutningspunktet. Evidensen er dog kvalitativ og snæver. Den viser, at løsningen fungerede for denne deltager efter iteration, ikke at alle medarbejdere vil forstå den ved første brug.

## 9.2 Sikkerhed kontra arbejdsgang

En tidlig løsning krævede administratorstart af alle synkroniseringer. Det giver en tydelig adskillelse mellem den person, der forbereder ændringen, og den person, der udfører den. I en lille virksomhed kan modellen imidlertid gøre ejeren til flaskehals for almindeligt produktarbejde. En obligatorisk ekstra godkendelse har også begrænset værdi, hvis administratoren rutinemæssigt accepterer ændringer uden samme produktkendskab som medarbejderen.

Den endelige model lader planens ejer godkende, forberede og starte en understøttet almindelig kørsel efter særskilte bekræftelser. Serveren håndhæver fortsat ejerskab, og alle trin registreres med personlig identitet. Ekstra administratorgodkendelse reserveres til handlinger, der senere klassificeres som højrisiko.

Dette valg er proportionalt med referencecasen, men rollemodellen er ikke valideret med en bred gruppe virksomheder. I en større organisation med funktionsadskillelse, compliancekrav eller høj økonomisk eksponering kan samme-person-godkendelse være utilstrækkelig. En produktionsversion bør derfor gøre godkendelsespolitikken konfigurerbar efter handlingstype, beløbsgrænse, antal berørte produkter og organisatorisk rolle frem for at bruge én global regel.

Aktivering og offentliggørelse illustrerer nuancen. At alle nye kladder kræver administratorgodkendelse ville være unødigt tungt i mange små virksomheder. Omvendt kan masseaktivering eller publicering med manglende pris og kategori være højrisiko. Det relevante designspørgsmål er derfor ikke blot, om en medarbejder »må aktivere«, men hvilken konkret konsekvens handlingen har, og hvilke kontroller der allerede er gennemført.

## 9.3 Kontroltrin og kognitiv belastning

ProductSync adskiller filkontrol, mapping, match, feltvalg, plan, godkendelse, forberedelse og start. Opdelingen gør sideeffekter tydelige og giver serveren mulighed for at validere grundlaget ved hver overgang. Den medfører samtidig flere skærmbilleder og bekræftelser end en direkte importfunktion.

Den første brugertest viste, at synlig teknisk information ikke automatisk giver forståelse. Da for mange detaljer blev vist samtidigt, måtte testen afbrydes. Den efterfølgende faseopdeling forbedrede forløbet for deltageren, men den grundlæggende trade-off består: for få oplysninger kan skjule risiko, mens for mange oplysninger kan få brugeren til at vælge mekanisk for at komme videre.

En hensigtsmæssig videreudvikling er ikke nødvendigvis færre kontroller, men mere risikobaseret progressiv visning. Sikre automatiske match kan opsummeres, mens tvetydige eller højrisikobetonede forhold får mere plads. Gentagne lavrisikovalg kan eventuelt understøttes med dokumenterede regler, men standarden bør fortsat være forklarlig, og massehandlinger bør vise omfang og afvigelser før godkendelse.

## 9.4 Generisk motor og konkret PrestaShop-understøttelse

Den neutrale kildemodel, leverandørprofilerne, normaliseringen, matchmotoren og konfliktpolitikken er ikke bygget omkring PrestaShops rå transportformat. Denne opdeling gør det muligt at diskutere en generisk integrationsmotor og at genbruge centrale regler på tværs af leverandører eller destinationsadaptere.

Generisk arkitektur er dog ikke det samme som dokumenteret platformuafhængighed. PrestaShop har konkrete regler for kombinationer, vægttillæg, sprog, egenskabsværdier og Webservice-formater. Produktoprettelsens live-test viste netop, at et lovligt svarformat kunne afvige fra den første fortolkning og stoppe et delvist oprettet forløb. Hver ny destinationsplatform ville kræve egne snapshots, write-executors, friskhedskontroller og efterverifikationer.

Den generiske del bør derfor beskrives som et genanvendeligt beslutnings- og planlægningsfundament, ikke som en færdig universel integrationsmotor. Fordelen er, at platformspecifik kompleksitet isoleres bag adapteren. Omkostningen er flere interne kontrakter og oversættelser, som kun er berettigede, hvis systemet faktisk skal understøtte flere leverandørstrukturer eller destinationer.

CSV- og XML-testene giver konkret evidens for to strukturelt forskellige kilder til samme model. De beviser ikke støtte til vilkårlige CSV- eller XML-former. Begrænsninger som eksplicit separator, enkel XML-poststi og højst to underfeltsniveauer er en del af den verificerede kontrakt og bør ikke skjules bag betegnelsen »generisk«.

## 9.5 Separate kørselstyper kontra blandede planer

MVP'en udfører feltændringer og restriktive produktoprettelser i separate kørsler. En samlet kørsel kunne ligne brugerens samlede intention bedre: »synkronisér denne leverandørfil«. Til gengæld har handlingstyperne forskellige risici og genoptagelsesregler. En beskrivelsesændring har en forventet førværdi, mens produktoprettelse kan efterlade et nyt produkt og nogle kombinationer før et afbrud.

Separate kørsler gør resultat, fejlhåndtering og genforsøg entydige. De reducerer også risikoen for, at en succesfuld opdatering skjules i et komplekst oprettelsesforløb. Ulempen er, at brugeren kan opleve én arbejdsgang som flere tekniske operationer og skal forstå, hvorfor planens nye produkter ikke udføres sammen med feltændringerne.

Valget er rimeligt i en bachelor-MVP, fordi begge handlingstyper kan demonstreres med klare sikkerhedsgrænser. En senere blandet orkestrering er ikke blot et spørgsmål om at fjerne en validering. Den kræver acceptkriterier for rækkefølge, parallelitet, samlet status, kompensation og genforsøg på tværs af handlingstyper. Først når disse regler og den brugerrettede præsentation er afprøvet, vil en blandet kørsel være en reel forbedring.

## 9.6 Friskhed, idempotens og rollback

Friskhedskontrol og idempotens beskytter forskellige fejlscenarier. Friskhedskontrollen forhindrer en gammel plan i at overskrive en nyere destinationsværdi. Idempotens gør gentagelse af samme lokale request sikker, og observerbar genoptagelse undgår en ny ekstern skrivning, når målet allerede er opnået. RFC 9110 skelner mellem idempotente og ikke-idempotente HTTP-metoder og advarer mod automatisk genforsøg af ikke-idempotente requests, medmindre klienten ved, at gentagelsen er sikker (Fielding, Nottingham and Reschke 2022). ProductSyncs sikkerhed bygger derfor ikke på HTTP-metoden alene, men på stabile id'er, gemte handlinger, genlæsning og efterverifikation.

Ingen af mekanismerne er en fuld rollback. En ekstern handling kan være gennemført, selv om ProductSync mister svaret før lokal registrering. Produktoprettelsens live-forløb demonstrerede, at kontrolleret genoptagelse ofte er sikrere end automatisk sletning. En rollback kunne i værste fald fjerne data, som en anden bruger har nået at viderebehandle.

En fremtidig rollback-funktion bør derfor være en eksplicit, risikovurderet kompensationsplan med friskhedskontrol og nyt auditspor. For nogle operationer kan den inverse ændring være sikker; for andre bør systemet i stedet tilbyde diagnose og manuel afhjælpning. Fraværet af automatisk rollback er en funktionel begrænsning, men også et forsigtigt valg i en løsning uden distribuerede transaktioner.

## 9.7 Datakvalitet og ukendt forretningssemantik

Systemet kan teknisk parse priser, lager og mål, men korrekt syntaks er ikke det samme som korrekt faglig betydning. Centrano-katalogets `price`, `srp`, `suggested_offer`, `in_stock` og enheder er ikke fuldt afklaret med leverandøren. En automatisk opdatering kunne derfor være teknisk korrekt og stadig forretningsmæssigt forkert.

ProductSync håndterer dette konservativt: rå værdier og proveniens bevares, lager er informativt, salgspris er beskyttet, og indkøbspris har ingen generel executor. Det begrænser prototypens automatiseringsgrad, men styrker dens påstand om databeskyttelse.

En fremtidig løsning bør ikke løse usikkerheden med globale standardværdier. Leverandørprofilen bør udvides med dokumenteret valuta, momsgrundlag, enheder og betydningen af lagergrænser. Reglerne skal versionsstyres, fordi en leverandør kan ændre feedets kontrakt over tid. Ekstern dokumentation og daterede eksempeldata er nødvendige, før disse felter kan flyttes fra preview til skriveadgang.

## 9.8 Lokal evidens og overførbarhed

Det isolerede PrestaShop 9.2.1-miljø giver reproducerbarhed og mulighed for kontrollerede live-skrivninger. Det er en styrke sammenlignet med kun at simulere adapteren. Samtidig er miljøet ikke repræsentativt for produktionens netværk, datamængde, plugins, temaer, rettighedsopsætning eller samtidige brugere.

Praktikstedets PrestaShop 1.7.8.11 er reference for arbejdsgangen, men skrivekompatibilitet med denne version er ikke dokumenteret. Arkitekturen er versionsbevidst, men rapporten kan derfor kun hævde konkret test mod 9.2.1. Kompatibilitet med 1.7 eller andre versioner kræver en adaptermatrix med læse- og skrivekontrakter samt regression på hver understøttet version.

Produktionsdrift kræver desuden HTTPS, `Secure` cookies, secret store, backup og restore, overvågning, rate limiting, retention og håndtering af sikkerhedshændelser. Disse forhold er ikke blot efterfølgende driftspolering. De påvirker adgang, auditintegritet og muligheden for at gendanne beslutningsgrundlaget og skal indgå som acceptkrav før rigtig anvendelse.

## 9.9 Evalueringens validitet

Den tekniske evidens er stærkest, hvor samme regel er undersøgt på flere niveauer. Feltbeskyttelsen testes eksempelvis i domænelogik og samlet plan, mens friskhed føres gennem adapterlæsning til auditeret kørselsresultat. Databasekontroller og live-kontroller supplerer tests med simulerede afhængigheder.

Der er dog risiko for, at test og implementation deler samme antagelse. Fixtures er små og konstruerede, og udvikleren har selv defineret en stor del af acceptkriterierne. Den afgrænsede live-test reducerer denne risiko for konkrete PrestaShop-formater, men ikke for alle data eller versioner. Ekstern review, mutationstest eller uafhængige realistiske datasæt kunne styrke evidensen.

Brugerevalueringens validitet er især begrænset af én deltager, læring gennem gentagelse og testlederens tætte relation til udviklingen. Den kan bruges til at dokumentere fund og iteration, men ikke til statistiske påstande om effektivitet eller tilfredshed. Flere deltagere med forskellige roller og erfaringer samt en moderator uden udviklerrolle ville øge overførbarheden.

Referencevirksomhedens konkrete fejlhyppighed, tidsforbrug og rollefordeling er heller ikke eksternt valideret. ProductSync demonstrerer derfor en løsning på et begrundet referenceproblem, men dokumenterer ikke en målt forretningsgevinst. En senere evaluering bør sammenligne den manuelle proces og ProductSync på de samme opgaver og registrere tid, fejl, efterarbejde og oplevet kontrol.

## 9.10 Samlet diskussion

Projektets vigtigste bidrag er ikke maksimal automatisk skrivning, men en kontrolleret vej fra usikre leverandørdata til forklarlige handlinger. De defensive valg reducerer risikoen og gør fejl observerbare, men flytter også arbejde til mapping, vurdering og godkendelse. Om balancen er økonomisk fordelagtig afhænger af virksomhedens datakvalitet, katalogstørrelse, roller og fejlkostnad.

Inden for MVP'en er balancen fagligt forsvarlig: den demonstrerer kerneflowet uden at lade uafklaret pris-, lager- eller feltsemantik blive til brede skriverettigheder. Samtidig viser brugertesten, at sikkerhed kun virker i praksis, hvis grænsefladen forklarer tvivl og konsekvens. En videreudvikling bør derfor udvide evidensen og skrivefladen gradvist pr. operation, ikke blot øge antallet af importerede felter.

## Kildegrundlag for kapitlet

Diskussionen bygger på resultaterne i kapitel 7 og 8 samt den samlede evaluering i Bilag E. Risiko- og arkitekturgrundlaget dokumenteres i Bilag B, mens udvalgte beslutninger kan spores i Bilag H. De åbne eksterne afklaringer behandles fortsat som begrænsninger. Skellet mellem dokumenteret resultat, projektets fortolkning og forslag til videre arbejde skal bevares.
