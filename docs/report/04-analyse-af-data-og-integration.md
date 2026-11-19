# Kapitel 4 — Analyse af data og integration

## 4.1 Fra leverandørformat til kontrolleret ændring

ProductSync skal forbinde datakilder, der ikke deler samme struktur eller samme faglige betydning. En leverandør kan levere CSV med egne kolonnenavne eller XML med gentagne produktelementer, mens PrestaShop organiserer data som produkter, kombinationer og tilknyttede ressourcer. En direkte overførsel fra kildefelt til PrestaShop-felt ville derfor blande parsing, forretningsbetydning og ekstern skrivning i én operation. Det ville gøre fejl vanskelige at forklare og øge risikoen for, at en ukendt eller manglende værdi overskriver gyldige data.

Løsningen opdeler i stedet forløbet i modeller med forskellige ansvar: rå kildedata, normaliserede importdata, aktuelle destinationsdata, feltvise ændringsforslag og til sidst en godkendt ændringsplan. Hvert trin indsnævrer, hvad data må bruges til. At et felt kan læses og normaliseres betyder dermed ikke, at det kan anvendes til match, vælges som ændring eller skrives til PrestaShop.

Denne adskillelse er central for problemformuleringen. Pålideligheden styrkes, fordi transformationer og beslutninger kan kontrolleres særskilt. Eksisterende data beskyttes, fordi skriveadgangen er smallere end importmodellen. Brugeren understøttes, fordi systemet kan vise både kildens rå værdi, den fortolkede værdi og den aktuelle destination frem for blot at præsentere et samlet resultat.

## 4.2 Analyse af referencekataloget

Et konkret Centrano XML-katalog blev analyseret som referencecase. Originalfilen var cirka 3,1 MB og indeholdt 7.198 produkt- eller variantposter fordelt på 2.646 `group_id`-værdier. Feltet `model` var udfyldt og unikt for alle poster, mens 7.010 poster havde EAN og 188 manglede EAN. De tilstedeværende EAN-værdier var entydige og havde gyldigt kontrolciffer. Fundene understøtter en model, hvor `group_id` grupperer et hovedprodukt, mens `model` identificerer en variant og fungerer som fallback, når EAN mangler.

Kataloget viser samtidig, hvorfor en leverandørstruktur ikke bør blive systemets domænemodel. Felter som `group_id`, `model` og `in_stock` er kildespecifikke. Andre leverandører kan bruge andre navne, hierarkier og enheder. Variantoplysninger forekommer desuden ofte som tekst i produktnavnet, eksempelvis en farve og størrelse i parentes, uden særskilte attributfelter. En automatisk opsplitning ville kræve en dokumenteret leverandørregel; den kan ikke antages at være generelt gyldig.

Analysen afdækkede også semantiske usikkerheder. `in_stock` havde værdier fra 0 til 20 og en stor koncentration ved 20. Det kan indikere, at 20 betyder »20 eller flere«, men dette er ikke bekræftet af leverandøren. Tilsvarende er valuta, momsgrundlag og betydningen af `srp` og `suggested_offer` uafklaret. Produktbeskrivelser, billeder, brand og kategori findes ikke i den analyserede XML, selv om nogle oplysninger kan være synlige andre steder hos leverandøren.

De ukendte forhold omsættes ikke til skjulte standarder. Lager vises som leverandørinformation og ændrer ikke PrestaShop-lager. Prisfelter holdes adskilt, og en leverandørpris bliver ikke automatisk webshoppens salgspris. `group_id` anvendes som gruppering i den aktuelle import, men betragtes ikke som dokumenteret stabil identitet på tværs af feedversioner. Dermed bliver usikkerhed en eksplicit del af modellen frem for en implicit risiko i synkroniseringen.

## 4.3 Parsing, mapping og normalisering

CSV og XML kræver forskellige parsere, men føres derefter ind i samme normaliserede produktmodel. CSV-parseren håndterer blandt andet kolonneoverskrifter, komma eller semikolon og citerede værdier. XML-parseren anvender en valgt sti til gentagne poster og kan læse enkle underfelter og attributter. Mere komplekse XML-konstruktioner ligger uden for MVP'ens afgrænsning.

En leverandørprofil forbinder kildens felter med ProductSyncs neutrale felter. Profilen kan eksempelvis angive, at `model` skal blive variantens leverandør-SKU, eller at et prisfelt skal trimmes og fortolkes med dansk decimalkomma. Transformationerne er bevidst begrænsede og forklarlige, eksempelvis tom tekst til manglende værdi samt konvertering mellem kilogram og gram eller centimeter og millimeter. Vilkårlige scripts og skjulte formler er fravalgt, fordi de ville gøre resultatet vanskeligere at validere og revidere.

Hver normaliseret værdi kan knyttes til proveniens: kildepost, kildefelt, rå værdi og anvendt transformation. Proveniensen gør det muligt at forklare, hvorfor en værdi ser ud, som den gør, og at lokalisere fejl til den oprindelige fil. Hvis en genbrugt leverandørprofil forventer et felt, der ikke længere findes, vises dette som en strukturændring, som brugeren skal kontrollere. Systemet antager således ikke, at to filer fra samme leverandør altid har identisk struktur.

Den normaliserede model skelner mellem produktgruppe og variant. Produktgruppen kan indeholde ekstern gruppereference, hovedreference, navn og fælles produktdata. Hver variant kan indeholde SKU, EAN, variantnavn, attributter, mål, vægt, prisinformation og leverandørlager. Tekniske specifikationer repræsenteres fleksibelt som navn, værdi og eventuel enhed frem for en fast databasekolonne for enhver produktkategori.

Penge og mål kræver særlig præcision. Et pengebeløb skal efter normalisering bestå af en decimaltekst samt eksplicit valuta og momsgrundlag; en leverandørformateret tekststreng eller et binært decimaltal er ikke tilstrækkeligt. I det aktuelle lokale flow vises indkøbspris som DKK, men en generel skrivefunktion er udeladt, indtil valuta, moms og rabatgrundlag kan konfigureres sikkert. Mål normaliseres til navngivne enheder, men kun når kildens enhed er kendt.

## 4.4 Datakvalitet: manglende, ugyldig og nul

En central datakvalitetsregel er, at manglende værdi, ugyldig værdi og tallet nul ikke er det samme. En manglende værdi betyder, at kilden ikke leverede en anvendelig oplysning. En ugyldig værdi er leveret, men kan ikke fortolkes efter den valgte transformation. Nul kan være korrekt, men kan også være en placeholder eller en usandsynlig faglig værdi.

Referencekataloget illustrerer problemet. Alle poster har dimensionsfelter, men 750 vægte og 865 volumener er nul. Hvis nul automatisk blev behandlet som en gyldig erstatning, kunne en eksisterende positiv værdi gå tabt. Hvis nul omvendt automatisk blev omdannet til manglende, ville systemet skjule, hvad leverandøren faktisk sendte. ProductSync bevarer derfor nul og den rå kildeværdi, viser forskellen og anvender **Behold eksisterende** som sikker standard.

En manglende leverandørværdi skaber heller ikke et forslag om at rydde et eksisterende destinationsfelt. Uafhængige poster kan fortsætte, når fejlen ikke vedrører et obligatorisk felt for den aktuelle handling. Denne lokale fejlisolering gør det muligt at behandle en større fil uden enten at acceptere alle værdier ukritisk eller afvise hele filen på grund af én uafhængig feltfejl.

## 4.5 Match på variantniveau

Match udføres på variantniveau, fordi det er den enkelte variant eller PrestaShop-kombination, der bærer EAN og SKU. PrestaShop-data oversættes først til et neutralt destinationsindeks. Et produkt uden kombinationer giver én destination, mens et produkt med kombinationer giver én destination pr. kombination. Matchmotoren afhænger dermed ikke direkte af PrestaShops transportformat.

EAN behandles som tekst, så indledende nuller bevares, og accepteres kun som EAN-8 eller EAN-13 med gyldigt kontrolciffer. SKU behandles ligeledes som tekst og sammenlignes eksakt og case-sensitivt. Systemet foretager ikke skjult normalisering af tegnsætning eller store og små bogstaver, da en mere lempelig regel kan forbinde forskellige varer og derfor skal være eksplicit leverandørspecifik.

Matchrækkefølgen er:

1. Ét entydigt EAN-match giver et sikkert EAN-match.
2. Hvis EAN mangler, er ugyldig eller ikke findes, kan ét entydigt SKU-match give et sikkert SKU-match.
3. Hvis EAN og SKU peger på forskellige destinationer, er resultatet tvetydigt.
4. Hvis en identifikator findes på flere destinationer, er resultatet tvetydigt.
5. Hvis ingen nøgle giver én destination, er varianten uden match.

Et tvetydigt resultat indeholder kandidater, men systemet vælger ikke på brugerens vegne. Medarbejderen kan vælge en eksisterende destination, sende varianten videre mod kontrolleret oprettelse som ny eller ignorere den i den aktuelle import. Beslutningen gemmes med bruger, tidspunkt, kildevariant og et øjebliksbillede af det automatiske resultat. Senere valg tilføjes append-only, så auditsporet bevarer både tidligere forslag og den gældende beslutning.

Denne klassifikation adskiller produktidentitet fra datakonflikt. Først afgøres, hvilken destination leverandørvarianten vedrører. Derefter sammenlignes felterne. Uden denne rækkefølge kunne et korrekt feltvalg blive anvendt på det forkerte produkt.

## 4.6 Feltkonflikter og beskyttelsespolitik

Efter et sikkert eller manuelt bekræftet match sammenlignes normaliserede leverandørværdier med aktuelle PrestaShop-værdier. Alle forskelle har **Behold eksisterende** som standard. Hvis matchet stadig er uafklaret, er forskellen blokeret, og leverandørværdien kan ikke vælges.

Feltpolitikken klassificerer forskelle efter risiko og betydning. Tekniske data, mål og vægt kan vurderes og vælges. Beskrivelse og indkøbspris kræver særskilt eksplicit valg. Salgspris, kategori, eksisterende EAN og eksisterende billeder er beskyttede og kan ikke erstattes gennem det generelle flow. Leverandørlager er informativt og kan ikke vælges som PrestaShop-lagerændring. En manglende EAN kan foreslås efter et afklaret match, men en eksisterende EAN kan ikke overskrives.

En konfliktbeslutning valideres på serveren mod de tilladte handlinger. Klienten kan derfor ikke omgå et beskyttet eller informativt felt ved at sende en manipuleret kommando. Valget gemmes sammen med sammenligningens øjebliksbillede, den valgte værdi, bruger og tidspunkt. Både **Behold eksisterende** og **Brug leverandørværdi** indgår i auditsporet, fordi et bevidst fravalg også er en relevant beslutning.

Konfliktmodellen er bredere end udførelseslaget. MVP'en kan importere og sammenligne flere felter, men for eksisterende produkter er beskrivelse den eneste generelle feltændring med en fuld executor, friskhedskontrol og efterverifikation. Indkøbspris kan eksempelvis vises og vælges i en plan, men har ingen generel skriveexecutor, før prisgrundlaget er kendt. Denne asymmetri er tilsigtet: forståelse og beslutningsstøtte kan udvikles bredere, mens ekstern skriveadgang kun åbnes for operationer med afklaret semantik og særskilt sikkerhedsevidens.

## 4.7 Nye produkter som særskilt integrationsforløb

En variant uden destination kan indgå i en kontrolleret oprettelse, men oprettelse er ikke blot endnu en feltændring. Den kræver produktnavn, unik hovedreference og mindst én variant med unik SKU. Variantattributter skal kunne forbindes entydigt med eksisterende PrestaShop-egenskabsværdier. ProductSync opretter ikke automatisk globale egenskaber eller kategorier.

Nye produkter oprettes som restriktive kladder: de er inaktive, skjulte, ikke-bestilbare og uden synlig pris. Pris og lager efterverificeres som nul i det afgrænsede forløb. Den endelige faglige kontrol og aktivering foretages i PrestaShop. Oprettelse og almindelige feltændringer holdes i separate kørselstyper, fordi de har forskellige forudsætninger, fejltilstande og regler for genforsøg.

## 4.8 Delkonklusion

Analysen viser, at integrationens hovedproblem ikke alene er at læse to filformater, men at bevare betydning og usikkerhed gennem hele datakæden. Den normaliserede model fjerner afhængigheden af konkrete leverandørfelter, mens proveniens bevarer forklaringen tilbage til kilden. Variantmatch med EAN-prioritet og SKU-fallback giver et deterministisk grundlag uden at skjule tvetydighed. Feltpolitikken sikrer, at et match ikke automatisk bliver en ændring, og at beskyttede eller semantisk uafklarede data forbliver skrivefri.

Resultatet er en integrationsgrænse, hvor systemet kan forstå og vise flere data, end det har tilladelse til at ændre. Denne forskel mellem modelbredde og skrivebredde er et bevidst sikkerhedsvalg og danner grundlag for arkitekturen og det vertikale flow i de følgende kapitler.

## Kildegrundlag for kapitlet

Kapitlet bygger på analysen i `docs/research/centrano-catalog-analysis.md` samt `docs/architecture/normalized-product-model.md`, `data-quality-policy.md`, `variant-matching.md`, `field-conflict-policy.md` og `mvp-field-scope.md`. De åbne leverandørspørgsmål er samlet i `docs/report/open-clarifications.md`. Interne filhenvisninger skal omsættes til rapportens endelige kilde- og bilagsformat ved samling i uddannelsens skabelon.
