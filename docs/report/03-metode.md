# Kapitel 3 — Metode

## 3.1 Metodisk tilgang

Projektet er gennemført som en iterativ udviklings- og evalueringsproces, hvor en fungerende prototype både er resultat og undersøgelsesredskab. Formålet har ikke alene været at implementere et importflow, men at undersøge, hvordan en synkronisering kan gøres pålidelig, hvordan eksisterende produktdata kan beskyttes, og hvordan brugeren kan støttes i at håndtere tvetydige match og feltkonflikter. De tre dele af problemformuleringen er derfor løbende blevet omsat til designvalg, risici og kontrollerbare succeskriterier.

Arbejdet har vekslet mellem problemanalyse, små tekniske forsøg, implementering, automatiseret test og brugerevaluering. Et fund i én aktivitet kunne dermed ændre den næste iteration. Eksempelvis førte tekniske forsøg mod PrestaShop til skarpere adaptergrænser, mens brugertesten førte til ændringer i informationsrækkefølge og begreber. Tilgangen kan beskrives som en design- og evalueringscyklus: en antagelse konkretiseres i et design, designet implementeres i begrænset form, og resultatet vurderes gennem test eller observation, før næste version fastlægges. Denne sammenhæng mellem problemidentifikation, design, demonstration og evaluering ligger i forlængelse af design science-metoden hos Peffers et al. (2007), uden at projektet dermed hævder at have fulgt metoden som en mekanisk faseplan.

Metoden kombinerer teknisk og kvalitativ evidens. Automatiserede tests undersøger, om definerede regler og fejlforløb opfører sig reproducerbart. Den opgavebaserede brugertest undersøger derimod, om en person kan forstå og anvende flowet. Ingen af delene kan alene besvare hele problemformuleringen. En korrekt serverregel viser ikke nødvendigvis, at brugerfladen er forståelig, og en vellykket brugeropgave viser ikke i sig selv, at data beskyttes ved samtidige ændringer eller tekniske fejl.

## 3.2 Iterativ og risikobaseret udvikling

Prioriteringen tog udgangspunkt i konsekvensen af fejl. P0-risici omfattede blandt andet, at ikke-godkendte handlinger kunne udføres, at beskyttede felter kunne overskrives, at en bruger kunne starte en andens plan, at destinationen kunne ændre sig mellem godkendelse og skrivning, eller at et genforsøg kunne gentage allerede gennemførte handlinger. Disse forhold blev behandlet før bredere funktionalitet og visuel forfinelse. P1 omfattede det sammenhængende MVP-flow fra CSV/XML og normalisering til match, konflikter, godkendelse, kørsel og historik. P2 omfattede ønskelige funktioner som eksport og rollback, der ikke var nødvendige for at undersøge kerneproblemet.

Den risikobaserede rækkefølge har haft to konsekvenser. For det første er sikkerhed ikke placeret i ét godkendelsestrin, men fordelt på flere mekanismer: identitet og ejerskab, feltpolitik, snapshots, fingeraftryk, friskhedskontrol før skrivning, restriktive standarder for nye produkter og et auditspor. For det andet er ikke alle planlagte funktioner implementeret. HTTPS-import, eksport og egentlig rollback er bevaret som åbne eller fremtidige muligheder frem for at blive medtaget uden tilstrækkelig test og begrundelse.

Udviklingen blev opdelt i små vertikale forløb. En funktion blev så vidt muligt ført fra domæneregel over database og API til brugerflade og test, før næste risikoområde blev udvidet. Denne arbejdsform gjorde det muligt tidligt at afprøve kritiske antagelser og begrænsede mængden af kode, der skulle ændres, når en antagelse viste sig forkert.

## 3.3 Tekniske forsøg og integrationsmiljø

PrestaShop-integrationen blev indledt med afgrænsede tekniske forsøg, før det fulde synkroniseringsflow blev bygget. Forsøgene undersøgte blandt andet autentifikation, version, produkt- og kombinationsformater, katalogkontekst, standardskemaer og fejlklassifikation. Senere blev en produktoprettelse afprøvet med eksplicit bekræftelse og efterfølgende skrivefri diagnose. Dette afdækkede blandt andet, at PrestaShop 9.2.1 returnerede kombinations- og lagerdata i et format, som den første fortolkning ikke håndterede. Fejlen blev rettet og verificeret, før forløbet blev genoptaget.

Udviklingsmiljøet anvender en lokal PrestaShop 9.2.1 i containere med en separat database til ProductSync. Adskillelsen reducerer risikoen for at blande applikationens auditdata med målplatformens katalogdata. Live-skrivning har været begrænset til identificerede testprodukter, eksplicitte kommandoflag og efterkontrol. Almindelige automatiserede tests udfører ikke live-skrivning.

De tekniske forsøg tjener som feasibility-evidens for den konkrete lokale version, men de beviser ikke kompatibilitet med alle PrestaShop-versioner eller en produktionsinstallation. Især den oprindeligt nævnte PrestaShop 1.7-kontekst er ikke afprøvet gennem samme miljø og må derfor behandles som et overførbarhedsspørgsmål.

## 3.4 Teststrategi og teknisk evidens

Teststrategien er lagdelt, så forskellige fejltyper undersøges på det niveau, hvor de kan konstateres mest præcist. Enheds- og domænetests dækker blandt andet parserregler, normalisering, match, konfliktbeslutninger, ændringsplaner og kørselstilstande. API- og komponenttests kontrollerer adgang, validering og svar uden at være afhængige af browseren. Databasetests og særskilte databasekontroller genlæser gemte dokumenter og undersøger sammenhængen mellem bruger, beslutning, plan, handling og resultat.

Integrationstests fører repræsentative CSV- og XML-fixtures gennem flere led og kontrollerer både det normaliserede resultat og proveniens. Simulerede ende-til-ende-forløb undersøger godkendte flerhandlingsplaner, delvise fejl, ændret destination, feltbeskyttelse og selektivt genforsøg uden at skrive til PrestaShop. Browsertests kontrollerer de vigtigste brugerforløb fra login til importforhåndsvisning og synkronisering. Afgrænsede live-kontroller bruges kun, når adapterens reelle kontrakt ikke kan sandsynliggøres tilstrækkeligt med simulation.

Som kvalitetsport køres typekontrol, lint, relevante Vitest-suiter og, når brugerflowet berøres, browsertests. Den samlede regression og den eksterne CI-kørsel anvendes som afsluttende kontrol. Testantal betragtes ikke i sig selv som et kvalitetsmål; hver central test forbindes i testmatrixen med en risiko eller forretningsregel. Kapacitetstesten anvender en deterministisk generator og kontrollerer 7.500 repræsentative poster samt datatab, køretid og hukommelsesforbrug. Den er en reproducerbar måling i udviklingsmiljøet, ikke en garanti for produktionsydelse.

## 3.5 Testdata og reproducerbarhed

Testfixtures er små, anonymiserede og versionsstyrede. De indeholder ikke kundedata eller adgangsoplysninger. Fixtures repræsenterer blandt andet alternative skilletegn, citeret tekst, gentagne XML-elementer, manglende identifikatorer, nulværdier, varianter og feltkonflikter. Større kapacitetsdata genereres deterministisk, så repositoryet ikke behøver at indeholde en stor eller følsom leverandørfil.

Reproducerbarheden understøttes af et kørselsindeks med kommando, fixture, forventet resultat og nødvendige forudsætninger for hvert testområde. Installations- og demovejledningen angiver versioner, lokale tjenester, migrationer og rækkefølgen for opstart. Kode, dokumentation og testresultater knyttes til versionshistorikken, mens database- og live-kontroller er adskilt fra den almindelige regression. Det gør det muligt at gentage hovedresultaterne, men resultatet er fortsat afhængigt af den angivne softwareversion og det lokale miljø.

## 3.6 Opgavebaseret brugertest

Brugerfladen blev evalueret kvalitativt med én deltager, som havde erfaring med almindelig produktoprettelse, men ikke behøvede kendskab til ProductSync eller integrationens tekniske model. Deltageren fik at vide, at det var systemet og ikke personen, der blev testet. Moderatoren anvendte neutrale spørgsmål og registrerede hjælp på en skala fra 0 til 3, hvor 0 betød, at opgaven blev gennemført uden hjælp.

Testen bestod af tre realistiske opgaver: håndtering af et tvetydigt og et ikke-matchet produkt, gennemgang af feltkonflikter og ændringsplan samt forståelse af en delvist gennemført kørsel og et sikkert genforsøg. Concurrent think-aloud blev brugt til at indsamle deltagerens umiddelbare fortolkning af begreber og valg. Metoden kan synliggøre forståelsesproblemer under opgaven, men selve verbaliseringen kan også påvirke opgavens forløb og tidsforbrug (Fan et al., 2019; Hertzum, 2024). Tidsmålingerne behandles derfor kun som beskrivende observationer. Der blev ikke udført en live-synkronisering under testen.

Den første gennemgang afdækkede både forståelsesproblemer og reelle systemfejl. Deltageren havde blandt andet svært ved at forstå betegnelsen »tvetydigt testprodukt« og formålet med de tidlige rullemenuer. Et realistisk gentaget forløb afdækkede desuden ugyldige gemte beslutninger og planer. Efter iteration blev informationsrækkefølgen tydeligere, fejlgrænserne blev gjort mere robuste, og genforsøgets indhold blev forklaret mere direkte. I den afsluttende gennemgang blev planopgaven løst uden hjælp på cirka ét minut, mens genforsøgsopgaven tog cirka tre minutter uden hjælp. Deltageren kunne efterfølgende forklare sine valg.

Observationerne bruges som formative fund: de viser konkrete problemer og dokumenterer, hvordan løsningen blev forbedret. Én deltager giver ikke statistisk generaliserbare resultater, og målingerne kan ikke bruges som et generelt estimat for effektivitet. En bredere evaluering med flere roller og erfaringsniveauer ville være nødvendig for at vurdere, om resultaterne holder på tværs af virksomheder.

## 3.7 AI som udviklings- og dokumentationsstøtte

Generativ AI er anvendt som sparringspartner til blandt andet løsningsforslag, kodeudkast, testidéer, fejlsøgning og dokumentationsudkast. Den væsentlige anvendelse er registreret i projektets AI-log. Loggen supplerer, men erstatter ikke, versionshistorik, kilder eller testresultater.

AI-output er behandlet som forslag, der skulle vurderes i den konkrete kodebase. Brugeren har truffet de faglige valg, kørt kontrollerne, vurderet resultaterne og foretaget commits. Det endelige ansvar for kravfortolkning, kode, empiri og rapporttekst ligger derfor hos projektets forfatter. Uddannelsens gældende regler for deklaration og kildebrug har forrang for projektets interne logningspraksis.

## 3.8 Etik, sikkerhed og begrænsninger

Projektet behandler ikke egentlige kunde- eller produktionsdata. Testdata er anonymiserede, adgangsoplysninger holdes uden for dokumentation og repository, og skærmbilleder eller logs må ikke bruges som evidens, hvis de afslører nøgler. Den lokale PrestaShop-installation og den separate ProductSync-database begrænser konsekvensen af fejl. Live-kontroller kræver eksplicit bekræftelse, anvender restriktive produktstandarder og efterfølges af genlæsning.

Metodens vigtigste begrænsning er evidensens bredde. Den tekniske evaluering er omfattende for de beskrevne MVP-scenarier, men kan ikke bevise fravær af fejl. Live-integrationen er kun undersøgt i et lokalt PrestaShop 9.2.1-miljø, og flere eksterne forhold er endnu ikke afklaret, herunder leverandørprisens valuta-, moms- og rabatgrundlag samt den organisatoriske referencearbejdsgang. Disse forhold er derfor ikke gjort til skjulte antagelser i implementeringen.

Brugerevalueringen bygger på én deltager og er primært egnet til at finde konkrete forståelsesproblemer. Endelig kan projektets iterative karakter medføre, at udviklerens kendskab til løsningen påvirker fortolkningen af testresultater. Dette er søgt reduceret gennem eksplicitte beståelseskriterier, automatiserede kontroller, versionsstyrede fixtures, neutral moderation og tydelig adskillelse mellem observerede resultater og efterfølgende fortolkning.

Metoden giver således stærkest evidens for, at den konkrete MVP kan håndtere de definerede risici og opgaver i det dokumenterede miljø. Den giver ikke grundlag for at kalde løsningen produktionsmoden eller universelt anvendelig, men skaber et reproducerbart og kritisk vurderet grundlag for at besvare problemformuleringen.
