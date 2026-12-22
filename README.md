# ISKRA · Dvoboj

Igra za jednog igrača u Three.js, sa dva originalna borca na krovu Novog Beograda. Vuk ima 330 HP, a brži Gavran 288 HP. Meč traje do 90 sekundi na satu arene. Posle isteka vremena odlučuje procenat preostalog zdravlja. Kratka zaustavljanja na pogocima ne troše vreme na satu.

## Pokretanje

`dist` je statički sajt. Pokreni `python3 -m http.server 8080 --directory dist` ili otvori `dist/Iskra.html` za igranje bez mreže. Na početnom ekranu izaberi borca. Uputstvo i pet težina nalaze se pod znakom pitanja. Prenosivu verziju možeš preuzeti i iz tog menija.

## V5 i V6 · Špil i borba

U meniju **Moj heroj → Špil** vidiš 12 karata svog heroja, njihove cene i efekte. U borbi tri dugmeta menjaju karte nezavisno. Broj na karti pokazuje cenu u EP. Iznad nje je najava naredne karte i njene osnovne cene. Usmereni napad, punjenje ili označeni nastavak serije imaju prednost. Vođene vežbe koriste fiksne komande.

- Počni sa distance. Preskoči niski projektil, čučni ispod visokog. Na treningu dodiruj **Rival** za mirovanje, brzi napad, niski ili visoki projektil.
- Pokušaj iz blizine da pogodiš Metlom. Dodirni tirkizno označeni Jaki za lansiranje, zatim Brzi dok je protivnik u vazduhu. Ako Gavran zaledi protivnika u blizini, može da razbije led jakim udarcem. Svaki od ovih nastavaka košta 2 EP u duelu.
- Gard traje 1,12 s, Kontra vraća 4 dodatna poena štete, Štit traje 1,55 s. Četvrta odbrana Vuku daje 12% Iskre, a Gavranu 2 EP pri uspešnoj kontri. Posle 1,12 s držanja blok troši 1,3 EP u sekundi.
- Kada primaš udarce, za 50% Iskre možeš prekinuti seriju. Na 100% dodirni Specijal ili pritisni Q za izabrani specijal. Slobodni trening automatski vraća Iskru.
- CPU prati kategorije poslednjih osam poteza u jednom meču. Na višim težinama češće odgovara na navike, ali može i da pogreši.

## 6.5 · Najava napada i kombinacije

Kada se ivice ekrana oboje, pogledaj simbol i odgovor uz odbrojavanje. Žuto označava brzi napad koji možeš da blokiraš. Crveno najavljuje jaki udarac koji prekidaš brzim. Belo označava blok koji probijaš jakim. Prsten prati projektil do pogotka. U slobodnom treningu izaberi **Rival → Blok** za vežbu probijanja garda.

Prati oznake **SAD** i **SLEDEĆE**. Za dugme imaš osnovnih 0,95 s, a za smer 1,2 s. U treningu imaš 70% više vremena. Svaku strelicu unesi kao zaseban potez prstom ili kratak pritisak na odgovarajuću strelicu ili WASD. Za usmereni napad možeš pritisnuti udarac i dok otpuštaš smer.

## 6.4 · Pokret i pogodak

Priđi u slobodnom treningu i isprobaj Šut, Direkt, Metlu i Koleno sa Vukom. Prati oslonac na zadnjoj nozi i reakciju na pogodak. Drži Jaki pa pusti za punjeni udarac laktom. Brojem 6 obori rivala sa distance. Kad te protivnik obori, zadrži Blok tokom ustajanja.

Kamera prati razmak i širi kadar pri padu. Jak fizički pogodak u duelu ili slobodnom treningu nakratko usporava vreme. Promašaj ne usporava borbu. Odvojeni zvuci prate kacigu, trup, noge, pad na pod, vatru i led.

## Kontrole od verzije 6.3

Na telefonu dodirni naziv magije iznad komande za kretanje da promeniš njen tip. Bacaš je sa ↓ pa →. Dodirni **Hitac**, **Let** ili **Oluja** za izbor specijala. Na 100% isti dodir odmah pokreće taj potez. Opcija **Nasumičan sledeći specijal** podrazumevano bira početni specijal i sledeći posle upotrebe. Isključi je u pravilima ili na pauzi ako želiš da zadržiš svoj izbor.

| Broj | Potez | Efekat |
|---|---|---|
| 1 × 3 | Gromoviti ili Ledeni rafal | Tri pritiska sa najviše 390 ms razmaka. Celi niz omamljuje na 0,94 s. |
| Drži 3 | Vatreni ili ledeni talas | Puni se 1,2 s u gardu. Pusti na znak PUSTI. Košta još 3 EP posle cene garda. |
| 4 | Vatrena kugla ili Ledena strela | Pali ili zamrzava, 3 EP |
| 5 | Žar ili Inje | Brz projektil koji usporava, 2 EP |
| 6 | Lava ili Glečer | Nizak talas koji obara, 4 EP |
| 7 | Solarni prasak ili Ledena kometa | Veliki projektil |
| 8 | Vučji grom ili Pad gavrana | Leteći udarac koji izbacuje rivala u vazduh |
| 9 | Kiša meteora ili Ledena oluja | Obeležava mesto udara. Iskoči iz kruga da izbegneš napad. |
| 0 | Izabrani specijal | Aktivira ga na 100% Iskre |

Tasteri 4–6 odmah bacaju odabranu magiju kada imaš dovoljno EP. Tasteri 7–9 biraju specijal i odmah ga aktiviraju ako je spreman. Rade oba dela tastature. Tokom borbe prati istaknuti korak kombinacije. Iskra se od nanete i primljene štete puni približno 60% brže.

U pravilima ili na pauzi uključi **Nasumičan raspored karata** ako želiš promenu mesta posle akcije. Podrazumevano je isključen. Tasteri i boje ostaju isti. Karte miruju dok traje dodir, punjenje ili aktivna kombinacija.

## Ostale kontrole

Svaka strelica je jedno prevlačenje bilo gde, čak i sa karte. Pusti prst pre naredne komande. Za Vučji skok prevuci nagore pa dodirni Jaki, Brzi, Brzi. U duelu se ova tehnika otključava na nivou 5.

U duelu i slobodnom treningu prevuci dole pa desno u roku od 0,9 s (1,1 s u treningu). Magija ne menja kartu. Nizak projektil se preskače, ispod visokog se čuči.

Kratak dodir na Jaki koristi kartu. Posle 0,22 s držanja počinje punjenje, a na 1,1 s dostiže 100%. Pusti za udarac od 20 do 30 osnovne štete za 4 EP. Možeš da otkažeš punjenje prevlačenjem. Primljen udarac ga prekida.

| Potez | Dodir | Tastatura |
|---|---|---|
| Hod i iskorak | Povuci ili brzo prevuci | Drži A/D za hod, pritisni kratko za iskorak ili koristi ← i → |
| Skok i čučanj | Gore ili dole | W/S |
| Brzi | Dodirni žutu kartu | 1 ili J |
| Jaki | Dodirni ili drži crveno dugme, pa pusti | 2 ili K, drži za punjenje |
| Blok | Dodirni ili drži štit | 3 ili Razmak |
| Bacanje izbliza | Dodirni Blok pa Jaki | 3 pa 2 ili Razmak pa K |
| Magija | ↓ pa → | S pa D |
| Specijal | Specijal na 100% | 0 ili Q |
| Forma, završni napad, oslobađanje | Dugmad ispod trake kada se Iskra napuni | E, R, F |
| Pauza | Znak ispod sata | Esc |

Brojevi rade i na numeričkom delu tastature. Za Vučji skok pritisni W, 2, 1, 1 redom.

Brzi prekida jaki, jaki probija blok, blok vraća kontru na brzi. Blok postavljen neposredno pre udarca daje jaču kontru. Na početku zamaha iskorakom možeš da zavaraš rivala. Kad padaš, zadrži blok za gard pri ustajanju.

## Energija i komboi

Počinješ sa 10 EP. Karte koštaju od 1 do 4 EP. Usmereni brzi troši 2, usmereni jaki 3, punjeni udarac 4. Nastavak košta jedan poen, završni specijal četiri. Duže držanje garda troši energiju. Po sekundi se vraća 2 EP u mirovanju, 1,5 u hodu i 0,5 u napadu.

Tokom zamaha možeš uneti sledeće dve komande. Niz se nastavlja i ako promašiš. Samo pogodak donosi štetu i omogućava nastavke poput loma leda. Vuk počinje sa Brzi, Brzi, Jaki, a Gavran sa Brzi, Jaki, Brzi. Posle trećeg poteza brzo povuci napred da vratiš 1 EP, pa poveži Brzi, Jaki, Brzi, Brzi i Jaki. Ako nemaš dovoljno energije, prekini ili sačekaj obnovu. Blok ili Jaki otvaraju druge nizove i bez kontakta.

Trening ima deset vođenih vežbi po heroju, dugu seriju i slobodnu vežbu sa punom Iskrom. Sve tehnike su dostupne bez trošenja energije i bez XP nagrada.

## Moj heroj

Svaki profil zasebno pamti pobede, broj mečeva, najbolji niz, nivo, poene i savladane kombinacije u localStorage tog pregledača. Različite adrese, pregledači i lokalne kopije imaju odvojene podatke. Ako je čuvanje blokirano, napredak traje samo u otvorenoj stranici. Brisanje podataka sajta briše i napredak.

Završen duel daje 25 XP, pobeda još 50, do pet pariranja po 5, do pet specijala po 10, savršena pobeda još 100, pobeda na Teško ili Majstor još 30 i prvo izvođenje svake kombinacije 50. Nivoi daju po dva atributa i svaki treći nivo jedan talenat. Vrati poene oslobađa samo izabranu grupu za novu raspodelu.

Sedam dodatnih tehnika otključava se na nivoima 3, 5, 8, 12, 16, 25 i 30. Rang pojedine serije raste posle 20, 50, 100 i 200 uspešnih primena u duelima. Posle 100 možeš direktno da nastaviš prvi kombo bez iskoraka. Posle 200 izaberi dodatnu elementarnu štetu, lansiranje ili jači proboj.

Iskra se puni razmenom pogodaka i pariranjem. Polovinu merača možeš potrošiti na oslobađanje tokom protivničke serije. Od nivoa 20 možeš izabrati formu na 12 sekundi, od 50 završni napad. Na nivou 40 u profilu je dostupan drugi stav koji pojačava specijale na račun običnih napada.

## Izvorne animacije kretanja

[UAL1.zip](assets/animations/movement/UAL1.zip) sadrži originalne fajlove `UAL1_Standard.fbx` i `UAL1_Standard_RM.fbx`. Svaki ima 43 animaciona zapisa, uključujući čučanj, trčanje, skok, doskok i reakcije na pogodak. Raspakuj arhivu lokalno za pregled u 3D editoru. Igra ove fajlove još ne učitava.

## Razvoj

- `dist/game/rules.js` vodi duel u koracima od 1/120 s, a `dist/game/progress.js` računa nivoe i nagrade.
- `dist/game/gestures.js` upravlja dodirima. `armor.js` i `arena.js` pokreću 3D modele i scenu.
- Izvori 25 animacija su u `dist/ANIMATIONS.txt`. Za obnovu pokreni `node scripts/retarget.mjs putanja/do/GLB putanja/do/clips`. Prvi folder je izdanje v1.0, drugi sadrži pojedinačne GLB datoteke iz KinemIQ kataloga navedene u `extra`.
- Posle `npm ci` pokreni `node scripts/verify.mjs`, `node scripts/career.mjs`, `node scripts/cards.mjs`, `node scripts/combat.mjs` i `node scripts/balance.mjs`. Poslednja provera upoređuje tri programirane strategije kroz po 120 duela na srednjoj težini. Strategija sa preciznim tajmingom vidi stanje borbe. Ovi rezultati ne procenjuju uspeh ljudskih igrača.
- Posle svake izmene obnovi lokalno izdanje komandom `node scripts/portable.mjs`.

Komande i punjenje proverava `node scripts/inputs.mjs`.

Magije, specijale, rafal, talase i numeričku tastaturu proverava `node scripts/arsenal.mjs`.

Pokreni i `node scripts/impact.mjs` za proveru reakcija, pada, garda, kamere i usporavanja.
