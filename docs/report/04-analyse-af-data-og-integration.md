# Kapitel 4 — Analyse af data og integration

## 4.1 Fra leverandørdata til ændringsforslag

ProductSync forbinder kilder, som hverken deler struktur eller faglig betydning. Leverandører kan anvende egne CSV-kolonner eller gentagne XML-elementer, mens PrestaShop organiserer kataloget som produkter, kombinationer og relaterede ressourcer. En direkte overførsel ville blande parsing, fortolkning og skrivning og gøre det vanskeligt at forklare fejl.

Flowet er derfor opdelt i rå kildedata, normaliserede kandidater, aktuelle destinationsdata, feltvise valg og en godkendt ændringsplan. At en værdi kan læses betyder ikke, at den må anvendes til match eller skrives. Denne adskillelse gør transformationer kontrollerbare, begrænser skriveadgangen og lader brugeren se rå værdi, fortolkning og destination.

## 4.2 Referencekatalog og semantisk usikkerhed

Et Centrano XML-katalog på cirka 3,1 MB blev analyseret som referencecase. Det indeholdt 7.198 variantposter fordelt på 2.646 `group_id`-værdier. `model` var udfyldt og unikt for alle poster; 7.010 poster havde gyldig, entydig EAN, mens 188 manglede EAN. Det understøtter, at `group_id` grupperer varianter, og at `model` kan fungere som SKU-fallback.

Felterne er dog leverandørspecifikke og kan ikke udgøre systemets domænemodel. Variantdata kan desuden ligge som tekst i produktnavnet og må kun opdeles gennem en dokumenteret leverandørregel. Lagerfeltet `in_stock` lå mellem 0 og 20 med mange værdier på 20, men det er ikke bekræftet, om 20 betyder »20 eller flere«. Valuta, momsgrundlag og prisfelternes betydning er ligeledes uafklaret.

ProductSync omsætter derfor ikke ukendte forhold til skjulte standarder. Lager vises som information og ændrer ikke PrestaShop-lager. Leverandørpris bliver ikke automatisk salgspris, og `group_id` betragtes ikke som dokumenteret stabil identitet mellem feedversioner. Usikkerhed vises således som en begrænsning i stedet for at blive skjult i automatiseringen.

## 4.3 Parsing, mapping og normalisering

CSV og XML har separate parsere, men leverer samme neutrale produktmodel. CSV-parseren håndterer overskrifter, separator og citerede værdier. XML-parseren læser en valgt sti til gentagne poster samt enkle underfelter og attributter. Mere komplekse XML-konstruktioner ligger uden for MVP'en.

En leverandørprofil forbinder kildefelter med ProductSync-felter og kan anvende få, forklarlige transformationer, eksempelvis trimning, dansk decimalkomma og kendte enhedskonverteringer. Vilkårlige scripts er fravalgt. Hver normaliseret værdi bevarer proveniens i form af kildepost, felt, rå værdi og transformation. Hvis en genbrugt profil forventer et felt, som mangler, vises det som en strukturændring.

Modellen skelner mellem produktgruppe og variant. Gruppen rummer fælles data, mens varianten kan rumme SKU, EAN, attributter, mål, vægt, pris og leverandørlager. Tekniske specifikationer repræsenteres fleksibelt som navn, værdi og eventuel enhed. Penge kræver decimaltekst, valuta og momsgrundlag; mål konverteres kun, når kildens enhed er kendt.

## 4.4 Datakvalitet og sikre standarder

Manglende, ugyldig og nul er forskellige tilstande. I referencekataloget var 750 vægte og 865 volumener nul. Nul bevares derfor som leveret værdi, men erstatter ikke automatisk en positiv destinationsværdi. En manglende værdi rydder heller ikke et eksisterende felt. Brugerens sikre standard er **Behold eksisterende**.

Uafhængige poster kan fortsætte, når en fejl ikke berører et obligatorisk felt for den aktuelle handling. Denne fejlisolering undgår både ukritisk accept af hele filen og total afvisning på grund af én lokal fejl.

## 4.5 Match på variantniveau

Match udføres på variantniveau, fordi EAN og SKU tilhører varianten eller PrestaShop-kombinationen. PrestaShop-data oversættes først til et neutralt destinationsindeks. EAN behandles som tekst og accepteres kun som gyldig EAN-8 eller EAN-13. SKU sammenlignes eksakt og case-sensitivt; en mere lempelig regel skal være eksplicit leverandørspecifik.

Matchrækkefølgen er:

1. Ét entydigt EAN-match er sikkert.
2. Hvis EAN ikke giver et match, kan ét entydigt SKU-match være sikkert.
3. Modstridende nøgler eller flere kandidater giver et tvetydigt resultat.
4. Uden én kandidat er varianten uden match.

Systemet vælger ikke ved tvetydighed. Medarbejderen kan vælge en destination, sende varianten mod kontrolleret oprettelse eller ignorere den. Valget gemmes append-only med bruger, tidspunkt og automatisk matchøjebliksbillede. Først derefter sammenlignes felter. Identitet og datakonflikt holdes dermed adskilt, så et feltvalg ikke anvendes på et forkert produkt.

## 4.6 Feltkonflikter og skrivegrænse

Efter et afklaret match sammenlignes leverandør- og PrestaShop-værdier. **Behold eksisterende** er standard, og uafklarede match blokerer alle ændringer. Tekniske data, mål og vægt kan vurderes. Beskrivelse og indkøbspris kræver eksplicit valg. Salgspris, kategori, eksisterende EAN og eksisterende billeder er beskyttede. Leverandørlager er kun information. En manglende EAN kan foreslås, men en eksisterende EAN kan ikke overskrives.

Serveren validerer hvert valg mod feltpolitikken, så klienten ikke kan åbne et beskyttet felt. Både **Behold eksisterende** og **Brug leverandørværdi** gemmes med sammenligningssnapshot og aktør.

Konfliktmodellen er bredere end udførelseslaget. MVP'en kan analysere flere felter, men har kun en fuld generel executor for beskrivelsesopdatering af eksisterende produkter. Indkøbspris kan vises i planen, men skrives ikke generelt, før prisgrundlaget er sikkert. Systemet må altså forstå mere, end det må ændre.

## 4.7 Kontrolleret produktoprettelse

En variant uden destination kan blive et nyt produkt, hvis produktnavn, unik hovedreference, variant-SKU og nødvendige attributter er entydige. ProductSync opretter ikke automatisk globale egenskaber eller kategorier.

Produktet oprettes som restriktiv kladde: inaktivt, skjult, ikke-bestilbart og uden synlig pris. Pris og lager efterverificeres som nul. Faglig kontrol og aktivering sker senere i PrestaShop. Oprettelse har derfor sin egen kørselstype og sine egne regler for fejl og genoptagelse.

## 4.8 Delkonklusion

Integrationsproblemet er ikke blot at læse CSV og XML, men at bevare betydning og usikkerhed. Den neutrale model reducerer kildeafhængighed, mens proveniens forklarer resultatet. EAN-prioritet, SKU-fallback og synlig tvetydighed giver deterministisk match uden skjulte antagelser. Feltpolitikken sikrer, at et match ikke automatisk bliver en ændring. Denne forskel mellem modelbredde og skrivebredde er et centralt sikkerhedsvalg.

## Kildegrundlag for kapitlet

Kataloganalysen og anonymiserede eksempeldata dokumenteres i Bilag G. Normaliseringsmodel, datakvalitet, matchstrategi og feltgrænse uddybes i Bilag B. Åbne leverandørspørgsmål er bevaret som eksplicitte begrænsninger.
