# Brugerhistorier for ProductSync

## Formål

Brugerhistorierne omsætter ProductSyncs krav og godkendte wireframe-flow til konkrete brugerbehov. De bruges til at afgrænse MVP'en, planlægge implementeringen og udlede accepttests.

Historierne beskriver behov og forventet resultat, ikke den tekniske løsning. Benævnelser i brugergrænsefladen er foreløbige og skal senere brugertestes. Eksempelvis kan det tekniske begreb *feltmapping* vises som *Tilpas leverandørdata*.

## Roller

- **Medarbejder:** importerer og gennemgår leverandørdata, håndterer match og konflikter samt godkender synkroniseringer.
- **Administrator:** har medarbejderens muligheder og kan desuden administrere brugere, forbindelser og systemkritisk konfiguration.

## MVP-forløb

### US-01 — Log ind

**Som medarbejder vil jeg kunne logge ind med min personlige konto, så mine handlinger er beskyttede og kan spores.**

- **Prioritet:** Must
- **Relaterede krav:** FR-007, FR-008
- **Acceptkriterier:**
  - Gyldige loginoplysninger giver adgang til de funktioner, rollen tillader.
  - Ugyldige loginoplysninger giver en forståelig fejl uden at afsløre følsomme oplysninger.
  - Væsentlige handlinger registreres på den bruger, der er logget ind.

### US-02 — Vælg leverandør og datakilde

**Som medarbejder vil jeg vælge en leverandørprofil og en filkilde, så ProductSync ved, hvordan data skal indlæses.**

- **Prioritet:** Must for manuel CSV/XML-upload; Should for HTTPS-URL
- **Relaterede krav:** FR-002, FR-003, FR-004
- **Acceptkriterier:**
  - Brugeren kan vælge en eksisterende leverandørprofil.
  - Brugeren kan uploade en understøttet CSV- eller XML-fil.
  - En ugyldig eller ikke-understøttet fil ændrer ikke data i PrestaShop.
  - Filtype, størrelse og grundlæggende struktur kontrolleres før videre behandling.

**CSV-afgrænsning:** Kolonnenavne i første række, komma eller semikolon, citerede værdier og UTF-8. Hver række er som udgangspunkt en variant.

**XML-afgrænsning:** Gyldig XML med et valgt eller bekræftet gentaget postelement og enkle stier til underliggende elementer eller attributter. Namespaces, mixed content og vilkårligt komplekse eller rekursive strukturer er ikke del af MVP'en.

Efter parsing behandles begge formater gennem samme normaliserede importforløb.

### US-03 — Tilpas leverandørdata

**Som medarbejder vil jeg forbinde leverandørens oplysninger med ProductSyncs fælles produktfelter, så forskellige filstrukturer kan behandles ensartet.**

- **Prioritet:** Must
- **Relaterede krav:** FR-005, FR-006
- **Acceptkriterier:**
  - Fundne kildefelter vises med eksempelværdier.
  - Brugeren kan vælge, hvilket ProductSync-felt et kildefelt svarer til.
  - ProductSync må foreslå en forbindelse, men brugeren skal aktivt bekræfte den.
  - Manglende obligatoriske forbindelser vises tydeligt.
  - En gyldig opsætning kan gemmes og genbruges på leverandørprofilen.
  - Både administratorer og medarbejdere kan ændre opsætningen.
  - Oprettelse og ændringer registreres med bruger og tidspunkt.
  - Ved genbrug advarer ProductSync, hvis den forventede filstruktur har ændret sig.
  - Normaliserede produkter og varianter kan forhåndsvises før matching.

**Transformationer i MVP'en:** Fjernelse af overflødige mellemrum, tom tekst til manglende værdi, decimalpunkt/-komma, kg/g, cm/mm samt konfigurerede ja/nej- og lagerstatusværdier. EAN og SKU behandles som tekst, og oprindelig og omdannet værdi vises i forhåndsvisningen. Vilkårlige scripts, valutakonvertering og avancerede brugerformler understøttes ikke.

### US-04 — Gennemgå datakvalitet

**Som medarbejder vil jeg se fejl og advarsler i leverandørdata, så jeg kan forstå, hvilke poster der kan fortsætte, og hvilke der kræver handling.**

- **Prioritet:** Must
- **Acceptkriterier:**
  - Fejl vises med post, felt, problem og om muligt forslag til løsning.
  - Systemet skelner mellem filfejl, postfejl og advarsler.
  - En filfejl eller ufortolkelig grundstruktur stopper hele importen.
  - En postfejl isolerer den berørte produkt- eller variantpost, mens uafhængige gyldige poster kan fortsætte.
  - En advarsel tillader fortsat behandling af posten.
  - Oversigten viser tydeligt, hvad der kan fortsætte, og hvad der er udeladt.
  - Oversigten viser antal gyldige poster, postfejl og advarsler.
  - Brugeren kan filtrere fund efter klassifikation.
  - Hvert fund viser post eller variant, felt, problem og om muligt en løsning.
  - Brugeren kan åbne et fund og se den relevante kildeværdi.
  - Ingen ændringer sendes til PrestaShop under valideringen.

**Should-udvidelse:** Valideringsfund kan hentes som en CSV-fejlrapport.

### US-05 — Gennemgå automatiske variantmatch

**Som medarbejder vil jeg se, hvordan hver leverandørvariant er matchet, så jeg kan kontrollere sikre og usikre resultater.**

- **Prioritet:** Must
- **Relaterede krav:** BR-007, BR-008
- **Acceptkriterier:**
  - Hver variant klassificeres som sikkert EAN-match, sikkert SKU-match, tvetydigt match eller ikke matchet.
  - Matchgrundlaget vises for den enkelte variant.
  - Modstrid mellem EAN og SKU behandles som tvetydig og accepteres ikke automatisk.
  - En usikker variant arver ikke en anden variants sikre match.
  - Brugeren kan filtrere oversigten efter matchstatus.
  - Sikre match kan fortsætte til konfliktsammenligning, men kan stadig åbnes og kontrolleres.
  - Massegodkendelse eller tilsvarende massehandling kan kun anvendes på sikre match.

### US-06 — Afgør usikre match

**Som medarbejder vil jeg manuelt kunne vælge det korrekte PrestaShop-produkt eller markere posten som ny, så tvetydige og manglende match håndteres kontrolleret.**

- **Prioritet:** Must
- **Relaterede krav:** FR-001, BR-007, BR-009
- **Acceptkriterier:**
  - Relevante kandidater vises med identifikatorer og støttende produktdata.
  - Brugeren kan bekræfte en kandidat, afvise match eller vælge oprettelse som nyt produkt.
  - En ikke-matchet variant kan også ignoreres i den aktuelle kørsel.
  - Tvetydige og ikke-matchede varianter omfattes ikke af massegodkendelse.
  - Den manuelle beslutning og brugeren bag den registreres.
  - Ved manglende hovedreference kan varianter grupperes, og en unik intern hovedreference indtastes manuelt.

### US-07 — Gennemgå forskelle og konflikter

**Som medarbejder vil jeg sammenligne eksisterende og leverede værdier, så jeg kan afgøre, hvilke ændringer der er korrekte.**

- **Prioritet:** Must
- **Relaterede krav:** BR-001 til BR-005
- **Acceptkriterier:**
  - Eksisterende værdi, leverandørværdi og foreslået handling vises sammen.
  - Ændringer grupperes efter produkt og variant.
  - Hvis brugeren ikke vælger andet, bevares den eksisterende værdi.
  - Salgspris, EAN, kategorier og billeder på eksisterende produkter er som udgangspunkt beskyttede.
  - Manglende EAN eller billeder kan kun foreslås efter et sikkert match og kræver manuel godkendelse.
  - Beskrivelse og indkøbspris kræver særskilt godkendelse.
  - Beskrivelse og indkøbspris vises i separate godkendelsesgrupper.
  - Specifikationer, mål og vægt kan godkendes samlet inden for en tydelig feltgruppe.
  - Massehandlinger kan kun påvirke én navngiven feltgruppe ad gangen og viser antallet af berørte værdier.
  - Lagerstatus vises informativt og synkroniseres ikke i MVP'en.

### US-08 — Opret et nyt inaktivt produkt

**Som medarbejder vil jeg klargøre et ikke-matchet leverandørprodukt til oprettelse, så nye produkter kan overføres uden at blive offentliggjort automatisk.**

- **Prioritet:** Must
- **Relaterede krav:** FR-001, BR-009, BR-010
- **Acceptkriterier:**
  - Produktet har mindst navn, unik hovedreference og én variant med unik SKU.
  - EAN er valgfrit og må ikke alene blokere oprettelsen.
  - Hovedprodukt og varianter vises samlet før godkendelse.
  - Produktet oprettes inaktivt i PrestaShop.
  - Endelig kontrol og aktivering foretages direkte i PrestaShop.

### US-09 — Godkend den samlede ændringsplan

**Som medarbejder vil jeg se præcis, hvad ProductSync vil oprette, ændre, ignorere eller springe over, så jeg kan godkende synkroniseringen på et oplyst grundlag.**

- **Prioritet:** Must
- **Relaterede krav:** BR-006
- **Acceptkriterier:**
  - Planen viser berørte produkter, varianter og felter.
  - Oversigten viser antal nye og opdaterede produkter, berørte varianter, feltændringer, bevarede værdier, ignorerede poster og uafklarede konflikter.
  - Brugeren kan filtrere og åbne de enkelte planlagte handlinger.
  - Beskyttede, afviste og uafklarede ændringer fremgår tydeligt.
  - Nye produkter er tydeligt markeret som inaktive ved oprettelse.
  - Blokerende konflikter kan ikke sendes videre uden den krævede beslutning.
  - PrestaShop ændres først efter en eksplicit og entydigt navngivet godkendelse.
  - Den godkendte plan gemmes med bruger og tidspunkt.

### US-10 — Gennemfør synkronisering med delvise fejl

**Som medarbejder vil jeg have, at uafhængige produkter fortsætter, selv om enkelte produkter fejler, så én lokal fejl ikke ødelægger hele kørslen.**

- **Prioritet:** Must
- **Relaterede krav:** NFR-001, FR-011
- **Acceptkriterier:**
  - Produktspecifikke fejl isoleres, og øvrige uafhængige elementer fortsætter.
  - Den aktuelle PrestaShop-værdi kontrolleres igen umiddelbart før opdatering.
  - Hvis værdien er ændret siden planen blev lavet, springes ændringen over og rapporteres som en ny konflikt.
  - En fatal fejl stopper eller pauser de dele, der ikke kan gennemføres sikkert.
  - Allerede gennemførte ændringer markeres som gennemførte og udføres ikke ukontrolleret igen.
  - Under kørslen vises antal behandlede, gennemførte, fejlede og resterende elementer.

### US-11 — Se resultat og genforsøg fejl

**Som medarbejder vil jeg se præcist, hvad der lykkedes og fejlede, så jeg kan rette problemet og genforsøge de relevante elementer.**

- **Prioritet:** Must
- **Relaterede krav:** FR-009, FR-011
- **Acceptkriterier:**
  - Resultatet viser gennemførte, fejlede, ignorerede og ikke-udførte elementer.
  - Den samlede kørsel vises som gennemført, delvist gennemført eller fejlet.
  - Brugeren kan filtrere efter gennemført, sprunget over, ny konflikt og fejl.
  - Fejl indeholder nok information til, at brugeren kan handle på dem.
  - Brugeren kan genforsøge fejlede eller ikke-udførte elementer uden at gentage gennemførte ændringer.
  - Genforsøget oprettes som en ny kørsel med en synlig relation til den oprindelige kørsel.
  - Resultatet gemmes i synkroniseringshistorikken.

**Should-udvidelse:** Kørselsresultatet kan hentes som CSV.

### US-12 — Undersøg en tidligere kørsel

**Som administrator eller medarbejder vil jeg kunne åbne en tidligere kørsel, så jeg kan se beslutninger, ændringer, fejl og ansvarlig bruger.**

- **Prioritet:** Must
- **Relaterede krav:** FR-008, FR-009
- **Acceptkriterier:**
  - Historikken viser tidspunkt, bruger, kilde, status og samlet resultat.
  - Det er muligt at se berørte produkter, varianter og felter samt relevante gamle og nye værdier.
  - Tidligere logposter bevarer brugeridentiteten, selv hvis kontoen senere deaktiveres.

## Administrationshistorier

### US-13 — Administrer brugere

**Som administrator vil jeg kunne oprette og deaktivere personlige konti og tildele en rolle, så kun godkendte personer har adgang.**

- **Prioritet:** Must
- **Relaterede krav:** FR-007

### US-14 — Administrer forbindelser

**Som administrator vil jeg konfigurere PrestaShop-forbindelsen og andre følsomme indstillinger, så medarbejdere kan bruge integrationen uden adgang til credentials.**

- **Prioritet:** Must
- **Relaterede krav:** FR-007

## Senere muligheder

### US-15 — Se en rollback-plan

**Som administrator vil jeg kunne se en kontrolleret plan for at genskabe tidligere værdier, så konsekvenserne af en fejl kan begrænses.**

- **Prioritet:** Should
- **Relaterede krav:** FR-010
- **Bemærkning:** Automatisk rollback er ikke en del af MVP'en.

## Valideringsstatus

- Det overordnede forløb fra kildevalg til synkroniseringsresultat blev godkendt på low-fidelity-niveau 2026-10-30.
- Historierne er gennemgået enkeltvis 2026-11-19 mod den implementerede prototype, automatiserede tests, PrestaShop-kontroller og den afsluttende kvalitative brugertest.
- **Opfyldt** betyder dokumenteret inden for MVP-afgrænsningen, ikke produktionsmodent eller dækket af mange brugere.
- **Delvist opfyldt** betyder, at kernen er demonstreret, men at et eller flere acceptkriterier eller en bredere UI-dækning mangler.
- **Afgrænset** betyder, at historien eller en navngiven del bevidst ligger uden for MVP'en.

| Historie | Status | Valideringsgrundlag og rester |
|---|---|---|
| US-01 | Opfyldt | Personligt login, session, rollebeskyttelse og serverfastsat brugeridentitet er dækket af HTTP-, repository- og browsertests. |
| US-02 | Delvist opfyldt | Manuel CSV/XML-upload og filkontrol findes. HTTPS-URL er en ikke-implementeret Should-funktion, og XML-scenariets samlede fixture-dækning er fortsat begrænset. |
| US-03 | Opfyldt i MVP'en | Profil, forbindelser, transformationer, preview, versionskontrol og audit er implementeret. Brugertesten viste først problemer, men det forenklede faseforløb blev senere gennemført uden hjælp. |
| US-04 | Delvist opfyldt | Fil- og postfejl, isolering og skrivefri preview er dokumenteret. Den fulde filtrerbare datakvalitetsvisning og CSV-fejlrapport er ikke komplet implementeret. |
| US-05 | Opfyldt i MVP'en | EAN-/SKU-prioritet, tvetydighed, selvstændig variantstatus og filtre er dækket af domænetests og den kvalitative brugertest. |
| US-06 | Opfyldt i det testede flow | Manuelle matchvalg, ny/ignorer, personlig audit og aktuelle kandidater er implementeret. Testpersonen gennemførte efter UI-iteration uden hjælp; manuel hovedreference ved manglende gruppering er ikke særskilt demonstreret. |
| US-07 | Delvist opfyldt | Sikker standard, feltpolitik, aktuelle værdier og konfliktvalg er implementeret. Brugertesten dækkede EAN, indkøbspris, vægt og informativ lagerstatus, men ikke hele felt- og massehandlingsbredden. |
| US-08 | Opfyldt i testmiljøet | Restriktiv produktoprettelse med unik reference og varianter er dækket af tests og en live-kontrol mod PrestaShop 9.2.1. Aktivering sker fortsat uden for ProductSync. |
| US-09 | Opfyldt i MVP'en | Autoritativ plan, blokeringer, eksplicit godkendelse, bruger og tidspunkt er implementeret. Testpersonen gennemgik planen uden hjælp; feltændringer og produktoprettelser udføres som separate kørsler. |
| US-10 | Delvist opfyldt | Fejlisolering, friskhedskontrol og bevarede resultater er dokumenteret. En løbende statusvisning med alle behandlede, resterende og fejlede elementer er ikke særskilt demonstreret. |
| US-11 | Opfyldt i MVP'en | Resultat, delvis fejl, historik og selektivt sammenkædet genforsøg er implementeret og testet. CSV-eksport er en ikke-implementeret Should-funktion. |
| US-12 | Delvist opfyldt | Personlig kørselsoversigt, status, resultat og relation til genforsøg findes, og auditkæden er verificeret. En fuld detaljevisning af alle historiske før-/efter-værdier er ikke dokumenteret som komplet UI. |
| US-13 | Opfyldt | Administratoren kan oprette og deaktivere personlige konti og tildele roller; backendens rollegrænser er testet. |
| US-14 | Delvist opfyldt | Credentials holdes på serversiden og valideres som miljøkonfiguration. En egentlig administratorgrænseflade til forbindelser og følsom konfiguration er ikke implementeret. |
| US-15 | Afgrænset | Rollback-plan og automatisk rollback er Should og ligger uden for MVP'en. Auditspor og gemte førværdier er ikke i sig selv en implementeret rollback-funktion. |

Den samlede status stemmer med `docs/testing/mvp-evaluation.md`: kerneflowet er dokumenteret inden for MVP'en, mens enkelte brede acceptkriterier, Should-funktioner og produktionsmodenhed ikke må fremstilles som leveret. Ordvalg og navigation er kun kvalitativt valideret med én deltager og kan derfor ikke generaliseres.
