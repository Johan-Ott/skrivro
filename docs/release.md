# Första släppet: vad som är klart och vad Johan gör

## Klart i koden

- Alla desktopskärmar enligt den nya designen (toppfält, sidomeny, Innehåll, Publicera,
  Framsteg, Granska), på svenska och engelska. Mobilskärmarna hör till v2.
- Anteckningar i sorter, egna sorter, kopplingar och serier som delar anteckningar.
- Läsläge, dela och slå ihop scener, ordantal för markeringen.
- Släppbygget kompilerar (`npx tauri build --no-bundle`) och startar på introduktionen.
- Version 0.1.0 (`npm run version -- X.Y.Z` sätter den överallt).
- Signerade uppdateringar: appen frågar GitHub Releases vid start och var sjätte timme, hämtar en ny
  version i bakgrunden och installerar den när Skrivro stängs.
- `.github/workflows/release.yml`: ett nytt versionsnummer på `main` bygger och släpper versionen
  (se Släpp nedan). macOS väntar på Apple Developer-kontot i punkt 3.
- Typsnittens licenser ligger i `public/fonts/`; Om Skrivro nämner typsnitten och Typst.

## Johan gör, en gång

1. **GitHub-hemlighet:** repo → Settings → Secrets → Actions → `TAURI_SIGNING_PRIVATE_KEY` med
   innehållet i `~/.tauri/penna-updater.key`. Lösenordet är tomt. Säkerhetskopiera nyckelfilen.
2. **Repot publikt eller en egen adress för uppdateringar.** Appen läser
   `https://github.com/Johan-Ott/skrivro/releases/latest/download/latest.json`. Är repot privat
   når appen den inte; då behövs ett publikt repo bara för släpp, eller en annan adress i
   `tauri.conf.json` under `plugins.updater.endpoints`.
3. **Kodsignering**
   - Windows: Microsoft Store (sköter signeringen) eller ett eget certifikat. Utan det visar
     Windows "okänd utgivare" vid installation. Stegen för Store står i `docs/butiker.md`
     under Microsoft Store.
   - macOS: Apple Developer-konto (cirka 99 USD per år) för signering och notarisering. Lägg
     certifikatet som hemligheter i GitHub enligt tauri-action.
4. **Butiker:** pris och engångsköp, skärmdumpar, butikstext på svenska och engelska,
   integritetsetiketten "Data samlas inte in".
5. **Webbsida:** nedladdning, support-e-post och integritetspolicy (krävs av butikerna även när
   ingen data samlas in). När adressen och e-posten finns kan Om Skrivro länka till dem.
6. **Varumärkeskoll** av namnet Skrivro.

## Prova innan släppet, i det riktiga fönstret

- Stavning: skriv "speling kökbordet" i en scen. Rött bara under "speling" betyder att den
  svenska ordlistan används.
- Tryck-PDF: exportera exempelboken och öppna PDF:en.
- Uppdatering: GitHub provar en riktig uppdatering i Windows (`update` under Actions) när koden för
  den ändras.
- Påminnelsen: sätt den till en timme som har passerat en dag utan skrivande.
- Serie: lägg en bok i en ny serie med anteckningarna, öppna en andra bok i samma serie och se
  att namnen kopplas där också. Windows har svensk ordlista (sv-SE) på den här datorn.

## Släpp

1. Lägg nyheterna i en milstolpe med versionens nummer, som stängda issues med titeln
   "Svenska | English". De blir nyhetstexten. Utan dem stannar släppet innan något byggs.
2. Höj versionen i en pull request: `npm run version -- 1.0.3`.
3. Slå ihop den till `main`. **Det är släppet.** GitHub (`release` under Actions) bygger Windows,
   Android och Store-paketet, kontrollerna i `scripts/check-release.mjs` körs, och först när allt
   har lyckats publiceras versionen, taggen skapas och webbplatsen uppdateras. Misslyckas något
   ser ingen den nya versionen. Rätta felet och kör `release` igen under Actions.
4. Ladda upp Store-paketet i Partner Center (`docs/butiker.md`), annars blir de som har Skrivro
   från Microsoft Store kvar på sin version. Det ligger under Artifacts på samma körning.

Datorerna och telefonerna ser versionen från och med nu, vid start och var sjätte timme.

### Android-nyckeln som hemlighet

Steg 3 blir helt automatiskt när Skrivros Android-nyckel finns som två hemligheter på GitHub:
`SKRIVRO_ANDROID_KEY` (`~/.penna/penna-release.jks` i base64) och `SKRIVRO_ANDROID_KEY_PASSWORD`
(innehållet i `~/.penna/penna-release.pass`). Bygget stannar om nyckeln inte är samma som i de
APK:er som redan är ute, för då skulle telefonerna neka uppdateringen.

Utan hemligheterna blir släppet ett utkast. Bygg då APK:n på datorn med nyckeln, lägg den på
utkastet och publicera under Releases på GitHub:

```bash
npm run build:android
gh release upload v1.0.3 out/Skrivro.apk
```
