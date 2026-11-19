# Kapitel 1 — Indledning og problemfelt

## 1.1 Baggrund

Webshops er afhængige af produktdata fra flere kilder. Leverandøren kan eksempelvis stille varenummer, EAN, pris, lagerinformation, mål og vægt til rådighed, mens webshoppen samtidig vedligeholder egne beskrivelser, kategorier, billeder og salgspriser. Dataene beskriver ofte de samme produkter, men de har ikke nødvendigvis samme feltnavne, struktur, format eller betydning. En værdi kan derfor ikke uden videre kopieres fra en leverandørkilde til webshoppen.

Projektets referencecase kommer fra en praktikperiode, hvor en ejer eller medarbejder fandt relevante produktoplysninger hos en leverandør og overførte dem manuelt til PrestaShop. Erfaringen dokumenterer arbejdsgangens karakter, men projektet har ikke målt dens tidsforbrug eller fejlfrekvens. Påstande om effektivisering og færre fejl behandles derfor som fagligt begrundede muligheder, ikke som dokumenterede effekter hos referencevirksomheden.

Den manuelle arbejdsgang synliggør alligevel et konkret integrationsproblem. Når produktdata overføres, skal en person først afgøre, hvilket eksisterende produkt eller hvilken variant oplysningerne tilhører. Derefter skal personen vurdere forskelle mellem leverandørens og webshoppens værdier. En direkte og ukritisk import kan blandt andet forbinde en variant med det forkerte produkt, anvende en værdi med ukendt enhed eller overskrive data, som webshoppen vedligeholder lokalt. Problemet er dermed ikke blot at flytte data, men at gøre match, fortolkning og ændringer kontrollerbare.

## 1.2 Datakilden som konkret reference

For at undersøge problemet med realistiske data anvender projektet et anonymiseret udsnit og en strukturel analyse af et XML-katalog fra Centrano. Det analyserede katalog indeholdt 7.198 produkt- eller variantposter fordelt på 2.646 `group_id`-værdier. Alle 7.198 modeller var unikke, mens 7.010 poster havde en gyldig og unik EAN, og 188 poster manglede EAN. Fundet viser, at én identifikator ikke er tilstrækkelig i alle tilfælde, og det understøtter behovet for en dokumenteret matchstrategi med både EAN og SKU.

Kataloget viser også, hvorfor syntaktisk gyldige data ikke nødvendigvis er fagligt sikre. Lagerfeltet havde kun værdier mellem 0 og 20, og 2.929 poster havde værdien 20. Det kan indikere, at 20 betyder “20 eller flere”, men betydningen er ikke bekræftet af leverandøren. Tilsvarende havde 750 poster vægten 0, og 865 poster havde volumen 0. Disse værdier skal bevares som observerede data, men de må ikke automatisk fortolkes som præcise lager- eller måleværdier.

Prisfelterne illustrerer samme problem. Kataloget indeholder `price`, `srp` og i nogle tilfælde `suggested_offer`, men valuta, momsgrundlag og den præcise forretningsmæssige betydning er ikke dokumenteret i det tilgængelige materiale. ProductSync kan derfor fortolke talformatet og vise værdien, men en ukendt prisbetydning må ikke drive en automatisk salgsprisændring. Denne konservative afgrænsning beskytter eksisterende data uden at påstå, at systemet kan erstatte den faglige viden om leverandøren.

Referencekataloget er ikke en universel model for leverandørdata. Andre leverandører kan anvende CSV, andre XML-hierarkier, andre identifikatorer og andre enheder. Centrano-felter som `group_id`, `model` og `in_stock` behandles derfor som kildespecifikke felter, der skal forbindes med neutrale begreber i en fælles produktmodel. Projektets brug af ordet *generisk* betyder således, at flere dokumenterede CSV- og XML-strukturer kan konfigureres til samme interne model. Det betyder ikke, at enhver vilkårlig fil kan forstås uden opsætning.

## 1.3 Problemfelt

Projektet samler problemfeltet i tre indbyrdes afhængige udfordringer.

Den første er **pålidelig synkronisering**. En synkronisering skal kunne forklare, hvilke handlinger der var planlagt, hvilke der blev udført, og hvilke der fejlede eller blev blokeret. Fejl i ét produkt bør ikke skjule allerede gennemførte resultater eller ukontrolleret gentage succesfulde handlinger ved et genforsøg.

Den anden er **beskyttelse af eksisterende produktdata**. Leverandørens værdi er ikke automatisk mere korrekt end PrestaShops værdi. Nogle felter, eksempelvis lokale beskrivelser, kategorier, billeder eller salgspriser, kan være vedligeholdt med et andet formål. Systemet skal derfor have en sikker standard, feltbaserede regler og en kontrol af, om PrestaShop er ændret, efter en plan blev dannet.

Den tredje er **understøttelse af brugerens konflikthåndtering**. Brugeren skal kunne forstå, hvorfor en variant er sikkert, tvetydigt eller slet ikke matchet, og se eksisterende og leverede værdier side om side. En teknisk korrekt sikkerhedsmekanisme har begrænset værdi, hvis brugerfladen gør konsekvensen af valget uklar.

Udfordringerne kan ikke løses uafhængigt. Et korrekt match er en forudsætning for en meningsfuld feltsammenligning. En korrekt sammenligning er en forudsætning for en præcis ændringsplan. Planen skal igen bindes til brugerens godkendelse og kontrolleres mod aktuelle destinationsdata, før en ekstern ændring kan betragtes som sikker.

## 1.4 Problemformulering

På den baggrund undersøger projektet følgende problemformulering:

> Hvordan kan en webbaseret integrationsløsning designes og udvikles til at understøtte pålidelig synkronisering af leverandørdata med PrestaShop, samtidig med at eksisterende produktdata beskyttes, og brugeren understøttes i at identificere og håndtere datakonflikter?

Problemformuleringen lægger vægt på *understøtte*. Projektet undersøger ikke, om alle produktdata kan automatiseres uden menneskelig vurdering. Det undersøger i stedet, hvordan en løsning kan gøre datagrundlag, match, forskelle, beslutninger og resultater synlige og kontrollerbare.

## 1.5 Projektets løsning og afgrænsning

ProductSync er udviklet som en selvstændig webbaseret bachelorprototype. Brugeren kan indlæse en lokal CSV- eller XML-fil, forbinde leverandørens felter med en normaliseret model, gennemgå produktmatch og feltkonflikter samt danne en skrivefri ændringsplan. Godkendelse og udførelse er separate handlinger, og resultater gemmes med bruger, tidspunkt og status. Kommunikationen med PrestaShop ligger bag en særskilt adapter, så import-, match- og konfliktlogikken ikke afhænger direkte af webshoppens API-format.

MVP'en er afprøvet mod en lokal PrestaShop 9.2.1-installation og en separat ProductSync-database. Den demonstrerer kontrollerede beskrivelsesændringer og restriktiv oprettelse af inaktive produktkladder som separate kørselstyper. Den er ikke et komplet PIM- eller ERP-system, en platform til flere webshops eller et produktionsklart SaaS-produkt. Automatisk lager- og salgsprissynkronisering, fri HTTPS-import, CSV-eksport og automatisk rollback er heller ikke implementeret.

Afgrænsningen gør det muligt at undersøge de centrale sikkerheds- og brugerbeslutninger i et sammenhængende flow uden at skjule ukendte forretningsregler bag teknisk automatisering. Resultaterne kan dermed vise, om den valgte tilgang er realistisk inden for MVP'en, men de kan ikke alene dokumentere produktionsmodenhed eller generalisere effekten til alle virksomheder og leverandører.

## Kildegrundlag for kapitlet

Kapitlet er udarbejdet på baggrund af `PROJECT.md`, `REQUIREMENTS.md`, `docs/research/centrano-catalog-analysis.md`, `docs/architecture/system-context.md` og `docs/report/open-clarifications.md`. Interne filhenvisninger skal erstattes eller suppleres med rapportens endelige kilde- og bilagshenvisninger ved samling i uddannelsens skabelon.
