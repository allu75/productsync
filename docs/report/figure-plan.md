# Figurgrundlag til rapporten

## Formål og brug

Figurerne nedenfor er forenklede rapportfigurer baseret på projektets egen arkitektur og implementering. De er ikke eksterne kilder. Ved indsættelse i rapportskabelonen angives derfor **Kilde: Egen tilvirkning på baggrund af ProductSync-projektet**.

Diagrammerne skal eksporteres som læsbar SVG eller højopløst PNG. De selvstændige Mermaid-kilder ligger i [figurmappen](figures/README.md), så eksporten ikke kræver kopiering fra dette dokument. Figurens endelige nummer afhænger af rapportskabelonen, men de foreløbige numre nedenfor viser den anbefalede rækkefølge.

## Figur 5.1 — Systemkontekst og tillidsgrænser

**Placering:** Kapitel 5, umiddelbart efter afsnit 5.2.

**Billedtekst:** *Figur 5.1. ProductSyncs systemkontekst og centrale tillidsgrænser i det lokale MVP-miljø. Kilde: Egen tilvirkning.*

```mermaid
flowchart LR
  user["Medarbejder eller administrator"]
  file["Lokal CSV/XML<br/>utroværdigt input"]

  subgraph psync["ProductSync"]
    ui["Vue-grænseflade<br/>viser og indsamler valg"]
    api["Express-API<br/>autorisation og domæneregler"]
    db[("ProductSync-database<br/>beslutninger, planer og audit")]
    ui -->|"sessionsbeskyttede kald"| api
    api -->|"valideret persistens"| db
  end

  subgraph target["PrestaShop-testmiljø 9.2.1"]
    webservice["Webservice API"]
    shopdb[("PrestaShop-database")]
    webservice -->|"platformens interne adgang"| shopdb
  end

  user -->|"bruger"| ui
  file -->|"aktivt valgt upload"| ui
  api -->|"afgrænsede GET/PATCH/POST<br/>med serveropbevaret nøgle"| webservice
```

**Henvisning i brødteksten:** »Figur 5.1 viser, at browseren og leverandørfilen befinder sig uden for den autoritative servergrænse, mens ProductSync kun tilgår kataloget gennem PrestaShops Webservice.«

## Figur 6.1 — Fra leverandørfil til godkendt plan

**Placering:** Kapitel 6, efter afsnit 6.1 eller som introduktion til afsnit 6.2–6.5.

**Billedtekst:** *Figur 6.1. Data- og beslutningsflow fra rå leverandørfil til indholdsbundet, godkendt ændringsplan. De grønne trin er skrivefri i forhold til PrestaShop. Kilde: Egen tilvirkning.*

```mermaid
flowchart LR
  raw["CSV/XML"] --> validate["Parse og valider"]
  validate --> map["Mapping og transformation"]
  map --> normalized["Normaliserede produkter<br/>med proveniens"]
  normalized --> match["Match mod aktuelt<br/>PrestaShop-snapshot"]
  match --> matchchoice["Gem matchvalg<br/>append-only"]
  matchchoice --> conflicts["Sammenlign felter<br/>og anvend feltpolitik"]
  conflicts --> fieldchoice["Gem feltvalg<br/>append-only"]
  fieldchoice --> preview["Genopbyg skrivefri<br/>ændringsplan"]
  preview --> approval["Kontrollér fingeraftryk<br/>og gem godkendelse"]

  classDef readonly fill:#e7f3ed,stroke:#1c5b46,color:#123b2e;
  class validate,map,normalized,match,matchchoice,conflicts,fieldchoice,preview,approval readonly;
```

**Henvisning i brødteksten:** »Som vist i figur 6.1 bliver rå felter ikke direkte til skrivekommandoer; de passerer validering, normalisering, match, feltpolitik og to personlige beslutningslag, før en plan kan godkendes.«

## Figur 6.2 — Plan, kørsel og selektivt genforsøg

**Placering:** Kapitel 6, efter afsnit 6.7. Hvis rapporten bliver for lang, kan figuren i stedet placeres i Bilag B og omtales kort i kapitel 5 eller 6.

**Billedtekst:** *Figur 6.2. Forenklet livscyklus for godkendt plan, synkroniseringskørsel og selektivt genforsøg. Kilde: Egen tilvirkning.*

```mermaid
stateDiagram-v2
  state "Skrivefri plan" as Draft
  state "Godkendt plan" as Approved
  state "Forberedt kørsel" as Prepared
  state "Kører" as Running
  state "Gennemført" as Completed
  state "Delvist gennemført" as Partial
  state "Fejlet" as Failed
  state "Genforsøg forberedt" as Retry

  [*] --> Draft
  Draft --> Approved: indhold kontrolleret og godkendt
  Approved --> Prepared: ejer forbereder kørsel
  Prepared --> Running: særskilt startbekræftelse
  Running --> Completed: alle handlinger lykkes
  Running --> Partial: mindst én succes og én fejl/blokering
  Running --> Failed: ingen handlinger lykkes
  Partial --> Retry: kun fejl og blokeringer kopieres
  Failed --> Retry: kun fejl og blokeringer kopieres
  Retry --> Running: særskilt startbekræftelse
  Completed --> [*]
```

**Henvisning i brødteksten:** »Figur 6.2 tydeliggør, at godkendelse, forberedelse og start er separate overgange, og at et genforsøg oprettes som en ny kørsel uden allerede registrerede succeser.«

## Visuel kontrol før aflevering

- Kontrollér at tekst kan læses ved rapportens faktiske sidebredde.
- Brug samme skrifttype og grønne farveskala som rapportens øvrige figurer, hvis skabelonen tillader det.
- Fjern lokale porte fra figur 5.1, medmindre de er nødvendige for at forklare demonstrationsmiljøet.
- Sørg for, at pile og tilstande ikke krydser hinanden efter eksport.
- Kontrollér figurhenvisninger og nummerering efter den endelige samling.
- Tilføj alternativ tekst, hvis afleveringsformatet understøtter tilgængelighed.

