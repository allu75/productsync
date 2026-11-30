# Kapitel 6 — Implementering af det vertikale flow

## 6.1 Et sammenhængende forløb

Implementeringen fører en leverandørfil til et registreret resultat. Importen har fire faser: filkontrol, dataforståelse, sammenligning og skrivefri ændringsplan. Godkendte planer håndteres derefter på **Synkroniseringer**, hvor kørsel forberedes, startes og eventuelt genforsøges.

Opdelingen svarer til systemets tilstande. Først læses og fortolkes data; derefter gemmes valg og plan uden skrivning. Kun en særskilt start af en forberedt kørsel kan ændre PrestaShop.

Figur 6.1 viser, at rå felter passerer validering, normalisering, match, feltpolitik og personlige valg, før en plan kan godkendes.

*[Indsæt figur 6.1 her: Data- og beslutningsflow fra rå leverandørfil til indholdsbundet, godkendt ændringsplan. De grønne trin er skrivefri i forhold til PrestaShop. Kilde: Egen tilvirkning.]*

## 6.2 Fase 1 og 2: fil og dataforståelse

Brugeren vælger en lokal CSV- eller XML-fil. CSV kræver separatorvalg, mens XML kræver sti til det gentagne postelement. Parserne producerer samme `ParsedSourceDocument` med format, felter og rå poster med række eller elementsti. De fortolker endnu ikke EAN, pris eller lager. Dublerede CSV-kolonner, uens feltantal eller manglende XML-poststi afvises tidligt. Mere kompleks XML ligger uden for MVP'en.

I fase 2 forbindes kildefelter med neutrale produktfelter. Visningen viser kildefelt, eksempelværdi, målfelt og transformation. Afgrænsede transformationer udføres i rækkefølge og bevarer input og output i et spor. Fejl viser post, rå værdi og fejlet trin, mens uafhængige poster fortsat kan forhåndsvises.

Konfigurationen kan gemmes som en versioneret leverandørprofil. Sessionen fastlægger brugeren, og forventet version beskytter mod overskrivning af nyere konfiguration. Ved genbrug kontrolleres profilen mod filens aktuelle struktur. Kandidatbyggeren samler poster med samme transformerede gruppereference; manglende eller ugyldige referencer markeres i stedet for at blive opfundet. Resultatet er normaliserede kandidater med proveniens.

## 6.3 Fase 3: match og konflikter

API'et indlæser et skrivefrit indeks over PrestaShop-produkter og kombinationer. Hver variant klassificeres som sikkert EAN-match, sikkert SKU-match, tvetydig eller uden match. Ved tvetydighed eller manglende match vælger brugeren destination, oprettelse som ny eller ignorering. Konsekvenstekster blev forbedret efter brugertesten, hvor »tvetydigt produkt« og de første rullemenuer ikke forklarede identifikatorkonflikten tilstrækkeligt.

**Gem matchvalg** sender valgene til et sessionsbeskyttet endpoint. Serveren gemmer dem append-only med bruger, tidspunkt og automatisk matchøjebliksbillede. Stabilt beslutnings-id gør identisk gentagelse idempotent, mens andet indhold med samme id afvises.

Før konfliktvisningen parser og normaliserer API'et filen igen, henter brugerens seneste valg og genlæser destinationerne. Klienten kan derfor ikke indsende egne kandidater eller destinationsværdier. Visningen sammenholder PrestaShop og leverandør pr. felt. **Behold eksisterende** er standard, og **Brug leverandørværdi** vises kun, når feltpolitikken tillader det. Lager er eksempelvis informativt, mens beskyttede felter ikke kan åbnes gennem klienten.

Ved lagring genberegner serveren sammenligningen. Kun fortsat gyldige handlinger gemmes med snapshot og servertid. Dette dokumenterer et valg, men opretter ingen plan og skriver ikke til PrestaShop.

## 6.4 Fase 4: plan og godkendelse

**Vis ændringsplan** genopbygger grundlaget fra fil, mapping, seneste matchvalg, friske destinationsdata og konfliktbeslutninger. Planbyggeren kræver, at snapshots svarer til aktuelle sammenligninger, og afviser manglende, dublerede eller forældreløse valg.

Previewet viser førværdi, foreslået værdi og destination samt bevarede, beskyttede og ignorerede forhold. Nye produkter vises som særskilt oprettelse. Blokeringer deaktiverer godkendelse.

Brugeren bekræfter gennemgang. Serveren genopbygger planen og sammenligner dens indholdsfingeraftryk, før plan og godkendelse gemmes transaktionelt med aktør og tidspunkt. Et ændret grundlag kræver en ny gennemgang. Godkendelse starter intet; teksten skelner derfor tydeligt mellem godkendelse og udførelse.

## 6.5 Forberedelse og start

**Synkroniseringer** viser brugerens godkendte planer. Forberedelse kontrollerer ejerskab og fingeraftryk og opretter deterministiske handlinger. Et request-id forhindrer dubletter efter et mistet svar. Den forberedte kørsel har ikke skrevet til PrestaShop.

Start kræver en ny bekræftelse. Orkestratoren indlæser plan, godkendelse og handlinger og vælger executor fra den gemte type. Ved en beskrivelsesopdatering genlæses destinationsværdien umiddelbart før skrivning. Afvigelse fra planens førværdi blokerer handlingen. Ellers sendes en minimal opdatering, hvorefter værdien genlæses og verificeres.

Hver handling ender som gennemført, blokeret eller fejlet med stabil kode. Den samlede status beregnes som gennemført, delvist gennemført eller fejlet. Produktfejl kan dermed isoleres uden at skjule allerede udførte handlinger.

## 6.6 Historik og sikkert genforsøg

Den personlige historik viser planreference, tid, status, relation mellem forsøg og serverberegnede resultatantal. Endpointet returnerer kun sessionens kørsler.

Ved delvis eller fuld fejl kan brugeren **Forberede sikkert genforsøg**. Det opretter en ny sammenkædet kørsel med kun tidligere blokerede eller fejlede handlinger. Succeser medtages ikke, og intet starter før en særskilt bekræftelse. Ved genoptagelse kontrolleres PrestaShop: findes målværdien allerede efter et afbrud, kan succes registreres uden ny skrivning; en uklar tilstand blokeres.

Figur 6.2 viser godkendelse, forberedelse og start som separate overgange samt genforsøg som en ny kørsel.

*[Indsæt figur 6.2 her: Forenklet livscyklus for godkendt plan, synkroniseringskørsel og selektivt genforsøg. Kilde: Egen tilvirkning.]*

## 6.7 Restriktiv produktoprettelse

Nye produkter bruger en særskilt kørselstype med et godkendt produkt- og variantsnapshot. Før skrivning kontrolleres version, standardkonfiguration og eksisterende egenskabsværdier. PrestaShops Webservice beskriver oprettelse gennem ressourceskemaer og relaterede ressourcer frem for direkte databaseindsættelse (PrestaShop Project n.d.a).

Executoren opretter ét inaktivt, skjult og ikke-bestilbart produkt uden synlig pris, genlæser det og opretter derefter varianter enkeltvis. Stabile referencer gør genoptagelse mulig: et korrekt objekt genbruges, mens samme reference med andet indhold blokerer. ProductSync opretter ikke automatisk egenskaber, kategorier eller salgspris. Funktionen er deaktiveret som standard.

## 6.8 Delkonklusion

Flowet adskiller filkontrol fra fortolkning, match fra feltvalg, valg fra plan og godkendelse fra udførelse. Hvert trin har en entydig betydning og et servervalideret grundlag. De ekstra overgange gør det synligt, om en handling læser, dokumenterer, godkender eller skriver, og lader systemet afvise forældede data uden at miste auditsporet.

## Kildegrundlag for kapitlet

Kontrakter, tilstande og sikkerhedsgrænser dokumenteres i Bilag B; installation og reproducerbar demonstration findes i Bilag F. Repositoryets afleveringscommit eller release-tag udgør den fulde kodeevidens.
