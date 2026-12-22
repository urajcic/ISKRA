# ISKRA

Za nastavak razvoja prvo pročitaj README.md i STATUS.md. Za paralelan rad koristi posebnu granu po zadatku sa aktuelnog main. Pre spajanja uporedi promene sa main.

Uređuj module u dist/game, dist/index.html i dist/style.css. Generisani dist/Iskra.html obnovi pomoću node scripts/portable.mjs nakon spajanja izmena. Sačuvaj postojeće ključeve profila i licence za resurse.

Posle npm ci pokreni node scripts/verify.mjs, node scripts/career.mjs, node scripts/cards.mjs, node scripts/combat.mjs i node scripts/balance.mjs. Pokreni i node scripts/inputs.mjs i node scripts/arsenal.mjs. Pri izmeni unosa proveri i prevlačenje sa dugmeta i drugi palac. GitHub i privatna objava igre imaju odvojene verzije.

## Objava svake završene izmene

Po završetku rada ažuriraj README.md i STATUS.md, pokreni sve navedene provere i node scripts/impact.mjs, pa obnovi prenosivu verziju pomoću node scripts/portable.mjs. Ako su provere prošle, napravi commit i push na main repozitorijuma urajcic/ISKRA bez force push-a. Proveri da GitHub main pokazuje na novi commit. Zatim objavi istu verziju na postojećem privatnom sajtu https://iskra-dvoboj-27.rakirajke.chatgpt.site bez promene dozvola i proveri status objave. Korisniku posebno potvrdi GitHub commit i privatnu objavu uz linkove. Ako neki korak nije uspeo, navedi koji i zašto.
