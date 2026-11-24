# Versions- og evidenspost til aflevering

## Formål

Posten skal udfyldes **efter** den sidste rapportændring og den afsluttende regression. Den binder rapportens resultater til én kodeversion og ét dokumenteret miljø. Foreløbige commits må ikke indsættes som afleveringsversion.

## Endelig afleveringsversion

| Felt | Endelig værdi |
|---|---|
| Git-commit, fuld SHA | _Udfyldes efter sidste commit_ |
| Release-tag, hvis anvendt | _Udfyldes eller markeres ikke anvendt_ |
| Dato og tidspunkt for commit | _Udfyldes_ |
| Branch | _Udfyldes_ |
| Repository eller afleveret kodearkiv | _Udfyldes efter uddannelsens formkrav_ |
| Dato for afsluttende regression | _Udfyldes efter kørsel_ |
| Operativsystem | _Udfyldes_ |
| Node.js | _Genkontrollér; foreløbigt observeret 24.22.2_ |
| npm | _Genkontrollér; foreløbigt observeret 11.17.0_ |
| Docker | _Genkontrollér; foreløbigt observeret 29.9.2_ |
| PrestaShop-testmiljø | _Genkontrollér; dokumenteret som 9.2.1_ |
| ProductSync-database | _Genkontrollér; dokumenteret som MySQL 8.4_ |
| PrestaShop-containerens database | _Genkontrollér; dokumenteret som MySQL 8.0_ |

De foreløbige versionsoplysninger er arbejdsdata og må ikke kopieres ukritisk til den endelige rapport. De skal aflæses igen fra afleveringsmiljøet.

## Afsluttende kvalitetsporte

Kør fra repositoryets rod i den afleverede version:

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run format:check
npm.cmd test
npm.cmd run test:e2e
```

Registrér det faktiske resultat her:

| Kontrol | Resultat | Bemærkning |
|---|---|---|
| Typekontrol | _Ikke kørt for afleveringsversionen_ | |
| Lint | _Ikke kørt for afleveringsversionen_ | |
| Formatkontrol | _Ikke kørt for afleveringsversionen_ | |
| API-tests | _Ikke kørt for afleveringsversionen_ | Antal testfiler og tests angives. |
| Webtests | _Ikke kørt for afleveringsversionen_ | Antal testfiler og tests angives. |
| Contract-tests | _Ikke kørt for afleveringsversionen_ | Antal testfiler og tests angives. |
| Playwright | _Ikke kørt for afleveringsversionen_ | Antal beståede browserforløb angives. |
| Ekstern CI/Actions | _Ikke kontrolleret for afleveringsversionen_ | Link eller run-id kan angives uden credentials. |

## Senest dokumenterede baseline før afleveringsbinding

Denne baseline er rapportens aktuelle arbejdsgrundlag, men den erstatter ikke en afsluttende kørsel fra afleveringscommit:

- API: 71 testfiler og 367 tests,
- web: 9 testfiler og 42 tests,
- contracts: 2 testfiler og 2 tests,
- browser: 4 Playwright-tests,
- kapacitet i den registrerede samlede regression: 7.500 poster på 781 ms med 209,9 MiB maksimal RSS,
- efterfølgende grøn CI/Actions.

## Kontrol af sammenhæng

Før posten markeres færdig:

- [ ] Arbejdstræet er rent bortset fra bevidst udeladte lokale filer.
- [ ] Den fulde SHA svarer til den kode og dokumentation, der afleveres.
- [ ] Rapportens testtal svarer til den afsluttende kørsel eller er tydeligt dateret som en tidligere baseline.
- [ ] Bilag F kan følges fra den bundne version i et rent miljø.
- [ ] Migrationer og genererede databasetyper svarer til hinanden.
- [ ] Ingen `.env`-filer, nøgler, cookies, personlige e-mails eller lokale absolutte stier indgår i afleveringen.
- [ ] Rapport-PDF og bilag er åbnet og kontrolleret efter eksport.

## Kort tekst til rapport eller bilagsforside

Når felterne er udfyldt, kan følgende formulering tilpasses:

> Rapportens tekniske resultater er knyttet til Git-commit `[fuld SHA]` fra `[dato]`. Den afsluttende regression blev kørt `[dato]` i det dokumenterede lokale miljø og omfattede typekontrol, lint, formatkontrol, workspace-tests og fire centrale browserforløb. Detaljer og reproduktionsvejledning findes i Bilag C og F.

