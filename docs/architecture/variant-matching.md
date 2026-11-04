# Variantmatch

## Formål og afgrænsning

Matchmotoren forbinder hver normaliseret leverandørvariant med højst én eksisterende destinationsvariant. Den klassificerer kun matchgrundlaget og foretager ingen lagring, konfliktbehandling eller skrivning til PrestaShop.

Implementationen ligger i `apps/api/src/matching`. Den modtager et neutralt destinationsindeks med produkt-id, eventuelt variant-id, EAN og SKU. Dermed afhænger matchreglerne ikke af PrestaShops transportformat.

## PrestaShop-destinationsindeks

`apps/api/src/adapters/prestashop/match-target-index.ts` oversætter det sideinddelte PrestaShop-katalog til den neutrale destinationskontrakt:

- Et standardprodukt uden kombinationer bliver én destination med `variantId=null`.
- Et produkt med kombinationer giver én destination pr. kombination.
- Hovedproduktets EAN og reference medtages ikke som en ekstra variantdestination, når kombinationer findes.
- Produktnavn, læsbar variantlabel og aktiv-status bevares som visningskontekst.

Indlæsningen er read-only og har en eksplicit sikkerhedsgrænse for antal produkter. En side, som påstår at have flere resultater uden at returnere produkter, afvises for at forhindre et fastlåst paginationsforløb. PrestaShops tomme topniveau-array ved manglende kombinationer normaliseres specifikt til en tom liste; andre ukendte formater afvises fortsat.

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

## Manuel matchbeslutning

`apps/api/src/matching/manual-match-decision.ts` repræsenterer medarbejderens efterfølgende valg. Der findes tre handlinger:

- `select-existing`: vælg et eksisterende produkt og eventuelt en bestemt variant,
- `create-new`: send leverandørvarianten videre mod et kontrolleret oprettelsesflow,
- `ignore`: udelad varianten fra den aktuelle importkørsel.

Brugerkommandoen indeholder kun handling, destination og en valgfri note. Beslutnings-id, importkørsel, bruger-id og tidspunkt tilføjes og valideres separat af backenden. Klienten må dermed ikke selv angive, hvem der traf beslutningen, eller hvornår den blev truffet.

Beslutningen bevarer kandidatnøgle, kildevariant, kildepost og et uafhængigt øjebliksbillede af det automatiske matchresultat. Det gør det senere muligt at forklare både maskinens forslag og medarbejderens valg. Kontrakten kan også bruges til at tilsidesætte et tilsyneladende sikkert automatisk match efter manuel kontrol.

Den aktuelle brugerflade afprøver denne arbejdsgang skrivefrit. Den viser statusfiltre og lader medarbejderen vælge en eksisterende destination, `create-new` eller `ignore` for varianter uden sikkert automatisk match. Valgene ligger kun i browserens aktuelle tilstand og er derfor ikke gyldige auditbeslutninger. Destinationslisten er afgrænset til 200 poster i API-svaret.

## Persistensfundament

Migration `006_manual_match_decisions` etablerer en append-only tabel til den eksisterende beslutningskontrakt. Den bevarer medarbejder, tidspunkt, kildereferencer, handling, eventuel destination og hele det automatiske matchøjebliksbillede. Se `manual-match-decision-persistence.md`.

Databasestrukturen er endnu ikke koblet til brugerfladen. De aktuelle valg er derfor fortsat kun lokale og må ikke betragtes som gemte auditbeslutninger.

## Senere trin

Et repository skal gemme beslutningerne transaktionelt og idempotent. Derefter skal en sessionsbeskyttet API koble brugerfladens eksplicitte gemmehandling til auditsporet. Det effektive matchresultat skal efterfølgende være input til konfliktsammenligning; match og datakonflikt forbliver to forskellige beslutninger.
