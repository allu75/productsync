# Fortroligheds- og persondatakontrol

## Omfang

Kontrollen omfatter Markdown-materialet i `docs/report` pr. 30. november 2026. Der er søgt efter e-mailadresser, `localhost`, lokale Windows-stier, loopback-adresser, API-nøgler, passwords, cookies, secrets og bearer-tokens.

## Resultat

Der blev ikke fundet konkrete credentials, personlige e-mailadresser eller lokale absolutte bruger-stier i rapportmaterialet.

De fundne forekomster er fagligt nødvendige omtaler og kontrolinstruktioner:

- Kapitel 5, 7 og 9 omtaler generelt passwords, API-nøgler, cookies og secret store som sikkerhedsgrænser eller testmarkører. Der står ingen virkelige værdier.
- Bilags-, skærmbilled- og versionsplanerne advarer mod at medtage credentials og personoplysninger.
- Skærmbilledplanen anvender den reserverede eksempeladresse `tester@example.test`, ikke en virkelig brugeradresse.
- Titelbladskontrollen advarer mod at bruge `localhost` som offentligt produktlink.

## Kendte resterende risici

Kontrollen kan ikke afsluttes endeligt, før følgende materiale findes:

- de tre anonymiserede rapportskærmbilleder,
- den samlede rapport-PDF,
- de eksporterede bilag A–H,
- eventuelt afleveret kodearkiv eller repository-udtræk,
- den offentlige ProductSync-URL og dens viste testdata.

## Slutkontrol før aflevering

1. Søg i hele afleveringsmappen efter `.env`, nøgler, tokens, cookies, passwords, private URL'er og personlige e-mailadresser.
2. Kontrollér billeder visuelt for browserfaner, adresselinje, bogmærker, proceslinje, terminalvinduer og kontonavne.
3. Kontrollér dokumentegenskaber og kommentarer i Word/PDF for navn eller lokale filstier, som ikke skal deles.
4. Åbn alle links fra en anden computer eller privat browsersession.
5. Pak afleveringen ud i en tom mappe og kontrollér den faktiske filoversigt.
6. Gennemfør kontrollen igen efter sidste eksport; en tidligere kontrol gælder ikke automatisk den endelige PDF.
