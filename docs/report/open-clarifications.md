# Åbne eksterne afklaringer før aflevering

## Formål

Denne oversigt samler forhold, som ikke kan afgøres sikkert ud fra implementeringen eller de nuværende testresultater. Punkterne kræver input fra uddannelsen, referencevirksomheden, leverandøren eller projektets ejer. De må ikke udfyldes med antagelser alene for at få dokumentationen til at se komplet ud.

Et uafklaret punkt er ikke nødvendigvis en blokering for MVP'en. Tabellen angiver derfor både ønsket evidens og den forsigtige behandling, hvis svaret ikke kan indhentes før aflevering.

## Afklaringsliste

| ID | Spørgsmål | Skal afklares med | Ønsket evidens | Behandling, hvis det forbliver uafklaret |
|---|---|---|---|---|
| A-01 | Er afleveringsfristen fortsat 11. december 2026, og hvilket år gælder for den mundtlige eksamen den 7. og 8. januar? | WISEflow, vejleder eller uddannelsens officielle plan | Studieportal eller skriftlig besked | Brug den dokumenterede afleveringsfrist med forbehold for WISEflow; indsæt ikke et eksamensår, før modstriden er afklaret. |
| A-10 | Hvordan tælles resumé, abstract, figurer og tabeller inden for sidegrænsen? Den generelle skrivevejledning undtager dem, men eksamensbeskrivelsen er gældende og angiver ikke alle disse elementer særskilt. | IBA's Canvas-vejledning eller vejleder | Den konkrete eksamensbeskrivelse, officiel skabelon eller skriftlig besked | Brug tegnbudgettet på 69.600 tegn, og medregn foreløbigt resumé, abstract, figurer og tabeller konservativt; brug ikke den generelle vejledning til at udvide undtagelserne. |
| A-11 | Hvilken offentlig URL skal stå på rapportens forside? | Projektets ejer og deployment | Fungerende URL kontrolleret uden lokal opsætning | Titelbladet kan ikke færdiggøres, før URL'en findes. |
| A-13 | Hvilket afleveringsformat accepteres for samtlige AI-prompts og fulde svar, og kan en eksporteret samtalelog anvendes som særskilt digitalt bilag? | Vejleder eller studieadministration | Skriftlig besked eller officiel AI-vejledning | Bevar AI-loggen som sporbar arbejdsdokumentation, men påstå ikke, at den opfylder det fulde bilagskrav. |
| A-14 | Blev IBA's Research Ethics Approval Form indsendt og godkendt før brugertesten, og hvordan blev deltagerens samtykke og data behandlet? | Projektets forfatter og vejleder | Godkendt blanket, samtykkenote eller skriftlig vejlederafklaring | Beskriv anonymisering, dataminimering og testforløb åbent. Efterkonstruér ikke en forhåndsgodkendelse; afklar håndteringen med vejleder. |
| A-02 | Hvilke konkrete fejl, tidsproblemer og risici forekom i den manuelle arbejdsgang, og hvor ofte? | Referencevirksomhed eller personer med praktisk erfaring | Interviewnoter, observationer eller konkrete anonymiserede eksempler | Beskriv forholdene som analytiske risici og praktikerfaring, ikke som målte effekter eller dokumenteret hyppighed. |
| A-03 | Er den primære aktør og rollefordelingen mellem ejer, medarbejder og administrator realistisk? | Referencevirksomhed eller relevant fagperson | Kort valideringssamtale eller skriftlig bekræftelse | Bevar aktøren som en referencecase og fremhæv, at rollemodellen er et designvalg for prototypen. |
| A-04 | Er Centrano-feltet `price` inklusive eller eksklusive moms, og hvilken valuta anvendes? | Centrano eller leverandørdokumentation | Officiel feedbeskrivelse, aftalegrundlag eller skriftligt svar | Tillad parsing og preview, men undlad automatisk prisoverførsel og beskriv prissemantikken som ukendt. |
| A-05 | Hvad betyder `srp` og `suggested_offer`, og hvilket rabat- eller prisgrundlag repræsenterer de? | Centrano eller leverandørdokumentation | Officiel feltdefinition og mindst ét verificeret eksempel | Bevar felterne adskilt som leverandørinformation; anvend dem ikke som PrestaShop-salgspris. |
| A-06 | Betyder `in_stock = 20` præcis 20 eller “20 eller flere”? | Centrano eller leverandørdokumentation | Officiel feltdefinition eller skriftligt svar | Behandl værdien som en begrænset tilgængelighedsindikator og udfør ingen lagersynkronisering. |
| A-07 | Hvilke enheder anvendes for dybde, bredde, højde, volumen og vægt? | Centrano eller leverandørdokumentation | Officiel enhedsangivelse og verificerede produkter | Bevar rå værdier og proveniens; undlad automatisk konvertering eller skrivning baseret på en gættet enhed. |
| A-08 | Er `group_id` stabil på tværs af feedversioner og entydig for samme hovedprodukt? | Centrano eller sammenligning af daterede feeds | Leverandørsvar eller mindst to versionsbestemte katalogudtræk | Brug feltet som kildespecifik gruppering i den aktuelle import, men ikke som dokumenteret varig identitet. |
| A-09 | Findes beskrivelser, billeder og tekniske specifikationer i et separat feed eller API? | Centrano | Dokumentation eller eksempelrespons | Beskriv dem som fraværende i det analyserede XML-katalog og undlad at love automatisk indlæsning. |

## Kort procedure

For hvert modtaget svar:

1. registrér dato, kilde og hvem der har bekræftet oplysningen,
2. gem kun anonymiseret og ikke-følsom evidens,
3. opdatér den autoritative krav-, analyse- eller setuptekst frem for kun denne liste,
4. tilføj eller tilpas acceptkriterier og tests, hvis svaret ændrer systemets adfærd,
5. markér først det tilsvarende punkt i `TASKS.md` som afsluttet, når både beslutning og konsekvens er dokumenteret.

## Rapportmæssig anvendelse

De uafklarede punkter skal indgå som begrænsninger, ikke skjules. A-01, A-10, A-11, A-13 og A-14 er formelle afleveringsforhold og er prioriteret i den særskilte afleveringsblokering. A-12 er afklaret: den konkrete eksamensbeskrivelses krav om Coventry University Harvard gælder for prøven. A-02 og A-03 hører primært til problemfelt og kravvalidering. A-04–A-09 hører til dataanalysen og diskussionen af overførbarhed. De tekniske sikkerhedsstandarder er allerede konservative: ukendt betydning må vises og analyseres, men må ikke føre til en automatisk ekstern ændring.
