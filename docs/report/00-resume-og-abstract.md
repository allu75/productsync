# Resumé og abstract — arbejdsudkast

Teksterne skal tilpasses uddannelsens officielle længde- og sprogkrav. De sammenfatter den eksisterende rapport og introducerer ikke ny evidens.

## Dansk resumé

Webshops modtager produktdata fra leverandører, men dataenes struktur, identifikatorer og betydning stemmer ikke nødvendigvis overens med de værdier, der allerede vedligeholdes i webshoppen. Projektet undersøger derfor, hvordan en webbaseret integrationsløsning kan understøtte pålidelig synkronisering med PrestaShop, beskytte eksisterende produktdata og hjælpe brugeren med at identificere og håndtere datakonflikter.

Som svar er bachelorprototypen ProductSync udviklet gennem en iterativ og risikobaseret proces. Løsningen importerer lokale CSV- og XML-filer gennem konfigurerbar feltmapping til en fælles produktmodel. Varianter matches med EAN og SKU, mens sikre, tvetydige og manglende match vises særskilt. Feltforskelle præsenteres side om side, og brugerens beslutninger samles i en skrivefri ændringsplan. Plan, godkendelse, forberedelse og udførelse er separate tilstande, og den aktuelle PrestaShop-værdi kontrolleres igen før en understøttet skrivning.

Evalueringen kombinerer automatiserede test, database- og live-kontroller samt en kvalitativ brugertest med én deltager. Testene dokumenterer blandt andet feltbeskyttelse, blokering ved ændret destination, delvise resultater, selektivt genforsøg og behandling af 7.500 repræsentative poster uden datatab. En afgrænset live-test verificerede restriktiv produktoprettelse mod en lokal PrestaShop 9.2.1. Efter iteration gennemførte brugertestdeltageren de målrettede opgaver uden hjælp og uden kritiske fejl, men resultatet kan ikke generaliseres statistisk.

Projektet konkluderer, at pålidelighed og databeskyttelse bedst understøttes gennem flere sammenhængende kontroller frem for direkte automatisk import. ProductSync demonstrerer denne tilgang for MVP'ens afgrænsede skriveoperationer, men er ikke produktionsmoden. Bredere brugertest, afklaring af leverandørsemantik, flere versionsafprøvninger og produktionssikker drift er nødvendige næste trin.

**Nøgleord:** produktdata, PrestaShop, dataintegration, synkronisering, datakonflikter, sporbarhed.

## English abstract

Online stores receive product data from suppliers, but the structure, identifiers and meaning of that data do not necessarily correspond to the values already maintained in the store. This project therefore investigates how a web-based integration solution can support reliable synchronization with PrestaShop while protecting existing product data and helping users identify and resolve data conflicts.

In response, the ProductSync bachelor prototype was developed through an iterative and risk-based process. It imports local CSV and XML files through configurable field mappings into a shared product model. Variants are matched by EAN and SKU, while safe, ambiguous and missing matches are presented separately. Field differences are shown side by side, and the user's decisions are collected in a write-free change plan. Planning, approval, preparation and execution are separate states, and the current PrestaShop value is checked again before a supported write operation.

The evaluation combines automated tests, database and live checks, and a qualitative usability test with one participant. The tests document field protection, blocking when destination data has changed, partial results, selective retries, and the processing of 7,500 representative records without data loss. A limited live test verified restrictive product creation against a local PrestaShop 9.2.1 installation. After interface iteration, the participant completed the targeted tasks without assistance or critical errors; however, the result is not statistically generalizable.

The project concludes that reliability and data protection are best supported through several connected controls rather than direct automatic import. ProductSync demonstrates this approach for the MVP's limited write operations, but it is not production-ready. Broader usability evaluation, clarification of supplier semantics, testing across additional platform versions, and production-grade operations remain necessary next steps.

**Keywords:** product data, PrestaShop, data integration, synchronization, data conflicts, auditability.

