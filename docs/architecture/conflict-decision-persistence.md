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

Dette lag er kun fundamentet for auditsporet. En senere sessionsbeskyttet API skal genopbygge det autoritative konfliktgrundlag på serveren, før den må kalde repositoryet.
