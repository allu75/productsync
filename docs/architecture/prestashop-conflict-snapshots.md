# Aktuelle PrestaShop-snapshots til konflikter

Konfliktforhåndsvisningen må ikke bruge det gamle matchøjebliksbillede som aktuelle produktdata. Adapteren genlæser derfor kun de destinationer, medarbejderen faktisk har valgt, og returnerer EAN, indkøbspris og vægt i den fælles konfliktkontrakt.

## Regler

- Højst 200 destinationer genlæses i én afgrænset operation.
- Produkt- og variant-id'er valideres, og en variant skal tilhøre det valgte produkt.
- Et standardprodukt bruger produktets `ean13`, `wholesale_price` og `weight`.
- En variant bruger kombinationens egen `ean13` og `wholesale_price`.
- En variants endelige vægt er produktets grundvægt plus kombinationens vægttillæg.
- PrestaShops konfigurerede vægtenhed skal angives eksplicit som `kg` eller `g`; adapteren gætter ikke.
- Manglende, ugyldige eller uoverensstemmende svar afvises, så en ufuldstændig sammenligning ikke kan se gyldig ud.

Funktionen er rent læsende. Den gemmer ingen konfliktbeslutning, opretter ingen ændringsplan og skriver ikke til PrestaShop.
