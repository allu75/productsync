# Figurkilder

Mappen indeholder de tre Mermaid-kilder, der er udvalgt som rapportens argumentbærende diagrammer:

- `figure-5-1-system-context.mmd`: systemkontekst og tillidsgrænser,
- `figure-6-1-data-flow.mmd`: data- og beslutningsflow frem til godkendt plan,
- `figure-6-2-run-lifecycle.mmd`: plan, kørsel og selektivt genforsøg.

Mappen indeholder også selvstændige SVG-versioner med samme filnavne. De er lavet uden en ekstern generator, så tekst og linjer forbliver skarpe ved skalering og rapportprocessen ikke får en ny pakkeafhængighed. Mermaid-filerne bevares som det redigerbare, deklarative kildegrundlag.

Billedtekster, placeringer, brødteksthenvisninger og kontrolpunkter findes i `docs/report/figure-plan.md`. Diagrammerne er egen tilvirkning på baggrund af ProductSync-projektet.

SVG-filerne skal stadig visuelt kontrolleres ved rapportens faktiske sidebredde og efter eksport til PDF. Ændringer i diagrammets indhold skal holdes synkroniseret mellem Mermaid- og SVG-versionen.
