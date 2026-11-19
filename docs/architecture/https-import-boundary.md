# Sikkerhedsgrænse for fremtidig HTTPS-filimport

## Status og afgrænsning

HTTPS-filimport er en prioriteret **Should**-funktion, men er ikke implementeret i MVP'en. Manuel CSV/XML-upload er den eneste aktive filkilde.

Funktionen må ikke implementeres som et almindeligt serverkald til en vilkårlig brugerleveret URL. Serveren vil ellers kunne misbruges til Server-Side Request Forgery (SSRF), adgang til interne tjenester, store downloads eller skjult omdirigering.

## Foreslået brugerflow

1. En administrator opretter eller ændrer en leverandørprofil med en godkendt HTTPS-kilde.
2. En medarbejder vælger profilen og starter hentningen eksplicit.
3. ProductSync viser domæne, forventet format og seneste resultat før hentningen.
4. Filen hentes til en afgrænset midlertidig buffer, valideres og sendes gennem samme kildekontrakt som manuel upload.
5. Hentning og preview starter aldrig automatisk en import, godkendelse eller PrestaShop-skrivning.

## URL-politik

En tilladt kilde skal opfylde alle følgende regler:

- Kun `https:` accepteres.
- URL'en skal være absolut og må ikke indeholde brugernavn eller password.
- Fragmenter fjernes; query-parametre må ikke bruges til permanente secrets.
- Porten skal være standardport 443, medmindre en administrator har godkendt en specifik alternativ port.
- Domænet skal være eksplicit registreret på leverandørprofilens allowlist.
- `localhost`, enkelt-label-hostnavne, `.local`, link-local, loopback, private netværk, multicast og andre ikke-offentlige adresser afvises.
- DNS-resultatet kontrolleres umiddelbart før forbindelsen. Alle returnerede IPv4- og IPv6-adresser skal være offentligt routbare.
- Der forbindes kun til den validerede adresse, så en ny DNS-opløsning ikke kan omgå kontrollen.

## Redirects

- Automatiske redirects er slået fra.
- Højst tre redirects kan følges eksplicit.
- Hvert redirect gennemgår hele URL-, domæne-, port- og IP-kontrollen igen.
- Redirect fra HTTPS til HTTP afvises.
- Credentials og følsomme headers videresendes ikke til et nyt domæne.

## Netværks- og ressourcelofter

- Forbindelses- og samlet timeout konfigureres særskilt; et foreløbigt loft er 5 sekunder for forbindelse og 15 sekunder samlet.
- Svaret må højst være 1 MB i MVP-lignende brug, svarende til manuel upload. Kontrollen håndhæves under streaming og må ikke stole på `Content-Length` alene.
- Højst ét aktivt henteforsøg pr. bruger/profil tillades ad gangen.
- Svar komprimeres kun inden for et separat loft for udpakket størrelse for at undgå kompressionsbomber.
- Rate limiting og samlet samtidighedsgrænse kræves ved flerbrugerdrift.

## Indhold og filtype

- Kun CSV og XML accepteres.
- Filformat bestemmes gennem en kombination af profilens forventning, sikkert `Content-Type`, filnavn og faktisk parserresultat; ingen enkelt indikator er autoritativ.
- HTML, scripts, binære filer og arkiver afvises.
- XML behandles uden eksterne entiteter, netværksopslag eller DTD-behandling.
- Det hentede indhold får samme parser-, struktur-, post- og feltvalidering som manuel upload.
- En formatfejl stopper kilden før match, plan og synkronisering.

## Autentifikation

Første sikre version bør foretrække en offentlig, svær at gætte leverandør-URL eller en serveropbevaret bearer credential. Hvis autentifikation er nødvendig:

- hemmeligheden må kun indtastes og ændres af en administrator,
- den opbevares i en secret store og ikke i profildokumentet eller auditøjebliksbilledet,
- den sendes kun til profilens godkendte domæne,
- den vises aldrig igen i UI, fejl, logs eller eksport,
- rotation og tilbagekaldelse skal være mulig uden at ændre mappingprofilens faglige version.

Basic Auth i URL'en, cookies fra brugerens browser og frit konfigurerbare requestheaders er ikke tilladt.

## Audit og fejl

Auditsporet gemmer:

- bruger og leverandørprofil,
- start- og sluttidspunkt,
- normaliseret domæne og sti uden credentials eller følsomme query-værdier,
- HTTP-statusklasse, byteantal, klassificeret resultat og filens kryptografiske hash,
- om indholdet gik videre til et skrivefrit preview.

Rå svar, credentials, komplette signed URLs og interne netværksdetaljer gemmes ikke. Brugeren får stabile kategorier som `SOURCE_NOT_ALLOWED`, `SOURCE_TIMEOUT`, `SOURCE_TOO_LARGE`, `SOURCE_AUTHENTICATION_FAILED` og `SOURCE_INVALID_FILE` med en sikker, handlingsorienteret tekst.

## Acceptkriterier før implementering kan aktiveres

- URL- og IP-politikken er dækket med tests for IPv4, IPv6, DNS rebinding og redirects.
- Timeout, streaminggrænse og komprimeret indhold er testet.
- Credentials kan ikke findes i svar, logs, profil, audit eller procesargumenter.
- Hentet CSV/XML giver samme normaliserede resultat som identisk manuel upload.
- Fejl kontakter ikke PrestaShop og opretter ingen ændringsplan.
- Funktionen er deaktiveret som standard, indtil alle kontroller er grønne.

## Begrundet fravalg i MVP'en

Manuel upload demonstrerer allerede det centrale flow fra kildevalidering til konfliktbehandling. HTTPS-import tilfører primært driftskomfort, men udvider angrebsfladen betydeligt. Funktionen er derfor bevidst udsat i stedet for at blive implementeret uden de nødvendige SSRF-, secret- og ressourcekontroller.

## Sikkerhedskilde

Grænsen følger OWASP Cheat Sheet Series' anbefalinger om at foretrække allowlisting af identificerede tjenester, deaktivere automatisk redirect, validere både domæne og den opløste destinationsadresse samt beskytte mod DNS-rebinding. Se [OWASP Server Side Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html), tilgået 19. november 2026.

