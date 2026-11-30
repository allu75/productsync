# Kapitel 8 — Brugerevaluering og iteration

## 8.1 Formål og evalueringsspørgsmål

Den tekniske test kan vise, at ProductSync håndhæver matchregler, feltpolitik og kørselsstatus, men ikke om reglerne er forståelige for den person, der skal træffe valgene. Brugerevalueringen undersøger derfor, om en medarbejder kan gennemføre det centrale flow og forklare konsekvensen af sine handlinger.

Evalueringen fokuserede på tre risikoområder:

1. om brugeren kan forstå og vælge ved et tvetydigt eller manglende produktmatch,
2. om brugeren kan vurdere feltforskelle og forstå ændringsplanen,
3. om brugeren kan forstå et delvist resultat og forberede et genforsøg uden at gentage succesfulde handlinger.

Disse områder er valgt, fordi en misforståelse kan forbinde leverandørdata med det forkerte produkt, føre til et utilsigtet feltvalg eller skabe forventning om, at allerede gennemførte handlinger udføres igen. Evalueringen undersøger således ikke generel tilfredshed, men brugerens forståelse ved sikkerhedskritiske beslutningspunkter.

## 8.2 Deltager og metode

Evalueringen blev gennemført iterativt med én deltager, som havde erfaring med almindelig produktoprettelse, men mindre erfaring med PrestaShop end testlederen. Deltageren anvendte en personlig medarbejderkonto og lokale, anonymiserede testdata. Testopsætningen indeholdt et tvetydigt match, et produkt uden match, feltforskelle samt en simuleret afsluttet kørsel med én succes og én fejl. Opsætningen læste fra PrestaShop, men skrev ikke til platformen.

Før testen fik deltageren at vide, at ProductSync og ikke personen blev testet. Deltageren blev bedt om at tænke højt og forklare sin forventning til systemet. Testlederen stillede neutrale spørgsmål og måtte ikke pege på en bestemt knap eller afsløre det korrekte valg.

Behovet for hjælp blev registreret på en skala fra 0 til 3. Niveau 0 betød selvstændig gennemførelse. Niveau 1 var et generelt hint, niveau 2 en direkte forklaring af den relevante funktion, og niveau 3 betød, at testlederen overtog en del af opgaven. Tid blev registreret som en beskrivende observation og ikke som et isoleret kvalitetsmål.

En kritisk fejl var defineret som et valg eller en forståelse, der kunne forbinde det forkerte produkt, overskrive en værdi i strid med intentionen eller gentage en allerede gennemført handling. Ingen synkronisering eller forberedt genforsøg måtte startes under den afsluttende test.

## 8.3 Første iteration: for meget information

Den tidlige version præsenterede en stor del af importens tekniske information på samme side. Deltageren havde svært ved at afgøre, hvor opgaven skulle begynde, og hvordan kolonner, ProductSync-felter og eksempelværdier hang sammen. Den første test måtte afbrydes, og opgaven om feltforbindelser nåede hjælpeniveau 3.

Fundet blev ikke fortolket som manglende faglighed hos deltageren. Grænsefladen viste systemets interne kompleksitet uden at etablere en tydelig opgaverækkefølge. Importflowet blev derfor omstruktureret til fire faser: vælg fil, forstå data, sammenlign og godkend. Hver fase fik en kort handlingsorienteret forklaring, mens tekniske detaljer kunne åbnes efter behov.

Efter denne ændring blev samme område først gennemført på cirka fire minutter med hjælpeniveau 1 og senere uden yderligere hjælp. På et tidspunkt blev hele fire-fase-flowet gennemført på cirka seks minutter. Resultatet for denne deltager peger på, at gradvis information og en synlig rækkefølge fungerede bedre end én samlet teknisk forhåndsvisning.

## 8.4 Tvetydigt og manglende match

I den målrettede afsluttende test skulle deltageren afgøre, hvad der skulle ske med ét produkt, hvor ProductSync var i tvivl om destinationen, og ét produkt, der ikke fandtes i PrestaShop. Opgaven beskrev målet, men afslørede ikke det korrekte valg.

Det første forsøg viste, at betegnelsen »tvetydigt testprodukt« ikke forklarede, hvorfor produktet var tvetydigt. Deltageren kunne se EAN og SKU, men ikke tydeligt, at identifikatorerne pegede på to forskellige destinationer. Rullemenuerne viste mulige handlinger uden tilstrækkeligt at forklare deres konsekvens. Deltageren valgte derfor først at ignorere det ikke-matchede produkt.

Grænsefladen blev ændret, så de relevante kandidater blev vist ved selve valget og markeret med blandt andet **EAN peger hertil** og **SKU peger hertil**. Handlingerne blev ledsaget af forklaringer på forskellen mellem at sammenligne med et eksisterende produkt, oprette som ny og ignorere i den aktuelle forhåndsvisning.

Efter iterationen valgte deltageren den relevante eksisterende destination og sendte den ikke-matchede variant videre som nyt produkt uden yderligere hjælp. Opgaven blev dermed gennemført på hjælpeniveau 0 og uden kritisk fejl. Fundet viser ikke, at alle brugere vil vælge korrekt, men at årsagen til systemets tvivl blev forståelig for denne deltager, da identifikatorernes retning og handlingernes konsekvens blev gjort lokale og konkrete.

Figur 8.1 viser det ændrede beslutningspunkt, hvor EAN- og SKU-kandidaterne forklares ved selve valget.

*[Indsæt figur 8.1 her: ProductSync forklarer et tvetydigt EAN-/SKU-match og kræver et aktivt valg frem for at vælge destination automatisk. Kilde: Eget skærmbillede fra den lokale MVP.]*

## 8.5 Feltkonflikter og ændringsplan

I den næste opgave skulle deltageren gennemgå forskelle mellem leverandørdata og PrestaShop, bevare værdier, der ikke burde ændres, og vælge leverandørværdien, hvor det gav mening. Derefter skulle deltageren forklare ændringsplanen før godkendelse.

EAN, indkøbspris, vægt og informativ lagerstatus blev gennemgået. Deltageren kunne forstå den side-om-side-sammenligning, der viste **PrestaShop nu**, **Leverandør**, vurdering og medarbejderens valg. **Behold eksisterende** fungerede som sikker standard, mens de valgbare leverandørværdier fremstod som aktive beslutninger.

I den afsluttende gentagelse gennemgik deltageren planen på cirka ét minut med hjælpeniveau 0. Deltageren kunne forklare to feltændringer og én ny restriktiv produktkladde og forstod de valg, der var truffet. Ingen synkronisering blev startet.

Hele den planlagte feltpolitik blev ikke brugertestet. Resultatet dokumenterer derfor forståelsen af de viste EAN-, pris-, vægt- og lagerforhold samt planens opsummering, men ikke eksempelvis alle fremtidige beskrivelses-, kategori- eller billedscenarier.

Figur 8.2 viser, hvordan de valgte forskelle samles i en skrivefri plan, før godkendelse og synkronisering bliver mulige som separate handlinger.

*[Indsæt figur 8.2 her: Den skrivefri ændringsplan viser førværdi, foreslået værdi og ny restriktiv produktkladde før en særskilt godkendelse. Kilde: Eget skærmbillede fra den lokale MVP.]*

## 8.6 Delvist resultat og sikkert genforsøg

Den tredje opgave tog udgangspunkt i en på forhånd oprettet kørsel, hvor én af to handlinger var gennemført, og én ikke var gennemført. Deltageren skulle forklare resultatet og forberede et sikkert genforsøg uden at starte det.

Deltageren fandt den delvist gennemførte status, identificerede én succes og én ikke-gennemført handling og valgte **Forbered sikkert genforsøg**. Efter forberedelsen viste grænsefladen, at den nye kørsel indeholdt én tidligere ikke-gennemført handling, og at intet var startet endnu. Opgaven tog cirka tre minutter og blev gennemført på hjælpeniveau 0.

På kontrolspørgsmålet svarede deltageren, at den allerede gennemførte handling ikke ville blive gentaget, men formulerede svaret med en smule usikkerhed. Resultatet er derfor positivt for den konkrete handling, men viser også, at forklaringen om genforsøgets afgrænsning fortsat er vigtig. Grænsefladen bør ikke forudsætte, at ordet »genforsøg« alene kommunikerer, at succeser udelades.

Figur 8.3 fastholder denne afgrænsning visuelt ved at vise den delvise status og den ene tidligere ikke-gennemførte handling i det forberedte genforsøg.

*[Indsæt figur 8.3 her: Et selektivt genforsøg forberedes med den ene tidligere ikke-gennemførte handling; den registrerede succes medtages ikke. Kilde: Eget skærmbillede fra den lokale MVP.]*

## 8.7 Tekniske fejl fundet gennem brugertesten

Det realistiske gentagne forløb afdækkede tre fejl, som ikke primært var visuelle:

- En tekstbaseret EAN blev ved genindlæsning fra MySQL fortolket som tal, hvilket gjorde en tidligere gyldig konfliktbeslutning ugyldig.
- Tidligere standardvalg for felter, der nu var uændrede eller informative, blev behandlet som overflødige beslutninger og blokerede fejlagtigt den nye plan.
- En ældre plan med inkompatibelt dokumentformat forhindrede hele listen over godkendte planer i at blive vist.

Fejlene viser værdien af at gentage flowet med eksisterende databasehistorik. Isolerede happy-path-tests med helt nye data havde ikke nødvendigvis fremkaldt samme grænser mellem teksttyper, genberegnede sammenligninger og historiske dokumentversioner.

Fejlene blev reproduceret og rettet. Identifikatoren bevares som tekst, planbygningen håndterer tidligere valg i forhold til det aktuelle grundlag, og inkompatible historiske planer springes over med en serveradvarsel, så nyere gyldige planer og kørselshistorik fortsat kan vises. Den efterfølgende samlede regression og CI var grøn.

## 8.8 Samlet vurdering

Efter iterationen gennemførte deltageren de tre målrettede risikoscenarier uden hjælp og uden kritiske fejl. Deltageren kunne vælge ved det tvetydige match, forstå de viste feltvalg og ændringsplanen samt forberede et genforsøg med kun den ikke-gennemførte handling. Resultatet understøtter, at brugerfladen kan hjælpe en person med relevant produktarbejdserfaring gennem det testede MVP-flow.

Evalueringen dokumenterer også, at den første løsning ikke var tilstrækkelig. De største forbedringer kom ikke fra flere tekniske oplysninger, men fra progressiv visning, forklaring ved beslutningspunktet og tydelig adskillelse mellem læsning, godkendelse og udførelse. Brugertesten fungerede desuden som en integrationstest af historiske og gentagne forløb og fandt fejl, som den planlagte tekniske happy path ikke havde synliggjort.

Evidensen har væsentlige begrænsninger. Der deltog én person, rækkefølgen og gentagelserne gav læringseffekt, og testlederen var samtidig tæt på udviklingen. Resultaterne kan derfor ikke omsættes til succesprocenter eller generaliseres til alle medarbejdere. En senere evaluering bør omfatte flere deltagere med forskellig erfaring, adskille første-gangs-brug fra gentagen brug og undersøge hele feltpolitikken samt almindelig drift over længere tid.

Inden for denne afgrænsning vurderes brugerunderstøttelsen som opfyldt for det testede flow. Vurderingen betyder, at én relevant deltager efter iteration kunne gennemføre de definerede opgaver og forklare konsekvenserne. Den betyder ikke, at grænsefladen er færdigvalideret til en bred brugergruppe.

## Kildegrundlag for kapitlet

Testprocedure, opgaver og observationer dokumenteres i Bilag D. Evalueringskriterierne findes i Bilag C, og den samlede vurdering indgår i Bilag E. Skærmbilleder kan illustrere ændringerne ved tvetydigt match, ændringsplan og genforsøg, men observationer og deltagerudsagn skal fortsat adskilles fra projektets fortolkning.
