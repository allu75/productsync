# Kapitel 10 — Konklusion og perspektivering

## 10.1 Konklusion

Projektet har undersøgt:

> Hvordan kan en webbaseret integrationsløsning designes og udvikles til at understøtte pålidelig synkronisering af leverandørdata med PrestaShop, samtidig med at eksisterende produktdata beskyttes, og brugeren understøttes i at identificere og håndtere datakonflikter?

ProductSync viser, at dette kan understøttes gennem et kontrolleret flow, hvor data normaliseres, matches og sammenlignes, før brugerens valg samles i en skrivefri plan. Godkendelse og udførelse er separate, og destinationen kontrolleres igen før skrivning.

Pålidelighed skabes ved at behandle synkronisering som en sporbar kørsel med status pr. handling. Indholdsbundet godkendelse, særskilt forberedelse og start, fejlisolering og selektivt genforsøg gør resultatet observerbart. Testene dokumenterede blandt andet bevaret succes ved delvis fejl, genforsøg uden succeshandlinger, 7.500 poster uden datatab og restriktiv produktoprettelse mod PrestaShop 9.2.1.

Eksisterende data beskyttes gennem **Behold eksisterende**, serverdefineret feltpolitik, forventede førværdier og blokering, hvis destinationen har ændret sig. Testene viste nul utilsigtede handlinger for de undersøgte beskyttede felter og `DESTINATION_VALUE_CHANGED` uden `PATCH`. Sporbarheden forbinder bruger, valg, plan, kørsel og resultat. Evidensen er stærkest for beskrivelsesopdatering og restriktiv produktoprettelse; den brede model er ikke bred skriveadgang.

Brugeren understøttes med EAN-prioriteret match, SKU-fallback, synlig tvetydighed og feltvis sammenligning. Den første informationstunge grænseflade var utilstrækkelig. Efter faseopdeling og lokale forklaringer gennemførte én deltager de tre risikoscenarier uden hjælp eller kritiske fejl. Resultatet gælder den testede person og kan ikke generaliseres statistisk.

Problemformuleringen er dermed besvaret inden for MVP'en: de tre kvaliteter kan understøttes gennem en neutral model, eksplicitte beslutninger, indholdsbundet plan, aktuelle destinationskontroller, status pr. handling og gradvis konsekvensforklaring. Resultatet er ikke fuld automatisk synkronisering, men en dokumenteret måde at begrænse og forklare ændringer på. Det lokale miljø, den smalle skriveflade og én deltager betyder, at ProductSync ikke er produktionsmoden.

## 10.2 Perspektivering

Først bør flere deltagere med forskellige roller gennemføre de samme opgaver, og den manuelle referenceproces bør måles på tid, fejl, efterarbejde og oplevet kontrol.

Dernæst skal leverandørens valuta, moms, rabatgrundlag, lagerbetydning, enheder og `group_id`-stabilitet dokumenteres. Først derefter kan pris, lager eller flere felter få versionsstyrede regler og skriveadgang.

PrestaShop-adapteren bør udvides én operation ad gangen med mindst mulige rettigheder, friskhed, idempotens, efterverifikation og genoptagelsestest. Version 1.7.8.11 og andre versioner kræver en eksplicit kompatibilitetsmatrix.

Produktion kræver HTTPS, hemmelighedshåndtering, backup og gendannelse, overvågning, retention og hændelseshåndtering. URL-import kræver den beskrevne SSRF-grænse, og rollback bør være kontrollerede kompensationshandlinger med nyt auditspor.

Feltændringer og oprettelser kan senere samles i én brugerarbejdsgang, hvis status, rækkefølge og genforsøg forbliver entydige. Automatiseringen bør fortsat kun udvides i takt med dokumenteret semantik og sikkerhedsevidens.
