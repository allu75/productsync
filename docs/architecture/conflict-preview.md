# Skrivefri konfliktforhåndsvisning

Konfliktforhåndsvisningen forbinder tre eksisterende og adskilte grundlag:

1. den normaliserede leverandørvariant,
2. medarbejderens seneste gemte matchbeslutning,
3. et aktuelt, read-only snapshot af den valgte PrestaShop-destination.

Første afgrænsede version sammenligner EAN, indkøbspris og vægt. Leverandørens lagerstatus vises kun informativt. Decimaler normaliseres, så eksempelvis `249.9500` og `249.950000` ikke fejlagtigt bliver en konflikt.

`select-existing` kan give feltkonflikter efter den centrale feltpolitik. `create-new` sendes senere til et særskilt oprettelsesflow, mens `ignore` ikke behandles videre. Hvis den valgte destination ikke længere kan genlæses, blokeres elementet i stedet for at stole på det gamle matchøjebliksbillede.

Forhåndsvisningen gemmer ingen konfliktbeslutninger, opretter ingen ændringsplan og skriver ikke til PrestaShop.
