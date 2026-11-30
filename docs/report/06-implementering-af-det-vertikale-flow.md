# Kapitel 6 — Implementering af det vertikale flow

## 6.1 Fra brugeropgave til sammenhængende forløb

Implementeringen er organiseret som et vertikalt flow fra den valgte leverandørfil til et registreret synkroniseringsresultat. Brugerfladen opdeler importen i fire faser: filkontrol, dataforståelse, sammenligning med PrestaShop og skrivefri ændringsplan. Godkendte planer flyttes derefter til den separate side **Synkroniseringer**, hvor forberedelse, start, resultat og eventuelt genforsøg håndteres.

Opdelingen afspejler systemets tilstande og ikke kun en visuel trinindikator. I de første faser læses og fortolkes data. Senere gemmes personlige beslutninger og en plan, men PrestaShop ændres stadig ikke. Først en særskilt start af en forberedt kørsel kan udføre en ekstern skrivning. Brugeren får dermed flere tydelige kontrolpunkter, mens API'et kan håndhæve forskellige regler ved hver grænse.

Kapitlet gennemgår de vigtigste forbindelser mellem brugerflade, API, domænelogik, database og PrestaShop-adapter. Formålet er ikke at beskrive alle kildefiler, men at vise hvordan arkitekturens sikkerhedsregler realiseres i ét anvendeligt forløb.

Som vist i figur 6.1 bliver rå felter ikke direkte til skrivekommandoer; de passerer validering, normalisering, match, feltpolitik og to personlige beslutningslag, før en plan kan godkendes.

*[Indsæt figur 6.1 her: Data- og beslutningsflow fra rå leverandørfil til indholdsbundet, godkendt ændringsplan. De grønne trin er skrivefri i forhold til PrestaShop. Kilde: Egen tilvirkning.]*

## 6.2 Fase 1: valg og kontrol af fil

Brugeren starter med aktivt at vælge en lokal CSV- eller XML-fil. Klienten sender filens indhold og de nødvendige formatindstillinger til importforhåndsvisningen. CSV kræver et eksplicit valg mellem komma og semikolon. XML kræver en sti til det gentagne postelement, eksempelvis `data.product`. Fortolkningen er dermed synlig og reproducerbar frem for baseret på skjult automatisk gæt.

De formatspecifikke parsere producerer samme interne `ParsedSourceDocument`. Dokumentet indeholder filformat, visningsnavn, opdagede felter og rå poster med placering. En CSV-post bevarer rækkenummer, mens en XML-post bevarer elementsti og forekomstnummer. Værdierne er fortsat tekst eller manglende værdi; parseren forsøger ikke at fortolke EAN, pris, lager eller enhed.

Denne grænse gør parserfejl konkrete. Dublerede CSV-kolonner, uens antal felter eller en XML-struktur uden den valgte poststi afvises, før data kan få forretningsmæssig betydning. Mere kompleks XML som `DOCTYPE`, mixed content, gentagne underfelter eller dybere vilkårlig struktur ligger uden for MVP'en. Afgrænsningen reducerer kompleksitet og gør det muligt at forklare præcist, hvilke filer prototypen understøtter.

Brugerfladen viser filens poster og opdagede felter som en forhåndsvisning. Handlingen er skrivefri: der gemmes ingen produktdata, og PrestaShop kontaktes ikke med en skriveoperation. Brugeren kan derfor opdage et forkert format eller en forkert XML-sti uden konsekvens for webshoppen.

## 6.3 Fase 2: forståelse og mapping af data

I anden fase forbindes leverandørens felter med ProductSyncs neutrale produktfelter. En feltforbindelse kan eksempelvis mappe `model` til variant-SKU eller `dimensions.weight` til vægt. Brugeren ser både kildefelt, eksempelværdi, målfelt og de valgte transformationer. Denne visning er vigtig, fordi det samme kolonnenavn kan have forskellig betydning hos forskellige leverandører.

Transformationerne udføres i en bestemt rækkefølge og omfatter kun afgrænsede operationer som trimning, tom tekst til manglende værdi, decimalfortolkning og kendte enhedskonverteringer. Hvert trin bevarer input og output i et transformationsspor. Hvis en værdi ikke kan fortolkes, viser resultatet kildepost, rå værdi og det trin, der fejlede, mens uafhængige poster fortsat kan forhåndsvises.

En konfiguration kan gemmes som en versioneret leverandørprofil. Profilens brugeridentitet kommer fra sessionen, og opdateringer anvender forventet version. Hvis en anden bruger har gemt en nyere version, afvises den gamle opdatering, så nyere konfiguration ikke overskrives lydløst. Hver profilændring bevares desuden i et append-only auditspor.

Ved genbrug valideres profilen mod den aktuelle fil. Hvis et tidligere kildefelt mangler, vises strukturændringen med feltnavn og antal, og detaljekontrollen åbnes. De forbindelser, der stadig passer, kan genbruges, men systemet lader ikke en tidligere godkendt profil skjule, at leverandørens format har ændret sig.

Mappingforhåndsvisningen fødes derefter til kandidatbyggeren. Poster med samme transformerede gruppereference samles som varianter under ét produkt. Hvis en gruppereference mangler eller fejler, opfinder ProductSync ikke en hovedreference, men holder posten særskilt og markerer problemet. Resultatet er normaliserede, eventuelt ufuldstændige kandidater med proveniens tilbage til hvert kildefelt.

## 6.4 Fase 3: sammenligning og produktmatch

Når leverandørdata er forstået, indlæser API'et et skrivefrit indeks over de relevante PrestaShop-produkter og kombinationer. Hver leverandørvariant klassificeres som sikkert matchet via EAN, sikkert matchet via SKU, tvetydig eller uden match. Brugerfladen viser status, identifikatorer, kandidater og den destination, som et automatisk sikkert match peger på.

Tvetydige og ikke-matchede varianter kræver et aktivt valg. Brugeren kan vælge en eksisterende destination, markere varianten til oprettelse som ny eller ignorere den i denne import. Teksterne forklarer konsekvensen af valget frem for kun at vise tekniske statuskoder. Dette blev især vigtigt efter brugertesten, hvor betegnelsen »tvetydigt produkt« og de tidlige rullemenuer ikke i sig selv forklarede, hvorfor to identifikatorer kunne pege på forskellige produkter.

Valgene findes først lokalt i visningen. Handlingen **Gem matchvalg** sender hvert valg til et sessionsbeskyttet endpoint. Serveren tilføjer bruger og tidspunkt og gemmer beslutningen append-only sammen med det automatiske matchøjebliksbillede. Et stabilt beslutnings-id gør et identisk genforsøg idempotent, mens samme id med andet indhold afvises.

Først når alle aktuelle matchvalg er gemt, kan brugeren vælge **Vis datakonflikter**. API'et parser og normaliserer filen igen, henter kun den aktuelle brugers seneste valg og genlæser de valgte destinationer fra PrestaShop. Browseren kan derfor ikke levere egne normaliserede produkter eller påstå en bestemt aktuel destinationsværdi.

Konfliktvisningen viser PrestaShop-værdi, leverandørværdi, vurdering og medarbejderens tilladte valg pr. felt. **Behold eksisterende** er standard. **Brug leverandørværdi** vises kun, når serverens feltpolitik tillader det. Leverandørlager er eksempelvis informativt, mens beskyttede felter ikke kan åbnes gennem klienten.

Når brugeren gemmer konfliktvalg, genberegner serveren sammenligningen fra det autoritative grundlag. Kun en handling, der fortsat er tilladt for den aktuelle sammenligning, gemmes. Både valgte leverandørværdier og bevidst bevarede eksisterende værdier registreres med snapshot, bruger og servertidspunkt. Gemningen opretter endnu ingen plan og skriver ikke til PrestaShop.

## 6.5 Fase 4: skrivefri ændringsplan og godkendelse

Handlingen **Vis ændringsplan** starter endnu en servergenopbygning. API'et anvender den aktuelle fil, mapping, de seneste matchvalg, friske destinationsdata og de seneste konfliktbeslutninger. Planbyggeren kontrollerer, at beslutningernes snapshots fortsat svarer til de aktuelle sammenligninger, og at der ikke findes manglende, dublerede eller forældreløse valg.

Planen viser konkrete feltændringer med førværdi, foreslået værdi og destination. Den viser også værdier, der bevares, beskyttede forhold, ignorerede varianter og nye produkter, som skal behandles i et særskilt oprettelsesflow. Hvis grundlaget ikke længere passer, vises blokeringer, og godkendelseshandlingen er utilgængelig.

Brugeren skal markere, at planen er gennemgået, før den kan godkendes. Ved godkendelsen genopbygger serveren planen igen og sammenligner et fingeraftryk af det forretningsmæssige indhold med previewets grundlag. Er indholdet uændret, gemmes plan og godkendelse transaktionelt med serverens bruger og tidspunkt. Er data eller valg ændret, returneres konflikt, og brugeren skal kontrollere en ny plan.

Godkendelsen gør planen klar til en senere kørsel, men starter intet. Brugerfladen gentager dette eksplicit, fordi »godkend« ellers let kan forstås som »udfør«. Denne adskillelse blev også anvendt i brugertesten, hvor deltageren skulle kunne forklare forskellen mellem plan, godkendelse og faktisk synkronisering.

## 6.6 Synkronisering: forberedelse og eksplicit start

Siden **Synkroniseringer** henter den aktive brugers godkendte planer. En plan med understøttede handlinger kan forberedes som kørsel. Først viser brugerfladen en bekræftelse på, at handlingen kun opretter den persistente kørsel. API'et kontrollerer ejerskab og planfingeraftryk og danner handlingerne deterministisk. Et stabilt request-id betyder, at gentagelse efter et mistet svar ikke skaber en dublet.

Den forberedte kørsel har endnu ikke kontaktet PrestaShop med en skriveoperation. Brugeren får derefter en særskilt handling til at starte synkroniseringen. Den anden bekræftelse forklarer, at de godkendte ændringer nu kan blive udført. Serveren udleder igen brugeren fra sessionen og kontrollerer, at vedkommende ejer kørslen.

Orkestratoren indlæser plan, godkendelse og handlinger fra databasen og vælger executor ud fra den gemte handlingstype. For en beskrivelsesopdatering genlæses den aktuelle PrestaShop-værdi umiddelbart før skrivning. Hvis den ikke længere svarer til planens forventede førværdi, blokeres handlingen. Hvis den er frisk, sendes en minimal opdatering, hvorefter målværdien genlæses og verificeres.

Hver handling afsluttes som gennemført, blokeret eller fejlet med en stabil fejlkode. Den samlede kørselsstatus beregnes ud fra alle handlinger og bliver gennemført, delvist gennemført eller fejlet. Produktfejl kan dermed isoleres uden at skjule, hvilke andre handlinger allerede lykkedes.

## 6.7 Resultat, historik og sikkert genforsøg

Brugerfladen viser resultatet som handlingstal og forståelig status frem for kun en teknisk HTTP-fejl. Den personlige historik indeholder planreference, tidspunkter, status, relation til eventuelt tidligere forsøg og serverberegnede resultatantal. Endpointet returnerer kun kørsler for sessionens bruger.

En delvist gennemført eller fejlet kørsel kan tilbyde **Forbered sikkert genforsøg**. Første trin opretter en ny, sammenkædet kørsel med kun tidligere blokerede eller fejlede handlinger. Allerede registrerede succeser medtages ikke. Brugerfladen viser antallet og forklarer, at intet er startet endnu. Selve genforsøget kræver derefter den samme særskilte startbekræftelse som andre kørsler.

Ved genoptagelse kontrollerer executoren den eksterne tilstand. Hvis den godkendte målværdi allerede findes i PrestaShop efter et tidligere afbrud, kan handlingen registreres som succes uden en ny skrivning. Hvis tilstanden er modstridende eller uklar, blokeres handlingen frem for at antage, at en gentagelse er sikker.

Figur 6.2 tydeliggør, at godkendelse, forberedelse og start er separate overgange, og at et genforsøg oprettes som en ny kørsel uden allerede registrerede succeser.

*[Indsæt figur 6.2 her: Forenklet livscyklus for godkendt plan, synkroniseringskørsel og selektivt genforsøg. Kilde: Egen tilvirkning.]*

## 6.8 Restriktiv oprettelse af nye produkter

Nye produkter behandles i en særskilt kørselstype. Planhandlingen indeholder det produkt- og variantsnapshot, som blev godkendt, så den oprindelige fil ikke behøver genindlæses under udførelse. Før skrivning kontrolleres version, standardkonfiguration og alle nødvendige eksisterende egenskabsværdier i PrestaShop. Den officielle Webservice-vejledning viser produktoprettelse som et forløb gennem platformens ressourceskemaer og relaterede ressourcer frem for som en vilkårlig databaseindsættelse (PrestaShop Project n.d.a).

Executoren opretter ét inaktivt, skjult og ikke-bestilbart produkt uden synlig pris. Produktet genlæses, før varianterne oprettes og verificeres enkeltvis. Stabile produkt- og variantreferencer bruges ved genoptagelse: et allerede korrekt objekt genbruges, mens samme reference med andet indhold blokerer forløbet. ProductSync opretter ikke automatisk egenskaber, kategorier eller en salgspris.

Produktoprettelse er deaktiveret som standard i konfigurationen. Den særskilte kørselstype og det eksplicitte feature-flag afspejler, at oprettelse har andre forudsætninger og risici end en almindelig feltopdatering.

## 6.9 Delkonklusion

Det vertikale flow realiserer arkitekturen som en række synlige og servervaliderede overgange. Filkontrol adskilles fra fortolkning, match adskilles fra feltvalg, feltvalg adskilles fra plan, og godkendelse adskilles fra udførelse. Ved hver grænse genopbygges eller genlæses det grundlag, som handlingen afhænger af.

Denne opdeling giver flere trin end en direkte importknap, men hvert trin har en entydig betydning. Brugeren kan se, om en handling blot læser, gemmer dokumentation, godkender eller faktisk skriver. Samtidig kan systemet afvise forældede og manipulerede data uden at miste auditsporet. Implementeringen understøtter dermed en kontrolleret brugerrejse, hvor pålidelighed og databeskyttelse er indbygget i flowets tilstande frem for overladt til brugerens forsigtighed alene.

## Kildegrundlag for kapitlet

Flowets kontrakter, tilstande og sikkerhedsgrænser dokumenteres i Bilag B, mens installation og reproducerbar demonstration findes i Bilag F. Udvalgte skærmbilleder og få centrale kodeuddrag kan anvendes som illustration; repositoryets afleveringscommit eller release-tag er den fulde kodeevidens.
