# ISKRA · Dvoboj

Igra za jednog igrača u Three.js, sa dva originalna borca na krovu Novog Beograda. Vuk ima 330 HP, a brži Gavran 288 HP. Meč traje do 90 sekundi na satu arene. Posle isteka vremena odlučuje procenat preostalog zdravlja. Kratka zaustavljanja na pogocima ne troše vreme na satu.

## Pokretanje

`dist` je statički sajt. Pokreni `python3 -m http.server 8080 --directory dist` ili otvori `dist/Iskra.html` za igranje bez mreže. Na početnom ekranu izaberi borca. Uputstvo i pet težina nalaze se pod znakom pitanja. Prenosivu verziju možeš preuzeti i iz tog menija.

## V4 · Karte i specijal

U duelu i slobodnom treningu menja se samo upotrebljena karta. Brzi rotira šut, direkt i metlu. Jaki rotira plamen ili ledeno koplje, bacanje, kroše i okret. Blok rotira gard od 1,12 s, kontru sa 4 dodatna poena štete i štit od 1,55 s. Drži za dužu odbranu. Posle 1,12 s držanja trošiš 1,3 EP u sekundi. Usmereni napad i označeni nastavak serije imaju prednost nad kartom.

Od prvog nivoa dodirni Specijal ili pritisni Q kad se napuni Iskra i borac je spreman. Vuk koristi Solarni prasak, Gavran Ledenu kometu. U slobodnom treningu punjenje je automatsko. Na početnoj udaljenosti koristi projektil ili priđi pre udarca.

## Kontrole

Prevuci prst bilo gde u borbi, uključujući i komande. Povuci i zadrži za hod, brzo povuci levo ili desno za iskorak. Drugi palac ostaje slobodan za napade. Nagli pokret nagore daje skok, nadole čučanj. Za ↑ Jaki prevuci nagore sa samog dugmeta Jaki ili prvo prevuci po areni pa dodirni Jaki u roku od 0,78 s (1,1 s u treningu). Za Vučji skok zatim dodirni Brzi posle svakog od prva dva pogotka. U duelu se serija otključava na nivou 5. Kod već započete serije prednost ima prikazana komanda.

| Potez | Dodir | Tastatura |
|---|---|---|
| Hod i iskorak | Povuci ili brzo prevuci | A/D ili strelice, dvaput za iskorak |
| Skok i čučanj | Gore ili dole | W/S |
| Brzi | Dodirni žutu kartu | J |
| Jaki | Dodirni ili drži crveno dugme, pa pusti | K |
| Blok | Dodirni ili drži štit | Razmak |
| Bacanje izbliza | Dok si u gardu dodirni Jaki | Razmak + K |
| Forma, završni napad, oslobađanje | Dugmad ispod trake kada se Iskra napuni | E, R, F |
| Pauza | Znak ispod sata | Esc |

Brzi prekida jaki, jaki probija blok, blok vraća kontru na brzi. Blok postavljen neposredno pre udarca daje jaču kontru. Na početku zamaha iskorakom možeš da zavaraš rivala. Kad padaš, zadrži blok za gard pri ustajanju.

## Energija i komboi

Počinješ sa 10 EP. Blok troši jedan poen, brzi dva, jaki tri, punjeni udarac četiri. Nastavak košta jedan poen, završni specijal četiri. Duže držanje garda troši energiju. Po sekundi se vraća 2 EP u mirovanju, 1,5 u hodu i 0,5 u napadu.

Sačekaj pogodak, prati osvetljenu komandu i traku vremena. Vuk počinje sa Brzi, Brzi, Jaki, a Gavran sa Brzi, Jaki, Brzi. Posle trećeg pogotka brzo povuci napred da vratiš 1 EP, pa poveži Brzi, Jaki, Brzi, Brzi i Jaki. Ako nemaš dovoljno energije, prekini ili sačekaj obnovu. Uspešan blok brzog udarca ili proboj garda nude drugačije nastavke.

Trening ima deset vođenih vežbi po heroju, dugu seriju i slobodnu vežbu sa punom Iskrom. Sve tehnike su dostupne bez trošenja energije i bez XP nagrada.

## Moj heroj

Svaki profil zasebno pamti pobede, broj mečeva, najbolji niz, nivo, poene i savladane kombinacije u localStorage tog pregledača. Različite adrese, pregledači i lokalne kopije imaju odvojene podatke. Ako je čuvanje blokirano, napredak traje samo u otvorenoj stranici. Brisanje podataka sajta briše i napredak.

Završen duel daje 25 XP, pobeda još 50, do pet pariranja po 5, do pet specijala po 10, savršena pobeda još 100, pobeda na Teško ili Majstor još 30 i prvo izvođenje svake kombinacije 50. Nivoi daju po dva atributa i svaki treći nivo jedan talenat. Vrati poene oslobađa samo izabranu grupu za novu raspodelu.

Sedam dodatnih tehnika otključava se na nivoima 3, 5, 8, 12, 16, 25 i 30. Rang pojedine serije raste posle 20, 50, 100 i 200 uspešnih primena u duelima. Posle 100 možeš direktno da nastaviš prvi kombo bez iskoraka. Posle 200 izaberi dodatnu elementarnu štetu, lansiranje ili jači proboj.

Iskra se puni razmenom pogodaka i pariranjem. Pun merač možeš potrošiti na oslobađanje tokom protivničke serije. Od nivoa 20 možeš izabrati formu na 12 sekundi, od 50 završni napad. Na nivou 40 u profilu je dostupan drugi stav koji pojačava specijale na račun običnih napada.

## Razvoj

- `dist/game/rules.js` vodi duel u koracima od 1/120 s, a `dist/game/progress.js` računa nivoe i nagrade.
- `dist/game/gestures.js` upravlja dodirima. `armor.js` i `arena.js` pokreću 3D modele i scenu.
- Licenca i izvor četiri animacije su u `dist/ANIMATIONS.txt`. Podaci su već uključeni. Za obnovu koristi `node scripts/retarget.mjs putanja/do/GLB` nad raspakovanim CC0 izdanjem v1.0.
- Posle `npm ci` pokreni `node scripts/verify.mjs`, `node scripts/career.mjs`, `node scripts/cards.mjs` i `node scripts/balance.mjs`. Poslednja provera upoređuje tri programirane strategije kroz po 120 duela na srednjoj težini. Strategija sa preciznim tajmingom vidi stanje borbe. Ovi rezultati ne procenjuju uspeh ljudskih igrača.
- Posle svake izmene obnovi lokalno izdanje komandom `node scripts/portable.mjs`.
