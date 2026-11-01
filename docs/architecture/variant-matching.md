# Variantmatch

## Formål og afgrænsning

Matchmotoren forbinder hver normaliseret leverandørvariant med højst én eksisterende destinationsvariant. Den klassificerer kun matchgrundlaget og foretager ingen lagring, konfliktbehandling eller skrivning til PrestaShop.

Implementationen ligger i `apps/api/src/matching`. Den modtager et neutralt destinationsindeks med produkt-id, eventuelt variant-id, EAN og SKU. Dermed afhænger matchreglerne ikke af PrestaShops transportformat.

## Sikker identifikatorbehandling

- EAN behandles som tekst og trimmes kun for ydre mellemrum.
- EAN-8 og EAN-13 accepteres, når værdien kun består af cifre og har gyldigt kontrolciffer.
- SKU behandles som tekst og trimmes kun for ydre mellemrum.
- Indledende nuller, tegnsætning og store/små bogstaver bevares.
- SKU sammenlignes eksakt og case-sensitivt. Mere lempelig leverandørspecifik normalisering kræver en senere eksplicit regel.
- Et ugyldigt EAN kan ikke bruges som matchnøgle. Valideringsårsagen bevares, selv hvis SKU giver et sikkert match.

## Prioritet og klassifikation

Match gennemføres selvstændigt for hver leverandørvariant:

1. Ét entydigt EAN-match klassificeres som `safe-ean`.
2. Hvis EAN mangler, er ugyldigt eller ikke findes, kan ét entydigt SKU-match klassificeres som `safe-sku`.
3. Hvis EAN og SKU peger på hver sin destination, klassificeres resultatet som `ambiguous`.
4. Hvis EAN eller SKU findes på flere destinationer, klassificeres resultatet som `ambiguous`.
5. Hvis ingen nøgle giver et entydigt resultat, klassificeres varianten som `unmatched`.

Et sikkert resultat indeholder den valgte destination. Et tvetydigt resultat indeholder alle fundne kandidater, men ingen valgt destination. En usikker variant arver aldrig en anden variants match.

## Senere trin

Manuelle valg, ignorering og markering til produktoprettelse implementeres som et særskilt lag med bruger-id, tidspunkt og audit. Matchresultatet skal derefter være input til konfliktsammenligning; match og datakonflikt forbliver to forskellige beslutninger.
