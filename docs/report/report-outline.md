# Rapportdisposition og kobling til undersøgelsen

## Princip

Rapporten organiseres efter problemformuleringens argument, ikke efter den rækkefølge koden blev skrevet i. Hvert hovedkapitel skal bidrage til at besvare mindst ét af disse spørgsmål:

1. Hvordan gøres synkroniseringen pålidelig?
2. Hvordan beskyttes eksisterende produktdata?
3. Hvordan understøttes brugeren i at identificere og håndtere konflikter?

Rapporten må ved individuelt projekt højst fylde 30 normalsider. Forside, indholdsfortegnelse, litteraturliste og bilag tæller ikke med. Den officielle definition af en normalside skal fortsat afklares. Procenterne nedenfor er en relativ prioritering af rapportens brødtekst, ikke faste krav.

## Samlerækkefølge i den endelige skabelon

Repositoryet indeholder ingen institutionsspecifik rapportskabelon. Følgende rækkefølge er derfor et neutralt samlegrundlag og skal tilpasses de øvrige officielle formkrav:

1. titelblad med de krævede administrative oplysninger og en tydelig URL til den online tilgængelige prototype,
2. dansk resumé og eventuelt engelsk abstract,
3. indholdsfortegnelse og eventuelle figur- og tabelfortegnelser,
4. kapitel 1–10 i den rækkefølge, der er angivet nedenfor,
5. litteraturliste,
6. bilagsoversigt,
7. Bilag A–H,
8. eventuel særskilt kodeleverance med versionsbinding.

Forside, indholdsfortegnelse, litteraturliste og bilag tæller ifølge projektbeskrivelsen ikke med i maksimumomfanget. Projektbeskrivelsen nævner ikke resumé og abstract i denne undtagelse, så deres placering i normalsideoptællingen skal afklares. Der indsættes ikke tomme administrative værdier eller opfundne formkrav i manuskriptet.

## Foreslået disposition

### Resumé og abstract

**Udkast:** `docs/report/00-resume-og-abstract.md`.

**Formål:** Sammenfat problem, metode, centrale resultater, konklusion og begrænsninger uden at introducere ny evidens. Længde og sprog tilpasses uddannelsens formkrav.

### 1. Indledning og problemfelt — ca. 8 %

**Udkast:** `docs/report/01-indledning-og-problemfelt.md`.

**Formål:** Introducér den manuelle referencearbejdsgang, risikoen ved leverandørdata og hvorfor en kontrolleret integrationsløsning er relevant.

**Indhold:**

- praksiskontekst og manuel overførsel til PrestaShop,
- problemet med forskellige felter, formater, identifikatorer og lokale værdier,
- problemformulering,
- afgrænsning til ProductSync som bachelorprototype.

**Grundlag:** `PROJECT.md`, `REQUIREMENTS.md` afsnit 1, `docs/research/centrano-catalog-analysis.md` og `docs/report/open-clarifications.md`.

**Forsigtighed:** Praktikerfaringen kan bruges som referencecase, men antagelser om tidsforbrug og fejlfrekvens må ikke fremstilles som målte forhold uden selvstændig empiri.

### 2. Krav og afgrænsning — ca. 10 %

**Udkast:** `docs/report/02-krav-og-afgraensning.md`.

**Formål:** Omsæt problemformuleringen til testbare krav og tydeliggør, hvad prototypen ikke forsøger at bevise.

**Indhold:**

- primær aktør og rollerne medarbejder/administrator,
- Must/Should-prioritering,
- funktionelle krav og centrale forretningsregler,
- operationalisering af `pålidelig`, `beskyttet` og `understøttet`,
- MVP-afgrænsninger: lokalt miljø, ét målsprog, separate kørselstyper, ingen produktionsmodenhed.

**Grundlag:** `REQUIREMENTS.md`, `docs/ux/user-stories.md`, `docs/ux/terminology-and-states.md` og Bilag A.

### 3. Metode — ca. 10 %

**Udkast:** `docs/report/03-metode.md`.

**Formål:** Forklar hvordan produktudvikling, tekniske forsøg og evaluering tilsammen bruges til at besvare problemformuleringen.

**Indhold:**

- iterativ og risikobaseret udvikling,
- tidlige PrestaShop-spikes før fuldt flow,
- automatiserede testlag og databasekontroller,
- opgavebaseret kvalitativ brugertest og iteration,
- AI som dokumenteret sparringspartner under brugerens faglige ansvar,
- validitet, reproducerbarhed og etiske hensyn.

**Grundlag:** `docs/testing/test-strategy.md`, `docs/testing/final-usability-test.md`, `docs/architecture/risk-assessment.md`, relevante uddrag fra `AI-LOG.md` og `DECISIONS.md`.

**Forsigtighed:** Én testdeltager giver konkrete kvalitative fund, men ikke statistisk generaliserbar evidens.

### 4. Analyse af data og integration — ca. 10 %

**Udkast:** `docs/report/04-analyse-af-data-og-integration.md`.

**Formål:** Begrund den fælles datamodel og de regler, der ligger før en ændring kan planlægges.

**Indhold:**

- forskelle mellem CSV-, XML- og PrestaShop-data,
- normalisering og leverandørprofiler,
- variantniveau, EAN-prioritet og SKU-fallback,
- sikkert, tvetydigt og manglende match,
- feltkonflikter og beskyttelsespolitik.

**Grundlag:** `docs/research/centrano-catalog-analysis.md`, `docs/architecture/normalized-product-model.md`, `docs/architecture/mvp-field-scope.md`, `docs/architecture/variant-matching.md` og `docs/architecture/field-conflict-policy.md`.

### 5. Design og arkitektur — ca. 18 %

**Udkast:** `docs/report/05-design-og-arkitektur.md`.

**Formål:** Forklar de designvalg, der konkret understøtter pålidelighed, databeskyttelse og brugerens beslutninger.

**Indhold:**

- systemkontekst og modulær monolit,
- grænsen mellem generisk motor og PrestaShop-adapter,
- personlige sessioner og rollegrænser,
- append-only match- og konfliktbeslutninger,
- uforanderlig ændringsplan og indholdsbundet godkendelse,
- særskilt forberedelse, start, friskhedskontrol og resultat,
- delvis fejl, idempotens og selektivt genforsøg.

**Grundlag:** `docs/architecture/system-context.md`, de øvrige arkitekturdokumenter i `docs/architecture/`, Bilag B og udvalgte beslutninger fra `DECISIONS.md`.

**Vigtig argumentation:** Godkendelse er ikke sikkerhed alene. Beskyttelsen opstår gennem flere lag: servervalideret identitet, feltpolitik, snapshots, fingeraftryk, friskhedskontrol, restriktive standarder og auditspor.

### 6. Implementering af det vertikale flow — ca. 14 %

**Udkast:** `docs/report/06-implementering-af-det-vertikale-flow.md`.

**Formål:** Vis hvordan de vigtigste designvalg realiseres i et sammenhængende forløb uden at gennemgå alle filer.

**Indhold:**

1. filkontrol og normalisering,
2. produktmatch og personligt valg,
3. feltvis sammenligning og konfliktbeslutning,
4. skrivefri ændringsplan og godkendelse,
5. kontrolleret synkroniseringskørsel,
6. resultat, historik og genforsøg,
7. restriktiv oprettelse af nye produkter som separat kørselstype.

**Grundlag:** relevante kildefiler, API-kontrakter, skærmbilleder fra det endelige flow og installations-/demovejledningen.

**Afgrænsning:** Kodeuddrag bruges kun, når de forklarer en central mekanisme. Repositoryets commit er den fulde kodeevidens.

### 7. Test og resultater — ca. 15 %

**Udkast:** `docs/report/07-test-og-resultater.md`.

**Formål:** Fremlæg evidens efter risiko og succeskriterium frem for efter antal tests.

**Indhold:**

- teststrategi og kvalitetsporte,
- godkendt flerhandlingsudførelse,
- feltbeskyttelse og ændret destination før skrivning,
- delvis fejl og selektivt genforsøg,
- credential- og auditkontrol,
- kapacitet på 7.500 poster,
- afgrænset live-test mod PrestaShop 9.2.1,
- samlet regression og grøn CI.

**Grundlag:** Bilag C, testfilerne udpeget i `docs/report/appendix-index.md` og de registrerede resultater i `docs/testing/mvp-evaluation.md`.

**Forsigtighed:** Testantal er kontekst, ikke et selvstændigt bevis. Hvert resultat forbindes med den risiko eller regel, det undersøger.

### 8. Brugerevaluering og iteration — ca. 8 %

**Udkast:** `docs/report/08-brugerevaluering-og-iteration.md`.

**Formål:** Undersøg om brugerfladen hjælper en medarbejder med at forstå match, konflikter, ændringsplan og genforsøg.

**Indhold:**

- deltagerprofil og neutral opgaveformulering,
- første problemer med informationsmængde og tekniske ord,
- iteration til progressive faser,
- fund om tvetydigt EAN/SKU-match,
- afsluttende opgaver med ændringsplan og genforsøg,
- konkrete fejl fundet gennem det realistiske forløb,
- begrænsninger ved én deltager.

**Grundlag:** Bilag D og UX-delen af `docs/testing/test-evaluation-matrix.md`.

### 9. Diskussion — ca. 10 %

**Udkast:** `docs/report/09-diskussion.md`.

**Formål:** Vurdér resultaternes styrke, alternativer og overførbarhed kritisk.

**Indhold:**

- om de tre dele af problemformuleringen er tilstrækkeligt belyst,
- sikkerhed kontra arbejdsgang og hvorfor alle handlinger ikke kræver administrator,
- trade-off mellem generisk motor og konkret PrestaShop-understøttelse,
- separate kørselstyper kontra blandede planer,
- lokal testinstallation og version 9.2.1 som begrænsning,
- manglende bred brugerevaluering,
- åbne forhold: valuta/moms, HTTPS-import, flere feltexecutorer og eventuel rollback.

**Grundlag:** `docs/testing/mvp-evaluation.md`, `docs/architecture/risk-assessment.md`, `docs/report/open-clarifications.md`, `DECISIONS.md` og Bilag E.

### 10. Konklusion og perspektivering — ca. 5 %

**Udkast:** `docs/report/10-konklusion-og-perspektivering.md`.

**Formål:** Besvar problemformuleringen direkte og kort.

**Konklusionen bør:**

- svare særskilt på pålidelighed, databeskyttelse og konflikthåndtering,
- skelne mellem demonstreret MVP og produktionsmoden løsning,
- nævne de vigtigste dokumenterede resultater,
- undgå at introducere ny evidens.

**Perspektivering:** Prioritér få realistiske næste trin: flere brugertests, eksplicit prisgrundlag, bredere feltudførelse, produktionssikker deployment og eventuel kontrolleret rollback.

## Sporbarhed fra problemformulering til rapport

| Del af problemformuleringen | Primære kapitler | Central evidens |
|---|---|---|
| Pålidelig synkronisering | 4–7 og 9 | Ændringsplan, godkendelsesfingeraftryk, status pr. handling, delvis fejl, idempotens og selektivt genforsøg |
| Beskyttelse af eksisterende data | 4–7 og 9 | Feltpolitik, sikker standard, snapshots, friskhedskontrol, credential-test og auditkæde |
| Identifikation og håndtering af konflikter | 4–6 og 8–9 | EAN/SKU-match, feltvis sammenligning, brugerens valg, ændringsplan og kvalitativ brugertest |

## Skrivekontrol for hvert kapitel

Før et kapitel betragtes som færdigt, kontrolleres:

- Hvilken del af problemformuleringen bidrager kapitlet til?
- Er påstanden understøttet af kilde, produktbevis eller evaluering?
- Er observation, fortolkning og konklusion adskilt?
- Er begrænsninger og modstridende fund bevaret?
- Er tekniske detaljer forklaret ud fra deres faglige betydning?
- Henviser teksten til korrekt bilag uden at gentage bilaget?

