# Figurkilder

Mappen indeholder de tre Mermaid-kilder, der er udvalgt som rapportens argumentbærende diagrammer:

- `figure-5-1-system-context.mmd`: systemkontekst og tillidsgrænser,
- `figure-6-1-data-flow.mmd`: data- og beslutningsflow frem til godkendt plan,
- `figure-6-2-run-lifecycle.mmd`: plan, kørsel og selektivt genforsøg.

Kilderne skal eksporteres til SVG i den endelige rapportproces. SVG foretrækkes, fordi tekst og linjer forbliver skarpe ved skalering. De eksporterede figurer skal visuelt kontrolleres ved rapportens faktiske sidebredde, før de indsættes.

Billedtekster, placeringer, brødteksthenvisninger og kontrolpunkter findes i `docs/report/figure-plan.md`. Diagrammerne er egen tilvirkning på baggrund af ProductSync-projektet.

Der er endnu ikke gemt automatisk genererede SVG-filer i repositoryet, fordi Mermaid-rendereren ikke er en installeret projektafhængighed. Det undgår at gøre rapportens kildegrundlag afhængigt af en uregistreret lokal generator.
