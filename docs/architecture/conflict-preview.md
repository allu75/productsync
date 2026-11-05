# Skrivefri konfliktforhåndsvisning

Konfliktforhåndsvisningen forbinder tre eksisterende og adskilte grundlag:

1. den normaliserede leverandørvariant,
2. medarbejderens seneste gemte matchbeslutning,
3. et aktuelt, read-only snapshot af den valgte PrestaShop-destination.

Første afgrænsede version sammenligner EAN, indkøbspris og vægt. Leverandørens lagerstatus vises kun informativt. Decimaler normaliseres, så eksempelvis `249.9500` og `249.950000` ikke fejlagtigt bliver en konflikt.

`select-existing` kan give feltkonflikter efter den centrale feltpolitik. `create-new` sendes senere til et særskilt oprettelsesflow, mens `ignore` ikke behandles videre. Hvis den valgte destination ikke længere kan genlæses, blokeres elementet i stedet for at stole på det gamle matchøjebliksbillede.

Forhåndsvisningen gemmer ingen konfliktbeslutninger, opretter ingen ændringsplan og skriver ikke til PrestaShop.

## Beskyttet API-grænse

`POST /api/import/conflict-preview` modtager importreferencen samt samme afgrænsede fil- og feltforbindelser som den tidligere forhåndsvisning. Serveren parser filen igen og genopbygger kandidaterne; browseren kan derfor ikke levere egne normaliserede produkter eller aktuelle PrestaShop-værdier.

Serveren henter derefter kun den validerede brugers seneste matchvalg for importreferencen. Valgte eksisterende destinationer deduplikeres og genlæses fra PrestaShop, før konfliktmotoren sammenligner felterne. Hvis filen, forbindelserne eller de gemte valg ikke længere passer sammen, returneres et forældet konfliktgrundlag i stedet for en delvis eller usikker sammenligning.

Vægtenheden konfigureres med `PRESTASHOP_WEIGHT_UNIT=kg` eller `PRESTASHOP_WEIGHT_UNIT=g`. Dermed er omregningen synlig i installationen og ikke et skjult butiksspecifikt gæt.

## Brugerflade

Knappen **Vis datakonflikter** bliver først tilgængelig, når alle aktuelle matchvalg er gemt. Brugeren starter dermed selv den autoritative genlæsning og kan se, om en variant sammenlignes med en eksisterende destination, skal oprettes som ny, ignoreres eller er blokeret af en manglende destination.

For eksisterende destinationer vises PrestaShops aktuelle værdi ved siden af leverandørværdien, konfliktvurderingen og den sikre standard **Behold eksisterende**. Opsummeringen viser antal sammenligninger, felter der kræver vurdering og blokerede forhold. Trinnet indeholder endnu ingen gemte feltvalg eller godkendelseshandling og gentager derfor tydeligt, at PrestaShop ikke ændres.

Feltvalgene starter lokalt i browseren. **Brug leverandørværdi** vises kun, når serverens `allowedActions` tillader handlingen; beskyttede og informative felter forbliver låst til **Behold eksisterende**. Antallet af midlertidige leverandørvalg vises samlet, og alle valg nulstilles ved en ny autoritativ konfliktkontrol. Der er fortsat ingen lagring, godkendelse eller skrivning i dette trin.
