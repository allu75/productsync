# Risikobaseret teststrategi for ProductSync

## Formål

Strategien fastlægger, hvilken evidens der kræves, før ProductSync kan demonstreres som et sikkert MVP. Den supplerer scenarierne i `test-evaluation-matrix.md` og prioriterer fejl efter deres mulige konsekvens frem for efter, hvor lette de er at teste.

## Risikoklasser

### P0 — kan ændre forkerte data eller skjule et forkert resultat

Følgende regler er frigivelsesblokerende:

- kun handlinger fra den godkendte, persistente ændringsplan må udføres,
- beskyttede felter må ikke overskrives,
- en bruger må kun starte sin egen forberedte kørsel,
- destinationens friskhed skal kontrolleres umiddelbart før skrivning,
- delvise fejl skal fremgå som delvise fejl og ikke som succes,
- genforsøg må ikke gentage allerede gennemførte handlinger,
- nye produkter skal oprettes som restriktive kladder,
- credentials, sessionstokens og API-nøgler må ikke optræde i svar, logs eller testbeviser.

Alle relevante P0-tests skal bestå før en live-demo med skrivning. En P0-fejl stopper demoen, indtil fejlen er rettet eller funktionen er slået fra.

### P1 — dokumenterer det komplette MVP-flow

P1 omfatter:

- CSV- og XML-import,
- kolonneforbindelser og genbrug af leverandørprofiler,
- normalisering, variantgruppering og match,
- konfliktvalg og ændringsplan,
- godkendelse, eksplicit start, resultat og historik,
- mindst 7.500 repræsentative poster uden datatab eller nedbrud.

P1 skal bestå før MVP-evalueringen. En afvigelse kan accepteres midlertidigt, hvis den er synlig, ikke kan medføre utilsigtet skrivning og er dokumenteret som en afgrænsning.

### P2 — supplerende funktioner

P2 omfatter Should-funktioner som eksport og eventuel rollback. De testes, hvis de implementeres, men blokerer ikke MVP'en, når de tydeligt er afgrænset væk.

## Testlag

| Lag | Formål | Kører hvornår | Eksempler |
|---|---|---|---|
| Enhedstest | Beviser deterministiske regler uden netværk eller database | Ved hver ændring og i CI | parsing, transformation, match, konfliktpolitik, statusovergange |
| API- og komponenttest | Beviser session, ejerskab, validering og HTTP-kontrakter | Ved hver ændring og i CI | beskyttede routes, import-preview, planforberedelse og kørsel |
| Browser-smoke | Beviser de vigtigste brugerrejser gennem Vue-grænsefladen | Ved hver ændring og i CI | login, brugere, importflow, godkendelse og start |
| Databasekontrol | Beviser migrationer, transaktioner, idempotens og audit mod MySQL | Før relevante commits og demo | planer, beslutninger, kørsler og repositories |
| Simuleret ende-til-ende | Beviser orkestrering med persistens uden live-skrivning | Før live-test | beskrivelses- og produktoprettelseskørsler |
| Afgrænset live-kontrol | Beviser kompatibilitet med den konkrete PrestaShop-version | Kun efter særskilt bekræftelse | inaktiv testkladde, efterverifikation og skrivefri diagnose |
| Opgavebaseret brugertest | Beviser forståelighed og korrekt handling | Ved væsentlige UI-ændringer | fire-fase-flowet og synkroniseringsresultatet |

## Faste kvalitetsporte

### Hver commit

1. Typekontrol uden fejl.
2. Lint uden fejl. Kendte advarsler må ikke stige uden begrundelse.
3. Alle Vitest-suiter består.
4. Browser-smoke består for ændringer i brugerflow eller HTTP-kontrakter.
5. CI/Actions er grøn.

### Før database- eller integrationsmilepæl

1. Nye migrationer køres på testdatabasen.
2. Genererede databasetyper opdateres.
3. Den relevante skrivefri eller simulerede databasekontrol består.
4. Testdata kan identificeres og ryddes op uden at ramme almindelige data.

### Før live-skrivning

1. Den relevante P0-suite er grøn.
2. Skriveadgangen kontrolleres uden skrivning.
3. Handlingen kræver et eksplicit kommandoflag.
4. Målet er et identificerbart testprodukt med restriktive standarder.
5. Resultatet efterverificeres med en separat læsning.
6. Fejl undersøges skrivefrit; en afsluttet kørsel genbruges ikke som om den var ny.

## Stabile testdata

Fixtures skal være små, anonymiserede og versionsstyrede. Hvert fixture skal have ét tydeligt formål og må ikke indeholde credentials eller data kopieret ukritisk fra en rigtig leverandør.

De første obligatoriske fixtures er:

- gyldig CSV med to varianter, tom EAN, decimal-komma og lagerstatus,
- gyldig XML med gentagne poster, attributter og underfelter,
- ugyldig CSV og XML med forventet fejlkode,
- PrestaShop-svar for produkt uden kombinationer,
- PrestaShop-svar for produkt med kombinationer og lager,
- PrestaShop-fejl for authentication, timeout, validation og delvis handlingsfejl,
- genereret kapacitetsfixture med mindst 7.500 poster og en reproducerbar generator.

Store kapacitetsfiler skal genereres deterministisk frem for at blive gemt som tunge kopier i repositoryet.

## Evidens og sporbarhed

For hvert manuelt database- eller live-check registreres dato, commit, kommando, runtime- og PrestaShop-version samt resultat i projektets dokumentation. Hemmeligheder og rå svar, der kan indeholde følsomme data, må ikke gemmes.

Automatiserede tests skal navngives efter den regel, de beviser. Matrixens scenarie-id anvendes i dokumentation og kan tilføjes i testnavnet, når det forbedrer sporbarheden.

De konkrete fixtures, målrettede kommandoer og beståelseskriterier for T-01–T-22 er samlet i `technical-scenario-procedures.md`. T-22 har bevidst ingen kørselsprocedure, fordi CSV-eksport er en ikke-implementeret Should-funktion og derfor ikke må fremstilles som testet.

## Næste prioriterede huller

Det samlede automatiserede happy path fra leverandør-CSV til afsluttet simuleret kørsel er nu implementeret.

Scenariet med to uafhængige handlinger, bevaret succes og slutstatus `partially-failed` er nu også implementeret.

Det sikre genforsøg er nu implementeret. Det opretter en ny sammenkædet kørsel med kun `failed` eller `blocked` handlinger og afviser genforsøg af en vellykket eller endnu ikke afsluttet kørsel.

Den deterministiske kapacitetstest er nu implementeret med 7.500 genererede variantposter, 3.750 produktgrupper og ni repræsentative felter. Den kontrollerer optællinger samt første og sidste normaliserede variant uden database- eller PrestaShop-skrivning. På den lokale Windows-maskine med Node.js 24.22.2 og Vitest 5.0.5 tog selve behandlingen 408 ms, og testprocessens maksimale RSS var 229,8 MiB.

Den samlede credential-kontrol er nu implementeret. Den sender unikke markører for password, PrestaShop-API-nøgle og sessionstoken gennem rå interne fejl og kontrollerer, at de ikke optræder i det generiske HTTP-svar, adapterfejlen, logoutputtet eller auditresultatet, der sendes til databaselaget.

Stabile fixtures for ugyldig CSV/XML og klassificerede PrestaShop-fejl er nu implementeret. Filscenarierne testes gennem HTTP-importgrænsen og bekræfter både en forståelig `422`-fejl og nul PrestaShop-kald. Adapter-fixturen dækker authentication, validation, not-found, rate limit og serverfejl; timeout og netværksfejl dækkes fortsat uden rå svar eller credentials.

Postisolering er nu implementeret og testet med et versionsstyret CSV-fixture, der indeholder én ugyldig pris og én gyldig, uafhængig post. Begge poster vises i valideringsresultatet, mens kun den fejlfri kandidat fortsætter til produktmatch og konfliktbehandling.

Den gyldige XML-vej er desuden dækket af en integrationstest med `samples/xml/centrano-sanitized.xml`. Testen læser gentagne `data.product`-elementer, anvender en XML-profil på både topfelter og et underfelt og danner samme normaliserede produktmodel som CSV-vejen. To poster samles til én produktgruppe med to varianter, mens manglende EAN og numeriske nulværdier bevares eksplicit.

Genbrug af en profil på en ændret filstruktur er dækket i browserflowet. En gemt profil forventer feltet `old_price`, som ikke findes i den valgte fil. De genkendte forbindelser anvendes fortsat, men det manglende feltnavn vises som en eksplicit advarsel, og den detaljerede feltkontrol åbnes, så fraværet ikke bliver til en lydløs tom værdi.

Den gyldige CSV-vej er samlet omkring `samples/csv/alternate-supplier.csv`. Integrationen dækker citeret tekst, semikolon, tom EAN, dansk decimalkomma, attributter, lagerstatus og gramvægt gennem parser, mapping og normaliseret kandidat. Proveniensen kontrolleres med både rå prisværdi og anvendt transformation. Parserens enhedstests supplerer med kommaseparator, UTF-8 BOM og tomme linjer.

Den foreløbige MVP-evaluering er nu samlet i `mvp-evaluation.md`. Den vurderer alle tre dele af problemformuleringen som delvist opfyldt og adskiller dokumenterede resultater fra åbne evidenshuller.

Flerhandlingskontrollen er nu implementeret for godkendte beskrivelsesændringer. Serveren validerer antal, rækkefølge og snapshot før start, udfører hvert godkendt snapshot én gang og afviser ændret indhold uden adapterkald. Blandede planer med både feltændringer og produktoprettelser er fortsat en dokumenteret afgrænsning.

Den komplette auditkæde er nu verificeret i MySQL. Kontrollen gemmer og genlæser personlig bruger, manuel matchbeslutning, konfliktvalg, godkendt plan, kørsel, handling, status og tidsstempler med sammenhængende id'er og rydder alle midlertidige poster op uden PrestaShop-kald.

Feltbeskyttelsen er nu samlet gennem konfliktbeslutning og ændringsplan. Udeladt valg blokerer godkendelse uden at skabe en opdatering, `keep-existing` udelades fra planen, manglende EAN og billeder kræver aktive valg, og salgspris samt kategorier kan ikke vælges til ændring.

Friskhedskontrollen er nu integreret fra en gemt, godkendt kørsel gennem den rigtige PrestaShop-adapterlæsning til det auditerede handlingsresultat. En nyere beskrivelse blokerer handlingen med `DESTINATION_VALUE_CHANGED`, og testen bekræfter, at der ikke sendes en PATCH.

Blandede kørsler er besluttet som en eksplicit MVP-afgrænsning. Feltændringer og restriktive produktoprettelser testes og udføres hver for sig, så delvise fejl, genforsøg og auditresultater forbliver entydige.

1. Gennemfør de resterende brugertests af tvetydigt match, feltkonflikt, kørselsresultat og sikkert genforsøg.

