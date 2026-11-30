# Kapitel 8 — Brugerevaluering og iteration

## 8.1 Formål og metode

Tekniske tests viser regler, men ikke om brugeren forstår dem. Evalueringen undersøgte derfor tre risici: valg ved tvetydigt eller manglende match, forståelse af feltforskelle og plan samt forståelse af delvist resultat og selektivt genforsøg.

Én deltager med erfaring i produktoprettelse, men mindre PrestaShop-erfaring end testlederen, anvendte en personlig konto og anonymiserede data. Opsætningen læste PrestaShop, men skrev ikke. Deltageren tænkte højt, mens testlederen kun stillede neutrale spørgsmål.

Hjælp blev registreret fra 0 (selvstændig) til 3 (testlederen overtager). En kritisk fejl var et valg, der kunne forbinde forkert produkt, overskrive mod intentionen eller gentage en succes. Tid var en beskrivende observation. Ingen kørsel eller genforsøg måtte startes.

## 8.2 Første iteration

Den tidlige version samlede tekniske oplysninger på én side. Deltageren kunne ikke se opgaverækkefølgen eller sammenhængen mellem kolonner, ProductSync-felter og eksempler. Testen blev afbrudt, og mappingopgaven nåede hjælpeniveau 3.

Flowet blev opdelt i fire faser: vælg fil, forstå data, sammenlign og godkend. Hver fase fik en handlingsorienteret forklaring, mens detaljer kunne åbnes. Området blev derefter gennemført først med ét generelt hint og senere uden hjælp. Det peger for denne deltager på, at progressiv information fungerede bedre end én samlet teknisk visning.

## 8.3 Matchbeslutningen

Ved første forsøg forklarede »tvetydigt testprodukt« ikke, at EAN og SKU pegede på forskellige destinationer, og rullemenuerne beskrev ikke konsekvensen tydeligt. Deltageren valgte først at ignorere produktet uden match.

Kandidaterne blev derfor vist lokalt ved valget med markeringerne **EAN peger hertil** og **SKU peger hertil**. Tekster forklarede forskellen mellem eksisterende destination, ny oprettelse og ignorering. Efter iterationen valgte deltageren korrekt destination og sendte den ikke-matchede variant videre som nyt produkt uden hjælp eller kritisk fejl. Resultatet gælder denne deltager, men viser, at årsag og konsekvens blev forståelige, da de blev gjort konkrete.

Figur 8.1 viser det ændrede beslutningspunkt.

*[Indsæt figur 8.1 her: ProductSync viser et tvetydigt EAN-/SKU-match med to mulige destinationer og kræver et aktivt valg frem for at vælge automatisk. Kilde: Eget skærmbillede fra den lokale MVP med konstruerede testdata.]*

## 8.4 Feltvalg og ændringsplan

Deltageren gennemgik EAN, indkøbspris, vægt og informativ lagerstatus i en side-om-side-visning med **PrestaShop nu**, **Leverandør**, vurdering og valg. **Behold eksisterende** fungerede som sikker standard.

I den afsluttende gentagelse gennemgik deltageren planen på cirka ét minut uden hjælp, forklarede to feltændringer og én restriktiv produktkladde og forstod sine valg. Ingen synkronisering blev startet. Resultatet dækker de viste forhold, ikke hele den fremtidige feltpolitik.

Figur 8.2 viser en konkret førværdi og foreslået værdi i den skrivefri plan før godkendelse.

*[Indsæt figur 8.2 her: Den skrivefri ændringsplan viser førværdi og foreslået værdi før en særskilt godkendelse. Kilde: Eget skærmbillede fra den lokale MVP med konstruerede testdata.]*

## 8.5 Delvist resultat og genforsøg

En forberedt kørsel havde én succes og én fejl. Deltageren identificerede resultatet og valgte **Forbered sikkert genforsøg**. Visningen forklarede, at den nye kørsel indeholdt én tidligere ikke-gennemført handling, og at intet var startet. Opgaven tog cirka tre minutter uden hjælp.

Deltageren mente, at succesen ikke ville blive gentaget, men svarede med en smule usikkerhed. Ordet »genforsøg« er altså ikke tilstrækkeligt alene; afgrænsningen skal fortsat vises eksplicit.

Figur 8.3 viser den delvise status og den ene handling i genforsøget.

*[Indsæt figur 8.3 her: Et selektivt genforsøg forberedes med den ene tidligere ikke-gennemførte handling; den registrerede succes medtages ikke. Kilde: Eget skærmbillede fra den lokale MVP med konstruerede testdata.]*

## 8.6 Tekniske fund

Det gentagne realistiske flow afdækkede tre fejl: en tekstbaseret EAN blev genlæst som tal, tidligere standardvalg blokerede en ny plan, og én inkompatibel historisk plan forhindrede hele planlisten. Fejlene blev reproduceret og rettet. Identifikatorer bevares som tekst, tidligere valg vurderes mod det aktuelle grundlag, og ugyldige historiske planer springes over med serveradvarsel. Den efterfølgende regression og CI var grøn.

Fundene viser værdien af eksisterende databasehistorik; nye happy-path-data havde ikke nødvendigvis udløst de samme type- og versionsgrænser.

## 8.7 Samlet vurdering

Efter iteration gennemførte deltageren de tre risikoscenarier uden hjælp og kritiske fejl. De vigtigste forbedringer var progressiv visning, lokale konsekvensforklaringer og adskillelse mellem læsning, godkendelse og udførelse.

Evidensen er begrænset af én deltager, læring gennem gentagelse og testlederens relation til udviklingen. Den kan ikke omsættes til succesprocenter eller generaliseres. Resultatet betyder alene, at én relevant deltager efter iteration gennemførte og forklarede det testede flow. Flere deltagere, første-gangs-brug og længere almindelig drift bør undersøges senere.

## Kildegrundlag for kapitlet

Procedure, opgaver og observationer findes i Bilag D, kriterierne i Bilag C og den samlede vurdering i Bilag E. Observationer og deltagerudsagn skal fortsat adskilles fra projektets fortolkning.
