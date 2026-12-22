# ISKRA · 6.5

U GitHub repozitorijum je dodata arhiva `assets/animations/movement/UAL1.zip`. Oba FBX fajla su posle raspakivanja upoređena sa originalima. Povezivanje sa pokretima boraca ostaje za sledeću izmenu.

Rivalov potez ima najavu preko ekrana, boju, simbol, odbrojavanje i predlog odbrane. Hitac, Let i Oluja imaju zasebnu dugmad. Nasumičan sledeći specijal može da se isključi nezavisno od mešanja karata.

Produženo je vreme za unos kombinacija. Prikaz pokazuje trenutnu i narednu komandu. Popravljeni su unos smera neposredno pre udarca i registracija drugog palca. Za rafal su dozvoljeni razmaci do 390 ms.

U pregledaču su provereni prikazi 844 × 390 i 390 × 844, izbor specijala, promena posle aktiviranja, najava bloka i visokog hica i unos smera tokom oporavka. Preostaje provera na fizičkom telefonu i zasebnoj numeričkoj tastaturi.

## 6.4

Borci prenose težinu pri napadu, okreću kuk i oslonac pri šutu i postepeno podižu gard. Vrsta tehnike i visina projektila određuju reakciju, zvuk i varnice. Dodat je trzaj pri pariranju, kratak usporeni snimak posle jakog fizičkog pogotka i pad sa kolutom preko ramena i ustajanjem. Kamera prati razmak i ostavlja više mesta za pad. Domet, šteta, cene, komande i ključevi čuvanja profila ostali su isti.

U pregledaču je proveren slobodan trening sa Vukom i Lavom. Novi test impact.mjs pokriva reakcije oba heroja, oslonac, blok, pad, ustajanje i kadar pri odbacivanju na tri veličine ekrana. U po 120 simulacija na srednjoj težini pobedili su nasumični unos 0 puta, ponavljanje brzog 2 puta i strategija koja čita stanje borbe 106 puta. Medijane trajanja na satu arene iznose 46,5 s, 57,1 s i 45,7 s. Ostaju provere na fizičkom telefonu i numeričkoj tastaturi.

## 6.3

Po tri magije i specijala za oba heroja. Nove komande su tri brza dodira na žuto i punjenje talasa držanjem Bloka. Savet za kombo prati unos. Puni pogodak serije omamljuje rivala. U pravilima i na pauzi može da se uključi mešanje položaja karata.

Provere pokrivaju svih deset brojeva, alternativne oznake sa isključenim Num Lockom, sve žute karte posle iskoraka, pogodak i promašaj serije, trošak EP, otkazivanje talasa i izbegavanje oluje. Fizička tastatura i telefon ostaju za proveru na uređaju.

## 6.2

Tastatura podržava WASD i 1, 2, 3, 0 u oba reda brojeva, uz stare prečice. Kratak pritisak na A ili D daje iskorak, držanje pokreće hod. U pregledaču su provereni izbor heroja, S pa D za magiju, brzi udarac, držanje dvojke, blok i specijal.

## 6.1

Komande sad rade jednim prstom. Dva prevlačenja ↓ pa → daju magiju od nivoa 1, a držanje Jaki puni napad. Kombo može da počne izvan dometa. Pogoci, šteta i efekti prate stvarni kontakt. Animacije zavise od stanja borca. Dodato je 15 klipova, uključujući različite zamahe za vatru i led.

Provereno u pregledaču na 844 × 390. Led je pogodio sa distance, sačuvao kartu i smanjio zdravlje sa 330 na 316. Prevlačenje nagore sa karte Jaki pokrenulo je samo skok. Za proveru na fizičkom telefonu ostaju odziv dodira i brzina prikaza.

## V5 i V6

Polazna verzija je V4 (472ee01). V5 proširuje špilove, reakcije, ponašanje CPU-a, nastavke i trening. V6 zadržava originalne modele i dodaje detalje oklopa, šest CC0 animacija, promene garda i prenosa težine, tragove, scensku kameru i specijale. Podaci o napretku ostaju u pregledaču.

Provere obuhvataju 20 vođenih tehnika, duge serije oba heroja, rotaciju i cenu karata, kontre, prekid serije, smrznutog i podignutog protivnika, izbegavanje projektila, sparing i trajanje specijala. U pregledu su provereni špil i meč u okviru 390 × 844 i slobodan trening sa specijalom u okviru 844 × 390.

Na srednjoj težini programirana strategija sa uvidom u stanje duela dobila je 112 od 120 mečeva. Nasumični unos dobio je 0, ponavljanje brzog napada 2. Test ne meri reakcije igrača na fizičkom telefonu. Nisu testirane brzina rada na Androidu i igra sa dva stvarna palca.
