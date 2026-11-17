# Synkroniseringskørsler og handlingsresultater

## Formål

En synkroniseringskørsel forbinder en gemt ændringsplan og dens godkendelse med de konkrete handlinger, der senere skal udføres. Første trin definerer kontrakten og databasestrukturen, men udfører ingen PrestaShop-skrivning.

## Kørsel

`sync_runs` gemmer:

- kørslens id,
- plan, godkendelse og planfingeraftryk,
- brugeren der startede kørslen,
- valgfri reference til en tidligere kørsel ved genforsøg,
- status samt forberedt-, start- og sluttidspunkt.

En kørsel starter som `prepared`. Senere mulige tilstande er `running`, `completed`, `partially-failed` og `failed`.

## Handlinger

`sync_run_actions` indeholder én post pr. godkendt feltændring eller produktoprettelse. Hver handling gemmer:

- stabilt id og rækkefølge i kørslen,
- handlingstype og status,
- kandidat og kildevarianter,
- eventuel PrestaShop-destination og feltnavn,
- et uforanderligt snapshot af planhandlingen,
- eventuel klassificeret fejl og tidsstempler.

En handling starter som `pending` og kan senere blive `succeeded`, `blocked` eller `failed`. Den unikke kombination af kørsel og handlingsindeks forhindrer dubletter i samme kørsel.

## Livscyklus

Den rene domænelogik starter en `prepared` kørsel som `running` og registrerer derefter hvert handlingsresultat med serverejede start- og sluttidspunkter. En succes må ikke have en fejl, mens en blokeret eller fejlet handling skal have en klassificeret fejlkode og en forståelig meddelelse. En afsluttet handling kan ikke afsluttes igen.

Kørslen kan først afsluttes, når ingen handlinger er `pending`:

- `completed`, når alle handlinger lykkedes,
- `partially-failed`, når mindst én lykkedes og mindst én blev blokeret eller fejlede,
- `failed`, når ingen handlinger lykkedes.

Livscyklusrepositoryet kobler nu reglerne til MySQL. Kørsel og handling låses under hver overgang, og opdateringen kræver den forventede tidligere status. Identisk gentagelse af start, handlingsresultat eller afslutning er idempotent; en modstridende gentagelse afvises. Samlet slutstatus beregnes fra de gemte handlingsstatusser og kan ikke angives frit af klienten.

Laget kalder fortsat ikke PrestaShop. Det registrerer kun resultater, som et senere udførelseslag leverer efter kontrollerede adapteroperationer.

## Første orkestrerede udførelse

Beskrivelsesorkestratoren indlæser den forberedte kørsel, plan og godkendelse fra databasen ud fra run-id. Den accepterer kun én forberedt feltændring, starter kørslen, kalder den afgrænsede PrestaShop-executor og registrerer resultatet som `succeeded`, `blocked` eller `failed`, før kørslen afsluttes.

Friskhedsblokeringer bevarer den konkrete kode. Klassificerede PrestaShop-fejl omsættes til stabile resultatkoder, mens ukendte interne fejl får en generisk meddelelse, så tekniske eller følsomme detaljer ikke kopieres ukontrolleret til auditloggen. Dette trin testes med simulerede adaptersvar og udfører ikke en live-skrivning.

Orkestreringslaget er verificeret sammen med resten af API'et: 38 testfiler og 219 tests bestod.

## Genoptagelse efter afbrudt udførelse

En `running` kørsel med en ventende beskrivelseshandling kan genoptages. Executoren genlæser først destinationsværdien. Står den godkendte målværdi allerede i PrestaShop, registreres handlingen som succes uden en ny `PATCH`. Det dækker et afbrud efter ekstern skrivning, men før lokal resultatlagring.

Orkestreringstesten dækker nu også dette resultat direkte: `writePerformed: false` registreres som en vellykket handling, hvorefter kørslen afsluttes normalt. Dermed bliver et observeret, allerede opnået mål ikke fejlagtigt behandlet som konflikt eller sendt til PrestaShop igen.

Hvis handlingens resultat allerede er gemt, men kørslen stadig er `running`, springer orkestratoren både adapter og resultatregistrering over og udfører kun den deterministiske kørselsafslutning. Det dækker et afbrud mellem lokal resultatlagring og samlet status.

Genoptagelsesforløbene er verificeret sammen med resten af API'et: 38 testfiler og 222 tests bestod uden live-skrivning.

## Lokal ende-til-ende-diagnose uden live-skrivning

Kommandoen `npm.cmd run db:description-run-check -w @productsync/api` opretter en midlertidig plan, godkendelse og forberedt kørsel i den lokale MySQL-database. PrestaShop-svarene simuleres i processen, mens orkestratoren, repositorylagene og alle statusopdateringer er de rigtige implementeringer.

Diagnosen kræver præcis én simuleret `PATCH`, et verificeret `succeeded`-resultat og samlet status `completed`. Til sidst slettes handling, kørsel, godkendelse og plan i sikker rækkefølge. Den sender ingen netværksanmodning til den lokale PrestaShop-installation.

Kontrollen er gennemført mod den lokale MySQL-database med det forventede resultat. Alle midlertidige poster blev ryddet op, og PrestaShop blev ikke kontaktet.

Den efterfølgende eksplicit godkendte live-diagnose gennemførte kørsel `description-live-run-1793658192488` mod det inaktive PrestaShop-testprodukt 20. Beskrivelsen blev skrevet og genlæst med den forventede værdi, og auditposterne blev bevaret i MySQL.

Livscykluslogikken er verificeret sammen med resten af API'et: 35 testfiler og 203 tests bestod.

Efter MySQL-repositoryet blev koblet på, bestod den fulde API-testsuite med 36 testfiler og 209 tests.

Den udvidede MySQL-kontrol gennemførte originalens handling med status `succeeded`, afsluttede kørslen som `completed` og gentog alle overgange idempotent. Retry-relation og oprydning blev samtidig verificeret, uden at PrestaShop blev kaldt.

## Forberedelse

`prepareSyncRun` kontrollerer planens godkendelsesfingeraftryk og danner handlingerne deterministisk: feltændringer først og produktoprettelser derefter. Konteksten med kørsel, bruger, tidspunkt og eventuel retry-relation leveres af backenden. En tom plan kan ikke blive til en kørsel.

HTTP-flowet kræver en særskilt bekræftelse fra godkendelsens ejer. Klienten sender et stabilt request-id, som også bruges som run-id. Gentagelse med samme plan, bruger og request-id returnerer derfor den allerede forberedte kørsel, mens modstridende indhold afvises. Resultatet har kun status `prepared`: ingen handling startes, og PrestaShop ændres ikke.

Start er et efterfølgende og separat trin, som kørslens ejer selv kan udføre for de understøttede almindelige handlinger. UI'et kræver en ny bekræftelse, før det kalder udførelses-endpointet, og viser derefter den serverberegnede slutstatus samt antal gennemførte, blokerede og fejlede handlinger. Serveren kontrollerer ejerskabet og udleder udføreridentiteten fra sessionen. Den eksisterende orkestrator bevarer friskhedskontrol, auditposter og den afgrænsede støtte til én verificeret beskrivelsesopdatering.

## Personlig historik

`GET /api/sync-runs` returnerer højst de 50 seneste kørsler, hvor `initiated_by_user_id` svarer til den autentificerede bruger. Bruger-id'et modtages ikke som forespørgselsparameter. Hver historikpost indeholder planreference, forberedelses-, start- og sluttidspunkt, status, retry-reference og serverberegnede handlingstal.

Webvisningen beskriver aktøren som **Dig**, fordi endpointet kun kan returnere den aktive brugers egne poster. Historikken er skrivefri og tilbyder ingen genstarts- eller udførelseshandling.

## Restriktiv produktoprettelse

En `product-create`-handling er selvbærende. Den godkendte plan indeholder både den restriktive produktplan og et snapshot af hver variants navn, leverandør-SKU, EAN, egenskaber og vægt. Udførelsen skal derfor ikke genlæse den oprindelige leverandørfil.

Den isolerede produktoprettelsesexecutor accepterer foreløbig præcis ét komplet produkt og ingen feltopdateringer i samme udførelse. Den kontrollerer godkendelsesfingeraftrykket og PrestaShop-versionen. Derefter slår den samtlige variantegenskaber op. Hver gruppe og værdi skal findes præcis én gang; ellers stoppes handlingen før første skrivning. Executoren opretter ikke globale egenskaber i PrestaShop.

Produktet oprettes inaktivt, skjult, ikke-bestilbart og uden synlig pris. Produktet genlæses og sammenholdes med den godkendte plan, før kombinationer oprettes. Kombinationerne får nul prisforskel og verificeres efter hver skrivning. En eksisterende korrekt kladde eller kombination genbruges ved genforsøg, mens en eksisterende reference med andet indhold blokerer udførelsen.

Produktoprettelsen har en særskilt orkestrator bag den ejerskabsbeskyttede HTTP-start. Kørslens `initiated_by_user_id` bevarer brugeren, der forberedte den, mens `started_by_user_id` registrerer samme sessionsvaliderede bruger som udfører. En kørende udførelse kan kun genoptages af samme bruger.

Serveren vælger beskrivelses- eller produktoprettelsesexecutoren ud fra den persistente handlingstype; klienten kan ikke vælge executor. Produktoprettelse er dog fortsat låst som standard med `PRESTASHOP_PRODUCT_CREATE_ENABLED=false`. Den aktiveres først efter migration, simuleret ende-til-ende-kontrol og en særskilt bekræftet live-test mod en inaktiv testkladde.

Kommandoen `npm.cmd run db:product-create-run-check -w @productsync/api` verificerer forløbet med rigtig MySQL-persistens og simulerede PrestaShop-operationer. Den gemmer midlertidigt plan, godkendelse, kørsel og handling, registrerer den sessionsvaliderede bruger som initiativtager og udfører, simulerer et restriktivt produkt med to kombinationer og kræver slutstatus `completed`.

Kontrollen er gennemført med det forventede resultat. Den sletter sine egne midlertidige databaseposter og foretager ingen netværksanmodning eller live-skrivning til PrestaShop. Standardlåsen forbliver derfor slået til, indtil en særskilt live-test bekræftes og gennemføres.

## Bekræftet live-test af restriktiv produktoprettelse

Den særskilte live-kontrol kræver både et eksplicit kommandoflag og en aktiv ProductSync-administrator. Skrivenøglen blev først kontrolleret skrivefrit mod PrestaShop-versionen og de eksisterende variantegenskaber. De nødvendige afgrænsede rettigheder er læsning af produkter, kombinationer, egenskabsgrupper, egenskabsværdier og lager samt oprettelse af produkter og kombinationer.

Den første udførelse oprettede produkt 22 som inaktivt, skjult, ikke-bestillingsbart og uden synlig pris. Den oprettede derefter den første kombination, men PrestaShop 9.2.1 udelod den tomme `images`-association i JSON-svaret. ProductSync klassificerede derfor kørslen som fejlet og foretog ingen automatisk gentagelse. En skrivefri diagnose bekræftede den præcise deltilstand, før videre handling blev godkendt.

Adapteren behandler nu tomme topniveau-arrays som tomme ressourcekollektioner og en udeladt billedassociation som en tom billedliste. En ny retry-kørsel refererede til den fejlede kørsel og genbrugte den samme godkendte plan. Executoren fandt produktet og den allerede korrekte første kombination og oprettede kun den manglende anden kombination.

Den afsluttende skrivefri kontrol bekræftede præcis ét produkt med reference `PRODUCTSYNC-LIVE-1794830092882`, produkt-id 22, restriktive sikkerhedsindstillinger, to kombinationer og lagerantal nul. Den oprindelige fejlede kørsel og den vellykkede retry er begge bevaret i auditsporet. Den almindelige serverlås `PRESTASHOP_PRODUCT_CREATE_ENABLED=false` forbliver standard, så live-testen aktiverer ikke automatisk produktoprettelse i brugerfladen.

## Afgrænsning

Repositorylaget gemmer nu en forberedt kørsel og alle dens handlinger i én transaktion. Det indlæser udelukkende den validerede plan og godkendelse fra databasen; en klientkopi kan derfor ikke bruges som skrivegrundlag. Gentagelse med samme run-id og identisk indhold er idempotent, mens andet indhold afvises. Et genforsøg får et nyt run-id og skal referere til en afsluttet `failed` eller `partially-failed` kørsel af samme plan. Kun handlinger med status `failed` eller `blocked` kopieres til genforsøget. Allerede gennemførte handlinger gentages aldrig.

Den personlige kørselshistorik gør nu denne repositoryregel tilgængelig som et eksplicit totrinsflow. Kun ejeren kan forberede genforsøget, og et stabilt request-id gør gentagen forberedelse idempotent. Den nye kørsel starter ikke automatisk; brugeren skal bekræfte udførelsen særskilt.

MVP'en blander ikke feltændringer og produktoprettelser i samme kørsel. De to handlingstyper har forskellige friskheds-, udførelses- og genforsøgsregler og udføres derfor som separate, selvstændigt auditerede kørsler. Afgrænsningen gælder kombinationen af handlingstyper; både flerhandlingsopdateringer og restriktiv produktoprettelse er understøttet hver for sig.

Statusovergange, udførelse af handlinger og adapterkald implementeres separat. Repositorylaget udfører ingen PrestaShop-skrivning.

## Lokal verifikation

Migration `002_sync_runs` er gennemført mod den lokale MySQL-database. Kysely-codegen introspekterede derefter fire domænetabeller og genererede typer til `sync_runs` og `sync_run_actions` sammen med plan- og godkendelsestabellerne. Build, lint og den fulde unit-testsuite bestod.

Den lokale kommando `npm.cmd run db:sync-runs-check -w @productsync/api` opretter midlertidigt en godkendt plan, en original kørsel og et selektivt genforsøg. Den kontrollerer genindlæsning, idempotens og konfliktbeskyttelse, lader originalens ene handling fejle kontrolleret og bekræfter, at genforsøget kun indeholder denne handling. Derefter slettes præcis kontrollens egne diagnoseposter.

Kontrollen er gennemført mod den lokale MySQL-database: original og retry blev genindlæst korrekt, gentagelsen var idempotent, og der blev ikke skrevet til PrestaShop. Den fulde API-testsuite bestod samtidig med 34 testfiler og 194 tests.
