# Prioriterede afleveringsblokeringer

Listen skelner mellem oplysninger, der faktisk forhindrer en færdig aflevering, og faglige afklaringer, som kan forblive dokumenterede begrænsninger. Den skal forhindre, at projektet forsinkes af spørgsmål, som ikke behøver være løst for bachelor-MVP'en.

De fire uddannelsesafhængige spørgsmål om eksamensår, omfang, AI-bilag og forskningsetik er samlet i [forespørgslen til vejleder](supervisor-clarification-request.md).

## Skal løses før rapporten kan færdiggøres

| Prioritet | Manglende forhold | Hvem eller hvor | Næste handling |
|---:|---|---|---|
| 1 | Institutionel forside, officiel rapportskabelon og resterende optællingsregler | IBA's Canvas-vejledning eller vejleder | Hent forsiden/skabelonen og kontrollér, hvordan resumé, abstract, figurer og tabeller behandles. Studieordningen bekræfter, at fodnoter tæller med, mens kodeeksempler ikke gør. |
| 2 | Forfatterens fulde navn, studienummer og underskrift | Projektets forfatter | Indsæt oplysningerne på titelbladet og kontrollér dem mod WISEflow. |
| 3 | Endelig projekttitel | Projektets forfatter | Godkend arbejdstitlen eller vælg en anden titel. |
| 4 | Offentlig URL til ProductSync | Projektets deployment | Udgiv løsningen og kontrollér URL'en fra en anden computer uden lokal opsætning. |
| 5 | Korrekt eksamensdato og år | WISEflow, studieadministrationen eller vejleder | Afklar modstriden mellem projektperioden i 2026 og den angivne eksamen i januar 2026. |
| 6 | Endelig afleveringsversion | Repository og afleveringsmiljø | Vælg sidste commit, kør den afsluttende regression og udfyld versionsposten. |
| 7 | AI-dokumentation | Vejleder eller studieadministration | Afklar det accepterede afleveringsformat for alle prompts og fulde AI-svar. Coventry University Harvard gælder som referencestandard for prøven. |
| 8 | Forskningsetik for brugertesten | Projektets forfatter og vejleder | Find den eventuelle godkendte Research Ethics Approval Form og samtykkedokumentation. Hvis forhåndsgodkendelse mangler, skal håndteringen afklares med vejleder og beskrives åbent. |
| 9 | Samlet PDF og bilag | Endelig rapportskabelon | Anvend de generelle layoutregler, medmindre den institutionelle skabelon siger andet; generér indholdsfortegnelse, indsæt figurer, kontrollér omfang og gennemfør visuel PDF-kontrol. |

## Bør løses, men kan beskrives som begrænsninger

- Validering af referencevirksomhedens konkrete arbejdsgang og rollefordeling.
- Leverandørens valuta-, moms- og rabatgrundlag.
- Betydningen af lagergrænsen 20.
- Enheder for mål, volumen og vægt.
- Stabiliteten af `group_id` mellem katalogversioner.
- Eventuelle separate feeds for beskrivelser, billeder og specifikationer.

Disse forhold begrænser overførbarhed og fremtidig skriveadgang, men prototypens konservative regler betyder, at de ikke behøver opfindes eller løses for at dokumentere den nuværende MVP.

## Allerede afklaret

- Rapporten skrives på dansk.
- Afleveringsfristen er angivet til 11. december 2026 via WISEflow, med forbehold for officielle ændringer.
- Maksimum er 30 normalsider ved individuelt projekt, svarende til 72.000 tegn inklusive mellemrum og fodnoter.
- Forside, indholdsfortegnelse, litteraturliste, kodeeksempler og bilag tæller ikke med.
- Produktets offentlige URL skal stå på forsiden.
- Referencestandarden er Coventry University Harvard.
- Den konkrete eksamensbeskrivelses krav om Coventry University Harvard anvendes også ved dokumentation af AI-anvendelsen; APA anvendes ikke som en parallel referencestandard i rapporten.
- IBA's generelle skrivevejledning fra januar 2020 er gennemgået. Den supplerer med layout-, struktur-, figur-, bilags- og etikregler, men tilsidesætter ikke eksamensbeskrivelsen.
- Bachelorprojektet er 15 ECTS, har ekstern censur og bedømmes samlet på produkt, rapport, præsentation og individuel eksamination.
- Rapport og produkt afleveres i WISEFLOW med institutionel forside.
- Rapportens ti kapitler, resumé, abstract, kildeplan, bilagsplan og arbejdsbudget foreligger.
- Markdown-estimatet er cirka 60.238 anslag og ligger dermed under maksimum på 72.000; endelig optælling af det samlede dokument udestår.
