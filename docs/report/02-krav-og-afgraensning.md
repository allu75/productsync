# Kapitel 2 — Krav og afgrænsning

## 2.1 Fra problemformulering til krav

Kravarbejdet tager udgangspunkt i problemformuleringens tre centrale kvaliteter: synkroniseringen skal være pålidelig, eksisterende data skal beskyttes, og brugeren skal understøttes i konflikthåndteringen. Begreberne er ikke tilstrækkelige som generelle ambitioner. De er derfor omsat til funktionelle krav, ikke-funktionelle krav, forretningsregler og konkrete succeskriterier, som kan undersøges gennem test og brugerevaluering.

De funktionelle krav beskriver det sammenhængende flow fra filimport til kørselsresultat. De ikke-funktionelle krav omfatter blandt andet fejlisolering og kapacitet. Forretningsreglerne fastlægger derimod, hvordan match, beskyttede felter, godkendelse og genforsøg skal fungere. Denne opdeling er vigtig, fordi teknisk understøttelse af et felt ikke automatisk giver tilladelse til at ændre feltet i PrestaShop.

Kravene er prioriteret med Must, Should, Could og Won't. Et Must-krav er nødvendigt for at gennemføre hovedflowet eller besvare problemformuleringen. Et Should-krav er relevant, men prototypens centrale argument kan demonstreres uden det. Could dækker muligheder, som kun realiseres ved tilstrækkelig tid, mens Won't markerer et bevidst fravalg i bachelorversionen. Prioriteringen bruges dermed både til planlægning og til at forhindre, at ikke-implementerede muligheder senere fremstilles som mangler i det aftalte MVP-resultat.

## 2.2 Aktører og ansvar

Den primære aktør er en ejer eller medarbejder med ansvar for webshopprodukter. Personen skal kunne importere leverandørdata, kontrollere filens betydning, vurdere match og konflikter samt godkende og starte egne understøttede synkroniseringer. Den faktiske arbejdsgang er understøttet af projektets referencecase fra praktik, men rollebeskrivelsen er ikke eksternt valideret med referencevirksomheden og behandles derfor som en begrundet model for prototypen.

ProductSync har to systemroller: medarbejder og administrator. Begge anvender personlige konti, så væsentlige handlinger kan knyttes til en servervalideret identitet. Administratoren kan desuden administrere brugere og har ansvar for systemkritisk konfiguration. Rollen indebærer ikke, at administratoren skal dobbeltgodkende alle almindelige produktændringer.

En tidligere model, hvor kun en administrator kunne starte alle synkroniseringer, blev vurderet som uhensigtsmæssig for mindre virksomheder. Den ville gøre almindeligt produktarbejde til en organisatorisk flaskehals uden nødvendigvis at øge sikkerheden proportionalt. I den endelige MVP må den bruger, som ejer, godkender og forbereder en understøttet kørsel, derfor selv starte den efter en ny eksplicit bekræftelse. Ekstra godkendelse forbeholdes fremtidige handlinger, der konkret klassificeres som højrisiko. Serveren håndhæver fortsat ejerskab, session og rolle ved backendgrænsen.

## 2.3 Det primære MVP-flow

Det primære flow består af fire brugerrettede importfaser efterfulgt af en særskilt synkroniseringsdel:

1. Brugeren vælger og kontrollerer en lokal CSV- eller XML-fil.
2. Brugeren kontrollerer, hvad leverandørens felter betyder, og kan genbruge en tidligere leverandøropsætning.
3. Systemet sammenligner leverandørvarianterne med PrestaShop, hvorefter brugeren håndterer tvetydige eller manglende match og gennemgår feltforskelle.
4. Systemet danner en skrivefri ændringsplan, som brugeren kan godkende eksplicit.
5. En godkendt plan kan efterfølgende forberedes og startes som en separat kørsel, hvis den aktuelle bruger ejer den.
6. Resultat, fejl og eventuelle sikre genforsøg vises i synkroniseringshistorikken.

Faserne afspejler en central sikkerhedsregel: preview, lagring af beslutninger, godkendelse, forberedelse og udførelse er forskellige handlinger. Brugerfladen forklarer derfor, om en handling kun læser data, gemmer dokumentation eller faktisk kan ændre PrestaShop. Denne opdeling reducerer risikoen for, at et klik med en uklar betegnelse starter en ekstern ændring.

## 2.4 Must-kravenes kerne

Manuel import af CSV og XML er et Must-krav. Begge formater føres efter parsing gennem samme normaliserede model. CSV-understøttelsen er afgrænset til kolonneoverskrift, komma eller semikolon, citerede værdier og UTF-8. XML anvender en konfigureret sti til gentagne poster og enkle underfelter eller attributter. Namespaces, mixed content, vilkårligt rekursive strukturer og en universel XML-designer ligger uden for MVP'en.

Leverandørfelterne forbindes med neutrale ProductSync-felter gennem en genbrugelig profil. De understøttede transformationer er bevidst enkle og forklarlige: trimning, tom tekst til manglende værdi, decimalformat, kilogram/gram, centimeter/millimeter samt konfigurerede lagerstatusser. Vilkårlige scripts, avancerede brugerformler og automatisk valutakonvertering er fravalgt, fordi de ville gøre resultatet vanskeligere at validere og forklare.

Matching foregår på variantniveau. En gyldig og entydig EAN har første prioritet, hvorefter en entydig SKU kan anvendes som fallback. Hvis EAN og SKU peger på forskellige destinationer, eller hvis en identifikator giver flere kandidater, klassificeres resultatet som tvetydigt og kræver et manuelt valg. En ikke-matchet variant kan vælges som ny, forbindes med et eksisterende produkt eller ignoreres i den aktuelle arbejdsgang.

Feltkonflikter styres af en serverdefineret feltpolitik. **Behold eksisterende** er den sikre standard. Salgspris, eksisterende EAN, kategorier og billeder er beskyttede felter og kan ikke ukritisk erstattes af leverandørdata. Manglende beskyttede værdier kan kun foreslås efter et sikkert match og et aktivt valg. Beskrivelse og indkøbspris behandles særskilt, mens lagerinformation kun vises informativt i MVP'en.

Inden udførelse danner serveren en konkret ændringsplan med før- og efterværdier. Godkendelsen bindes til planens indhold, så en ændret plan ikke kan udføres med en ældre godkendelse. Den aktuelle PrestaShop-værdi genlæses før en understøttet skrivning. Hvis destinationen er ændret siden planlægningen, blokeres den ældre handling i stedet for at overskrive den nyere værdi.

## 2.5 Feltafgrænsning og faktisk skriveadgang

MVP'en skelner mellem fem niveauer: import, match, sammenligning, skrivning til eksisterende produkter og oprettelse af nye produktkladder. Denne skelnen forhindrer, at en bred intern datamodel forveksles med bred ekstern skriveadgang.

Den normaliserede model kan blandt andet repræsentere gruppereference, navn, SKU, EAN, variantattributter, mål, vægt, indkøbspris, leverandørlager og fleksible specifikationer. EAN og SKU anvendes til match, mens flere andre felter kan vises i konfliktsammenligningen. For eksisterende produkter er beskrivelse imidlertid den eneste generelle feltopdatering med fuld executor, friskhedskontrol og efterverifikation.

Nye produkter behandles som en særskilt kørselstype. De kræver navn, unik hovedreference og mindst én variant med unik SKU; EAN er valgfri. Produktet oprettes med restriktive standarder: inaktivt, skjult, ikke-bestilbart og uden synlig pris. ProductSync aktiverer ikke produktet automatisk. Feltændringer og produktoprettelser blandes heller ikke i samme MVP-kørsel, fordi handlingstyperne har forskellige risici, deltilstande og regler for genforsøg.

## 2.6 Operationalisering af problemformuleringen

Pålidelig synkronisering vurderes ud fra observerbar adfærd. Kun gemte og eksplicit godkendte planhandlinger må udføres. Hver handling skal have en slutstatus, produktspecifikke fejl skal isoleres, og et genforsøg må ikke gentage registrerede succeser. Kapacitetskravet er fastlagt til mindst 7.500 repræsentative poster, fordi det analyserede referencekatalog indeholdt 7.198 poster. Der blev ikke fastsat et vilkårligt tidsmål på forhånd; tid og ressourceforbrug dokumenteres sammen med testmiljøet.

Beskyttelse af eksisterende data vurderes ved, at feltpolitikken håndhæves, uvalgte ændringer bevarer eksisterende værdier, nyere destinationsværdier opdages, og sikkerhedstestene ikke medfører utilsigtede ændringer af beskyttede felter. Desuden skal førværdi, efterværdi, beslutning, resultat, tidspunkt og ansvarlig bruger kunne spores, hvor det er relevant. Kravet om nul utilsigtede ændringer gælder de definerede tests og er ikke en påstand om fejlfri software.

Brugerunderstøttelse vurderes gennem realistiske opgaver. Brugeren skal kunne identificere produkt, variant og felt, forstå matchgrundlaget, sammenligne værdier, træffe et tilladt valg, kontrollere ændringsplanen og finde resultat eller fejl efter en kørsel. Evalueringen registrerer gennemførelse, behov for hjælp, observerede problemer, begrundelser og tidsforbrug. Da den afsluttende evaluering har én deltager, rapporteres resultaterne kvalitativt og ikke som statistisk generaliserbare.

## 2.7 Should-funktioner og øvrige fravalg

HTTPS-import, CSV-eksport af fejl og kørselsresultater samt en kontrolleret rollback-plan er Should-funktioner og er ikke implementeret i MVP'en. HTTPS-import er ikke blot udskudt af tidsmæssige årsager; fri serverbaseret URL-hentning ville introducere SSRF-, redirect-, credential- og ressourceproblemer. Funktionen er derfor afgrænset bag en dokumenteret fremtidig sikkerhedsgrænse frem for en ufuldstændig implementation.

Automatisk lageropdatering, automatisk salgsprisændring, billedupload, oprettelse af globale PrestaShop-egenskaber og generel kategoriændring er også fravalgt. Særligt pris- og lagerfelter mangler bekræftet leverandørsemantik. Ukendt valuta, moms, rabatgrundlag, enhed eller lagerbetydning må analyseres og vises, men må ikke omsættes til automatisk ekstern skrivning.

## 2.8 Kravenes valideringsstatus

Brugerhistorierne er gennemgået mod den implementerede prototype, automatiserede tests, databasekontroller, PrestaShop-afprøvninger og den kvalitative brugertest. Nogle historier er fuldt demonstreret inden for MVP'en, mens andre kun er delvist opfyldt, fordi den fulde feltbredde eller en komplet historisk detaljevisning ikke er dokumenteret. Should-funktionerne er markeret som afgrænsede frem for fejlagtigt at blive fremstillet som leveret.

Der består fortsat en ekstern valideringsbegrænsning. Den primære aktør, den manuelle arbejdsgangs konkrete problemer og Centrano-felternes forretningsmæssige betydning er ikke bekræftet af referencevirksomheden eller leverandøren. Rapporten anvender derfor disse forhold som referencecase og åbne begrænsninger. De tekniske krav og sikkerhedsstandarder er bevidst konservative, så uafklarede betydninger ikke bliver til automatiske ændringer.

## Kildegrundlag for kapitlet

Kapitlet er udarbejdet på baggrund af `REQUIREMENTS.md`, `docs/ux/user-stories.md`, `docs/ux/terminology-and-states.md`, `docs/architecture/mvp-field-scope.md`, `DECISIONS.md` samt `docs/report/open-clarifications.md`. Interne henvisninger skal omsættes til rapportens endelige kilde- og bilagsformat ved samling i uddannelsens skabelon.
