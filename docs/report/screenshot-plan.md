# Plan for skærmbilleder i rapporten

## Udvælgelsesprincip

Skærmbillederne skal dokumentere brugerens vigtigste beslutningspunkter, ikke fungere som en rundvisning i hele applikationen. Tre billeder er tilstrækkelige, hvis de viser:

1. hvorfor et match kræver manuel vurdering,
2. hvad en godkendelse konkret vil ændre,
3. hvad et selektivt genforsøg indeholder og udelader.

De eksisterende arbejdsbilleder bør ikke indsættes direkte. Flere af dem indeholder browserfaner, proceslinje, lokal adresse, personlig e-mail og store områder uden faglig betydning. Til rapporten skal tilstandene derfor genskabes med anonym testkonto og beskæres til selve ProductSync-visningen.

## Skærmbillede 1 — Tvetydigt match forklaret

**Placering:** Kapitel 6, afsnit 6.4, eller kapitel 8, afsnit 8.4.

**Tilstand der skal vises:**

- én leverandørvariant, hvor EAN og SKU peger på forskellige PrestaShop-destinationer,
- de to kandidater og forklaringen på, hvorfor automatisk valg ikke foretages,
- rullemenuens relevante handlinger og deres konsekvens,
- gerne det ikke-matchede produkt i samme udsnit, hvis teksten fortsat er læsbar.

**Billedtekst:** *Figur 8.1. ProductSync forklarer et tvetydigt EAN-/SKU-match og kræver et aktivt valg frem for at vælge destination automatisk. Kilde: Eget skærmbillede fra den lokale MVP.*

**Faglig pointe:** Figuren understøtter fundet om, at ordet »tvetydigt« ikke var tilstrækkeligt, før kandidater og konsekvenser blev forklaret ved beslutningspunktet.

## Skærmbillede 2 — Skrivefri ændringsplan

**Placering:** Kapitel 6, afsnit 6.5, eller kapitel 8, afsnit 8.5.

**Tilstand der skal vises:**

- planens antal feltændringer, bevarede og blokerede forhold,
- mindst én førværdi og foreslået værdi,
- den restriktive nye produktkladde, hvis den indgår i testtilstanden,
- teksten om, at planen ikke er gemt eller udført endnu,
- godkendelsesområdet må gerne vises, men ingen personoplysning eller bemærkning fra en rigtig bruger.

**Billedtekst:** *Figur 8.2. Den skrivefri ændringsplan viser førværdi og foreslået værdi før en særskilt godkendelse. Kilde: Eget skærmbillede fra den lokale MVP med konstruerede testdata.*

**Faglig pointe:** Figuren viser forskellen mellem et feltvalg, en samlet plan og en faktisk synkronisering.

## Skærmbillede 3 — Delvist resultat og selektivt genforsøg

**Placering:** Kapitel 6, afsnit 6.7, eller kapitel 8, afsnit 8.6.

**Tilstand der skal vises:**

- en kørsel med én gennemført og én ikke-gennemført handling,
- status **Delvist gennemført**,
- handlingen **Forbered sikkert genforsøg** eller den forberedte genforsøgstilstand,
- den tydelige forklaring om, at kun tidligere blokerede eller fejlede handlinger medtages,
- teksten om, at intet er startet endnu.

**Billedtekst:** *Figur 8.3. Et selektivt genforsøg forberedes med den ene tidligere ikke-gennemførte handling; den registrerede succes medtages ikke. Kilde: Eget skærmbillede fra den lokale MVP med konstruerede testdata.*

**Faglig pointe:** Figuren dokumenterer det centrale brugerfund om, at ordet »genforsøg« ikke alene forklarer, hvilke handlinger der gentages.

## Optagelse og anonymisering

- Brug en særskilt anonym testkonto, eksempelvis `tester@example.test`, eller beskær hele topbjælken væk.
- Brug kun konstruerede produktnavne, EAN, SKU, plan-id'er og run-id'er.
- Luk eller beskær browserfaner, adresselinje, bogmærker, Windows-proceslinje og terminalvinduer.
- Vis ikke `localhost`, absolutte filstier, e-mailadresser, API-nøgler, cookies eller database-id'er uden faglig betydning.
- Beskær tæt omkring den funktion, teksten omtaler, men behold overskrift og relevante statusmærker som orientering.
- Optag alle billeder ved samme browserbredde og zoom, så typografi og skalering er ens.
- Gem en uredigeret lokal original uden for afleveringen og en anonymiseret rapportversion i rapportens valgte billedmappe.
- Kontrollér den eksporterede PDF ved 100 % zoom; tekst i billedet skal kunne læses uden forstørrelse.

## Filnavne til den endelige rapport

- `figur-8-1-tvetydigt-match.png`
- `figur-8-2-skrivefri-aendringsplan.png`
- `figur-8-3-selektivt-genforsoeg.png`

Numrene skal ændres, hvis rapportskabelonen placerer figurerne i kapitel 6 eller anvender fortløbende nummerering på tværs af kapitler.

## Reproducerbar optagelse af figur 8.2 og 8.3

Browsertesten kan valgfrit optage den skrivefri ændringsplan og det forberedte selektive genforsøg med konstruerede, anonyme data. Almindelige testkørsler skriver ingen billeder. Kør fra repositoryets rod i PowerShell:

```powershell
$env:REPORT_SCREENSHOTS='1'; npm.cmd run test:e2e -- --grep 'prepares and explicitly starts|previews a CSV'; Remove-Item Env:REPORT_SCREENSHOTS
```

Kommandoen opretter `figur-8-2-skrivefri-aendringsplan.png` og `figur-8-3-selektivt-genforsoeg.png` i figurmappen. Testen bruger simulerede API-svar og udfører ingen PrestaShop-skrivning.

Figur 8.1 skal fortsat optages fra den særlige brugertesttilstand, fordi den almindelige browsertest ikke viser et ægte tvetydigt EAN-/SKU-match. Et sikkert match eller et manglende match må ikke anvendes som erstatning for denne evidens.

