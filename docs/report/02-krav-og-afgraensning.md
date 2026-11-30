# Kapitel 2 — Krav og afgrænsning

## 2.1 Kravgrundlag og aktører

Problemformuleringens tre kvaliteter er omsat til funktionelle krav, forretningsregler og succeskriterier. Kravene prioriteres med Must, Should, Could og Won't, så afgrænsede funktioner ikke senere fremstilles som leverede.

Den primære aktør er en ejer eller medarbejder med ansvar for webshopprodukter. ProductSync har rollerne medarbejder og administrator med personlige konti og servervalideret identitet. Administratoren kan administrere brugere, men skal ikke dobbeltgodkende alle almindelige ændringer. Planens ejer kan selv godkende, forberede og starte understøttede kørsler efter eksplicit bekræftelse. Serveren håndhæver ejerskab og rolle; en stærkere godkendelsesmodel kan senere knyttes til konkret højrisiko.

Rollemodellen bygger på referencecasen, men er ikke eksternt valideret med virksomheden. Den behandles derfor som et begrundet prototypedesign.

## 2.2 Det primære flow

MVP-flowet er:

1. vælg og kontrollér lokal CSV eller XML,
2. forbind leverandørfelter med neutrale ProductSync-felter,
3. sammenlign varianter med PrestaShop og håndtér tvetydige eller manglende match,
4. gennemgå feltforskelle og dan en skrivefri ændringsplan,
5. godkend planen og forbered derefter en separat kørsel,
6. start eksplicit og gennemgå resultat eller sikkert genforsøg.

Forhåndsvisning, lagring af valg, godkendelse, forberedelse og udførelse er forskellige handlinger. Brugerfladen skal derfor tydeliggøre, om et trin læser, gemmer dokumentation eller kan ændre PrestaShop.

## 2.3 Must-krav og forretningsregler

CSV og XML føres gennem samme normaliserede model. CSV understøtter overskrift, komma eller semikolon, citerede værdier og UTF-8. XML anvender en konfigureret sti til gentagne poster og enkle underfelter eller attributter. Vilkårligt komplekse XML-strukturer ligger uden for MVP'en.

Leverandørprofiler forbinder kildefelter med neutrale felter. Transformationer er begrænset til forklarlige operationer som trimning, tom tekst, decimalformat og kendte enhedskonverteringer. Vilkårlige scripts og automatisk valutakonvertering er fravalgt.

Match foregår på variantniveau. Entydig EAN prioriteres, og entydig SKU bruges som fallback. Modstridende eller flertydige identifikatorer kræver manuelt valg. En variant uden match kan forbindes med en eksisterende destination, oprettes som ny eller ignoreres.

Feltpolitikken defineres på serveren, og **Behold eksisterende** er standard. Salgspris, eksisterende EAN, kategorier og billeder kan ikke ukritisk erstattes. Lager er kun informativt. Den brede importmodel må ikke forveksles med bred skriveadgang: for eksisterende produkter er beskrivelse den eneste generelle feltopdatering med fuld executor, friskhedskontrol og efterverifikation.

Serveren danner en konkret plan med før- og efterværdier. Godkendelsen bindes til planens indhold, og destinationen genlæses før skrivning. En ændret PrestaShop-værdi blokerer den gamle handling.

Nye produkter behandles i en særskilt kørselstype. De kræver navn, unik hovedreference og mindst én variant med unik SKU. Produktet oprettes inaktivt, skjult, ikke-bestilbart og uden synlig pris. ProductSync aktiverer ikke produktet automatisk.

## 2.4 Succeskriterier

Pålidelighed vurderes ved, at kun gemte og godkendte handlinger udføres, hver handling får slutstatus, produktfejl isoleres, og genforsøg ikke gentager succeser. Kapacitetstesten omfatter mindst 7.500 poster, fordi referencekataloget indeholdt 7.198.

Databeskyttelse vurderes ved, at feltpolitikken håndhæves, uvalgte værdier bevares, nyere destinationsdata opdages, og bruger, beslutning, førværdi, efterværdi og resultat kan spores. “Ingen utilsigtede ændringer” gælder de definerede tests og er ikke en påstand om fejlfri software.

Brugerunderstøttelse vurderes med realistiske opgaver om match, feltvalg, plan og genforsøg. Gennemførelse, hjælp, problemer, begrundelser og tid registreres kvalitativt. Én deltager giver ikke statistisk generaliserbare resultater.

## 2.5 Should-funktioner og begrænsninger

HTTPS-import, CSV-eksport og rollback er ikke implementeret. Fri URL-hentning ville blandt andet kræve en eksplicit SSRF-grænse. Automatisk lager, salgspris, billedupload, globale egenskaber og generelle kategoriændringer er også fravalgt, især fordi leverandørens pris-, lager- og enhedssemantik ikke er bekræftet.

Kravene er vurderet gennem prototype, automatiserede tests, database- og PrestaShop-kontroller samt brugertest. Den primære aktør, den manuelle arbejdsgangs effekt og leverandørfelternes forretningsbetydning er fortsat eksterne begrænsninger. Derfor anvender MVP'en konservative regler, så ukendt betydning ikke bliver til automatisk skrivning.

## Kildegrundlag for kapitlet

Krav, regler og acceptkriterier findes i Bilag A, arkitektur- og rollegrænser i Bilag B og udvalgte beslutninger i Bilag H.
