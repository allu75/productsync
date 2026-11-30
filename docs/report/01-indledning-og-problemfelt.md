# Kapitel 1 — Indledning og problemfelt

## 1.1 Baggrund

Webshops modtager produktdata fra leverandører, men vedligeholder samtidig egne beskrivelser, kategorier, billeder og priser. Kilderne kan beskrive samme produkt med forskellige feltnavne, strukturer, formater og betydninger. En leverandørværdi kan derfor ikke uden videre kopieres til webshoppen.

Projektets referencecase kommer fra en praktikperiode, hvor produktoplysninger blev overført manuelt til PrestaShop. Erfaringen beskriver arbejdsgangen, men projektet har ikke målt tidsforbrug eller fejlfrekvens. Effektivisering og færre fejl behandles derfor som mulige gevinster, ikke dokumenterede effekter.

Integrationsproblemet består i først at identificere korrekt produkt og variant og derefter vurdere forskelle mellem leverandørens og webshoppens værdier. En ukritisk import kan forbinde data med forkert destination, anvende en ukendt enhed eller overskrive lokalt vedligeholdte oplysninger. Opgaven er dermed ikke blot at flytte data, men at gøre match, fortolkning og ændringer kontrollerbare.

## 1.2 Datagrundlag

Projektet anvender en strukturel analyse og anonymiserede eksempler fra et Centrano XML-katalog med 7.198 poster fordelt på 2.646 `group_id`-værdier. Alle modeller var unikke, mens 7.010 poster havde gyldig, unik EAN, og 188 manglede EAN. Det begrunder en matchstrategi med både EAN og SKU.

Syntaktisk gyldige data er ikke nødvendigvis fagligt entydige. Lagerfeltet lå mellem 0 og 20, og 2.929 poster havde værdien 20, men det er ikke bekræftet, om tallet betyder præcis 20 eller “20 eller flere”. Der fandtes også nulværdier for vægt og volumen. Prisfelterne `price`, `srp` og `suggested_offer` mangler dokumenteret valuta, moms- og rabatgrundlag. ProductSync kan vise og analysere værdierne, men ukendt betydning må ikke udløse automatisk lager- eller salgsprisskrivning.

Centrano er en referencekilde, ikke en universel leverandørmodel. Kildespecifikke felter forbindes derfor med neutrale begreber. *Generisk* betyder her, at dokumenterede CSV- og XML-strukturer kan konfigureres til samme interne model, ikke at enhver fil forstås automatisk.

## 1.3 Problemfelt og problemformulering

Projektet undersøger tre afhængige udfordringer:

- **Pålidelig synkronisering:** Planlagte, gennemførte, blokerede og fejlede handlinger skal kunne spores, og genforsøg må ikke gentage registrerede succeser.
- **Beskyttelse af eksisterende data:** Leverandørdata er ikke automatisk mere korrekte. Feltregler, en sikker standard og kontrol af aktuelle destinationsværdier skal forhindre utilsigtede overskrivninger.
- **Understøttelse af konflikthåndtering:** Brugeren skal forstå matchgrundlag, feltforskelle og konsekvensen af sine valg.

Et korrekt match er forudsætningen for en meningsfuld sammenligning, som igen er grundlaget for en præcis og godkendelig ændringsplan. Derfor undersøger projektet:

> Hvordan kan en webbaseret integrationsløsning designes og udvikles til at understøtte pålidelig synkronisering af leverandørdata med PrestaShop, samtidig med at eksisterende produktdata beskyttes, og brugeren understøttes i at identificere og håndtere datakonflikter?

Ordet *understøtte* er centralt. Projektet søger ikke fuld automatisering, men et flow, hvor datagrundlag, beslutninger, ændringer og resultater er synlige og kontrollerbare.

## 1.4 Løsning og afgrænsning

ProductSync er en webbaseret bachelorprototype. Brugeren kan indlæse lokal CSV eller XML, forbinde felter med en normaliseret model, gennemgå produktmatch og feltkonflikter samt danne en skrivefri ændringsplan. Godkendelse og udførelse er separate handlinger, resultater gemmes med bruger, tidspunkt og status, og PrestaShop-kommunikationen ligger bag en adapter.

MVP'en er afprøvet mod lokal PrestaShop 9.2.1 og en separat ProductSync-database. Den demonstrerer kontrollerede beskrivelsesændringer og restriktiv oprettelse af inaktive produktkladder som separate kørselstyper. Den omfatter ikke produktionsdrift, flere webshops, automatisk lager- eller salgsprissynkronisering, fri HTTPS-import, CSV-eksport eller automatisk rollback.

Afgrænsningen gør det muligt at undersøge sikkerheds- og brugerbeslutninger i et sammenhængende flow. Resultaterne gælder den dokumenterede MVP og kan ikke alene generaliseres til alle virksomheder, leverandører eller produktionsmiljøer.

## Kildegrundlag for kapitlet

Krav og problemgrundlag dokumenteres i Bilag A, kataloganalyse og eksempeldata i Bilag G samt systemgrænsen i Bilag B. Ubesvarede organisatoriske og leverandørspecifikke spørgsmål bevares som begrænsninger.
