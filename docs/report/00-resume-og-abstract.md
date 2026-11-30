# Resumé og abstract — arbejdsudkast

## Dansk resumé

Projektet undersøger, hvordan en webbaseret integrationsløsning kan synkronisere leverandørdata med PrestaShop, beskytte eksisterende produktdata og hjælpe brugeren med datakonflikter.

Bachelorprototypen ProductSync importerer lokale CSV- og XML-filer gennem konfigurerbar feltmapping til en fælles produktmodel. Varianter matches med EAN og SKU, og sikre, tvetydige og manglende match vises særskilt. Feltforskelle præsenteres side om side og samles efter brugerens valg i en skrivefri ændringsplan. Plan, godkendelse, forberedelse og udførelse er separate tilstande, og destinationen kontrolleres igen før skrivning.

Evalueringen kombinerer automatiserede tests, database- og live-kontroller samt en kvalitativ brugertest med én deltager. Den dokumenterer blandt andet feltbeskyttelse, blokering ved ændrede destinationsdata, delvise resultater, selektivt genforsøg og behandling af 7.500 poster uden datatab. En afgrænset live-test verificerede restriktiv produktoprettelse mod PrestaShop 9.2.1. Efter iteration gennemførte deltageren de målrettede opgaver uden hjælp og kritiske fejl, men resultatet kan ikke generaliseres statistisk.

Projektet konkluderer, at flere sammenhængende kontroller kan understøtte pålidelighed og databeskyttelse bedre end direkte automatisk import. ProductSync demonstrerer tilgangen for MVP'ens afgrænsede skriveoperationer, men er ikke produktionsmoden. Bredere brugertest, afklaret leverandørsemantik, flere platformsversioner og produktionssikker drift er nødvendige næste trin.

**Nøgleord:** produktdata, PrestaShop, dataintegration, synkronisering, datakonflikter, sporbarhed.

## English abstract

This project investigates how a web-based integration solution can synchronize supplier data with PrestaShop, protect existing product data, and support users in resolving data conflicts.

The ProductSync bachelor prototype imports local CSV and XML files through configurable mappings into a shared product model. Variants are matched by EAN and SKU, and safe, ambiguous, and missing matches are presented separately. Field differences are shown side by side and collected in a write-free change plan. Planning, approval, preparation, and execution are separate states, and destination data is checked again before writing.

The evaluation combines automated tests, database and live checks, and a qualitative usability test with one participant. It documents field protection, blocking when destination data changes, partial results, selective retries, and processing 7,500 records without data loss. A limited live test verified restrictive product creation against PrestaShop 9.2.1. After iteration, the participant completed the targeted tasks without assistance or critical errors, but the result is not statistically generalizable.

The project concludes that connected controls can support reliability and data protection better than direct automatic import. ProductSync demonstrates this approach for the MVP's limited write operations but is not production-ready. Broader usability evaluation, clarified supplier semantics, additional platform versions, and production-grade operations remain necessary.

**Keywords:** product data, PrestaShop, data integration, synchronization, data conflicts, auditability.
