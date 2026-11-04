# Persistens af leverandørprofiler

En leverandørprofil gemmer de godkendte feltforbindelser og transformationer, så den samme leverandørstruktur kan genbruges uden ny opsætning ved hver import.

## Afgrænsning

Profilen er konfiguration, ikke importerede produktdata. Oprettelse eller ændring af en profil:

- starter ikke en import,
- opretter ikke en ændringsplan,
- skriver ikke til PrestaShop,
- gemmer ikke den valgte leverandørfils indhold.

## Datamodel

`supplier_mapping_profiles` indeholder profilens aktuelle version:

- stabilt profil-id og unikt, brugerrettet navn,
- kildeformat (`csv` eller `xml`) til filtrering og integritetskontrol,
- versionsnummer,
- det fulde validerede profildokument som JSON,
- oprettende og senest ændrende bruger,
- tidsstempler.

`supplier_mapping_profile_events` er et append-only auditspor. Hver oprettelse og ændring gemmer aktør, hændelsestype, profilversion, tidspunkt og et fuldt øjebliksbillede af profildokumentet.

## Integritetsregler

- Profilnavnet er unikt.
- Versioner starter ved 1 og stiger ved hver ændring.
- Kildeformatet i kolonnen skal stemme med profildokumentet.
- Brugere og profiler kan ikke slettes, hvis auditsporet refererer til dem.
- En senere repository-funktion skal opdatere den aktuelle profil og tilføje auditposten i samme transaktion.

## Repository

Repository-laget validerer både input og genindlæste JSON-dokumenter. Oprettelse gemmer profilversion 1 og en `created`-hændelse i samme transaktion. Opdatering kræver det forventede versionsnummer, øger versionen med én og gemmer en `updated`-hændelse i samme transaktion. Et forældet versionsnummer afvises, så to samtidige redigeringer ikke stille overskriver hinanden.

Repositoryet er verificeret mod lokal MySQL ved at oprette version 1, opdatere til version 2 og genindlæse begge auditøjebliksbilleder. Kontrollen udfører hverken produktimport eller PrestaShop-skrivning.
