# Persistens af konfliktbeslutninger

## Formål

Et feltvalg i konfliktvisningen bliver først auditérbart, når serveren gemmer det sammen med bruger, tidspunkt og det sammenligningsgrundlag, som valget blev truffet på. Lagringen ændrer ikke PrestaShop og opretter ikke en ændringsplan.

## Append-only model

Tabellen `conflict_decisions` indeholder én uforanderlig post pr. beslutning:

- importreference, produktgruppe, variantindeks og destinations-id'er;
- felt, handling og den faktisk valgte værdi;
- bruger og servertidspunkt;
- valgfri begrundelse;
- hele det feltvise konfliktsnapshot med eksisterende værdi, leverandørværdi, risikoklassifikation og tilladte handlinger.

En ny vurdering af samme felt bliver en ny post. Eksisterende poster opdateres eller slettes ikke gennem repositoryet.

## Validering og dubletbeskyttelse

Ved genlæsning kontrolleres, at feltet svarer til snapshottet, at handlingen var tilladt, og at den valgte værdi følger handlingen. Et beslutnings-id kan genbruges idempotent med præcis samme indhold, men afvises ved andet indhold.

## Beskyttet API

`POST /api/import/conflict-decisions` modtager leverandørgrundlaget, importreferencen og medarbejderens ønskede handling for ét konkret felt. Endpointet bruger den validerede session som brugeridentitet og fastsætter selv beslutningstidspunktet.

Før repositoryet kaldes, udfører serveren igen hele det autoritative læseflow:

1. leverandørfil og feltforbindelser fortolkes på ny;
2. den aktuelle brugers seneste gemte matchvalg hentes;
3. den valgte PrestaShop-destination genlæses;
4. den centrale feltpolitik genberegner sammenligningen og de tilladte handlinger;
5. serveren udleder den valgte værdi fra handlingen og gemmer hele snapshottet.

Hvis kandidaten, destinationen eller feltet ikke længere findes på samme grundlag, afvises valget som forældet. Hvis feltpolitikken ikke tillader handlingen, afvises den uden lagring. API'et opretter ingen ændringsplan og udfører ingen PrestaShop-skrivning.

## Gemmehandling i brugerfladen

Konfliktvisningen starter fortsat med den sikre standard **Behold eksisterende**. Brugeren kan ændre tilladte felter lokalt og gemmer først valgene med den eksplicitte handling **Gem konfliktvalg**.

Alle viste feltvalg gemmes, inklusive **Behold eksisterende**. Dermed dokumenterer auditsporet både valgte leverandørværdier og bevidst beskyttede eksisterende værdier. Hvert felt anvender et stabilt beslutnings-id under et genforsøg. Hvis et allerede gemt valg ændres, får den nye append-only beslutning et nyt id.

UI'et viser antal gemte og ikke-gemte feltvalg. En vellykket lagring er kun et auditspor: den godkender ikke en ændringsplan og ændrer ikke PrestaShop.
