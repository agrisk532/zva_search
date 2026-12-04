# Zāļu meklētājs — darba fāzes

Pacienta meklētājs: viens lauks, tikai pieejamās zāles, īsa tabula. Pieejamību nolasa no `https://dati.zva.gov.lv/zalu-registrs/export/zr-prd-status.json`, nosaukumu un cenu pievieno no `HumanProducts.json`.

Četri moduļi. Fāzes iet to atkarību secībā: 1 → 2 → 3 → 4 → 5. Nākamā fāze sākas, kad iepriekšējās pārbaudes kritēriji ir izpildīti. Vienībtestus palaiž ar `node --test`. Pārlūka pārbaudi dara tikai 5. fāzē.

## Moduļi

### `data`

- Atbildība: savienot ZVA produktu statusu ar zāļu sarakstu un atdot rindas pacienta laukos. Vielu sarakstu sadalīt, cenu pārvērst skaitlī.
- Faili: `src/data.js`
- Atkarības: nav. Ieeja ir statusa un produktu masīvi.
- Testi: `tests/data.test.js`

### `query`

- Atbildība: meklēt nosaukumā un vielās, vienādot reģistru un latviešu diakritiskās zīmes, prasīt visus vārdus, atlasīt pieejamās rindas un kārtot pēc nosaukuma.
- Faili: `src/query.js`
- Atkarības: `data` rindas forma. CSV nelasa.
- Testi: `tests/query.test.js`

### `render`

- Atbildība: no atrastajām rindām uzbūvēt rezultāta HTML — tabulu, cenu, ZVA saiti, nepieejamības atzīmi, tirdzniecības piezīmi, atrasto skaitu, tukšo paziņojumu un cenas piezīmi.
- Faili: `src/render.js`
- Atkarības: `query` rezultāts (rindu saraksts). Pārlūka notikumus nepiesaista.
- Testi: `tests/render.test.js`

### `lapa`

- Atbildība: viena latviešu lapa, kas ielādē sagatavoto sarakstu, savieno `data` → `query` → `render` un tur meklēšanas lauku un slēdzi.
- Faili: `index.html`, `src/main.js`, `src/styles.css`, `README.md`
- Atkarības: `data`, `query`, `render`
- Testi: 5. fāzes pārbaude pārlūkā. Atsevišķa vienībtestu faila nav.

Atsevišķi neizdala filtru, diakritikas, cenu vai tulkojumu moduli. Tie paliek `query` un `render` iekšienē. Servera un konta moduļa nav.

## Fāze 1 — `data`

- [x] Aprakstīt un atdot tikai pacienta laukus
  - Rezultāts: `src/data.js` katrai rindai atdod `med_name`, `med_name_short`, `med_name_orig`, `substances`, `med_form`, `med_dosage`, `price_min`, `price_max`, `stock_status`, `med_status`, `mah_status`, `info_url`.
  - Pārbaudes kritēriji: `tests/data.test.js` pārbauda, ka rezultāta objekta atslēgas ir tieši šīs; ATĶ, reģistrācijas numurs, ražotājs, KZS kods un izsniegšanas kārtība objektā nav. `node --test tests/data.test.js` beidzas bez kļūdas. (pārbaude sekmīga)

- [x] Nolasīt semikola CSV, vielas un cenas
  - Rezultāts: parsētājs saprot pēdiņas, vielas iekšā ar semikolu sadala masīvā, cenu atstarpes noņem un vērtību pārvērš skaitlī, tukšu `info_url` atdod kā tukšu virkni.
  - Pārbaudes kritēriji: tests ar rindas fragmentu `Abacavirum;Lamivudinum` atdod divas vielas; `"42.81 "` kļūst par `42.81`; mākslīgi tukša `info_url` paliek `""`. Reālajā failā tukšu saišu skaits ir 0, to tests apliecina atsevišķi. (pārbaude sekmīga)

- [x] Saskaitīt pieejamības kodus
  - Rezultāts: pieejama rinda ir `stock_status = 1` un `med_status = 1`. `mah_status` paliek datos un filtru neveido.
  - Pārbaudes kritēriji: tests pret `zr-search-export.csv` saskaita 1827 rindas un 1515 pieejamās; vismaz viena rinda ar `stock_status = 0` (reģ. nr. 21-0091) pieejamo kopā nav; rinda 22-0205 ar `mah_status = 2` pieejamo kopā ir. (pārbaude sekmīga)

## Fāze 2 — `query`

- [x] Meklēt nosaukumā un vielā
  - Rezultāts: `src/query.js` salīdzina vaicājumu ar `med_name`, `med_name_short`, `med_name_orig` un katru `substances` elementu.
  - Pārbaudes kritēriji: `tests/query.test.js` — «Abilify» atrod vienu rindu; «Lamivudin» atrod 11 rindas ar vielu `Lamivudinum`; vaicājums, kas ir tikai ATĶ kods vai ražotāja fragments un nav nosaukumā vai vielā, atdod tukšu sarakstu. (pārbaude sekmīga)

- [x] Ignorēt reģistru un latviešu diakritiskās zīmes
  - Rezultāts: salīdzinājums vienādo lielos un mazos burtus un pārus ā/a, ē/e, ī/i, ū/u, č/c, š/s, ž/z, ģ/g, ķ/k, ļ/l, ņ/n.
  - Pārbaudes kritēriji: tests «zales», «ZĀLES» un «zāles» atdod vienādu rindu kopu. (pārbaude sekmīga)

- [x] Prasīt visus vārdus
  - Rezultāts: ar atstarpi atdalīti vārdi katrs jāatrod kādā meklēšanas laukā, arī dažādos laukos.
  - Pārbaudes kritēriji: «abacavir tabletes» atrod rindas, kur vielā ir abakavīrs un nosaukumā ir tabletes; «abacavir ibuprofēns» atdod tukšu sarakstu. (pārbaude sekmīga)

- [x] Atlasīt pieejamās un kārtot
  - Rezultāts: tukšs vaicājums ar izslēgtu nepieejamo slēdzi atdod 1515 rindas, sakārtotas pēc `med_name`. Slēdzis ir funkcijas parametrs, nevis lapas elements.
  - Pārbaudes kritēriji: pirmā rinda ir «Abacavir/Lamivudine Accord 600 mg/300 mg apvalkotās tabletes», pēdējā ir «Zykalor 15 mg tabletes»; 21-0091 šajā sarakstā nav; tas pats vaicājums ar ieslēgtu slēdzi 21-0091 iekļauj. (pārbaude sekmīga)

## Fāze 3 — `render`

- [x] Uzzīmēt rezultātu tabulu
  - Rezultāts: `src/render.js` atdod tabulas HTML ar kolonnām nosaukums, viela, forma, deva, cena un «Sīkāk».
  - Pārbaudes kritēriji: `tests/render.test.js` pārbauda virsrakstus un vienu datu rindu; «Sīkāk» rāda CSV laukus; HTML nav saites uz `zva.gov.lv`. (pārbaude sekmīga)

- [x] Vienādot vienādo cenu
  - Rezultāts: vienādas `price_min` un `price_max` šūnā ir viena cena ar «eiro»; atšķirīgas cenas ir intervāls.
  - Pārbaudes kritēriji: tests ar 42.81 un 42.81 satur «42.81» vienu reizi un vārdu «eiro»; tests ar Agen cenām 2.62 un 4.7 satur abus skaitļus. (pārbaude sekmīga)

- [x] Pievienot skaitu, tukšo stāvokli un piezīmes
  - Rezultāts: virs tabulas ir atrasto skaits. Tukšs saraksts rāda tekstu, ka šajā kompensējamo zāļu sarakstā nav atbilstības, un aicinājumu pārbaudīt rakstību, bez tabulas rindām. Cenas piezīme ir vienmēr: cena ir reģistra cena, nevis pacienta līdzmaksājums pēc kompensācijas. `mah_status` cits kā `1` dod piezīmi pie nosaukuma. Nepieejama rinda saņem atzīmi.
  - Pārbaudes kritēriji: tukšam sarakstam HTML ir paziņojums un cenas piezīme, un tajā nav `<td>`; sarakstam ar vienu rindu skaits ir 1; `mah_status = 2` rāda piezīmi, `mah_status = 1` to nerāda; rinda ar `stock_status = 0` satur nepieejamības atzīmi. (pārbaude sekmīga)

## Fāze 4 — `lapa`

- [x] Izveidot vienu latviešu valodas lapu
  - Rezultāts: `index.html` ar virsrakstu, vienu meklēšanas lauku, slēdzi «Rādīt arī nepieejamās» un tukšu rezultātu apgabalu. `src/main.js` piesaista notikumus un izsauc trīs moduļus.
  - Pārbaudes kritēriji: lapas avotā ir viens meklēšanas `<input>` un nav paroles lauka, konta formas un `action` uz serveri. Slēdzis sākumā ir izslēgts. (pārbaude sekmīga)

- [x] Ielādēt `zr-search-export.csv`
  - Rezultāts: `src/main.js` ielādē failu, padod tekstu `data` modulim un līdz ielādes beigām meklēšanas lauku tur neaktīvu.
  - Pārbaudes kritēriji: pēc sekmīgas ielādes `data` skaits ir 1827, un tas sakrīt ar 1. fāzes testu; ielādes kļūdas zars ieraksta latviešu kļūdas tekstu rezultātu apgabalā. Šo zaru pārbauda ar vienu izsaukumu pret neesošu adresi testa vidē vai ar īsu aizstājēju; ja pārlūkā to vēl neverificē, 5. fāzē to izdara vēlreiz.

- [ ] Lapu apkalpot pa HTTP
  - Rezultāts: `README.md` norāda komandu, ar kuru lapu atver lokāls statiskais serveris.
  - Pārbaudes kritēriji: palaišanas adrese sākas ar `http://` vai `https://`; CSV pieprasījums atgriež 200; `README.md` nesola atvēršanu ar `file://`.

## Fāze 5 — pieņemšana pārlūkā

- [ ] Iet cauri pacienta ceļam
  - Rezultāts: pārbaude pa HTTP ar soļiem: sagaidīt ielādi, meklēt «Abilify», meklēt «Lamivudin», meklēt «abacavir tabletes», meklēt «zales» un «ZĀLES», ieslēgt un izslēgt nepieejamās pie «Abiraterone Sandoz», atvērt «Sīkāk», ievadīt «zzzzqqq».
  - Pārbaudes kritēriji: «Abilify» rāda 1 rindu; «Lamivudin» rāda 11; «abacavir tabletes» rāda vismaz vienu rindu; «zzzzqqq» rāda tukšo paziņojumu un cenas piezīmi, bez tabulas rindām; pēc teksta dzēšanas skaits ir 1515; «Abiraterone Sandoz» ar izslēgtu slēdzi nav tabulā, ar ieslēgtu ir un ir atzīmēta kā nepieejama; «Sīkāk» rāda šīs rindas CSV laukus un lapa nepaliek uz zva.gov.lv; lapā ir viens meklēšanas lauks un nav konta, eksporta vai datu ielādes no ZVA.

- [ ] Pārbaudīt šauro skatu
  - Rezultāts: tā pati lapa skatā līdz 390 px platumam.
  - Pārbaudes kritēriji: meklēšanas lauks, slēdzis, cenas piezīme, atrasto skaits un tabulas saturs ir sasniedzami bez nogriezta teksta; poga «Sīkāk» ir nospiežama un atver CSV laukus.

- [ ] Fiksēt ārpus šīs versijas atstāto
  - Rezultāts: `README.md` saraksts — nav ATĶ, reģistrācijas numura un ražotāja meklēšanas, nav KZS koda kolonnas, nav datu atjaunošanas.
  - Pārbaudes kritēriji: saraksts sakrīt ar šī faila sākumā minēto apjomu; lapā šo funkciju nav.

## Papildinājums — ZVA vietā CSV

- [x] Ja ZVA atbild ar 403, rādīt CSV laukus
  - Rezultāts: kolonna «Sīkāk» atver rindas laukus no CSV. Lapā nav saites uz `dati.zva.gov.lv`.
  - Pārbaudes kritēriji: `tests/render.test.js` neatrod `zva.gov.lv` un `<a>`. Pārlūkā «Abilify» → «Sīkāk» rāda īso nosaukumu, vielu, formu, devu, cenu un statusus; adrese paliek `http://127.0.0.1:8765/`. (pārbaude sekmīga)

## Papildinājums — dati no ZVA statusa

- [x] Nolasīt `zr-prd-status.json`
  - Rezultāts: lapa vairs nelasa `zr-search-export.csv`. Pieejamību ņem no `https://dati.zva.gov.lv/zalu-registrs/export/zr-prd-status.json`. Nosaukumu, vielu, formu, devu un cenu pievieno no `HumanProducts.json`, jo statusa datnē to nav.
  - Pārbaudes kritēriji: `node --test` beidzas bez kļūdas; testa produkts `00-0005-01` saņem vielas, cenu `18.29` un `stock_status` `0` no statusa; lapas avots ielādē `data/medicines.json`. Pārlūkā meklēšana pēc nosaukuma rāda rindu no šī saraksta. (pārbaude sekmīga)

- [x] Lapas augšā rādīt lejupielādes iznākumu
  - Rezultāts: virs virsraksta ir ziņa «Dati ir lejupielādēti sekmīgi.» vai «Datus neizdevās lejupielādēt.»
  - Pārbaudes kritēriji: `tests/main.test.js` pārbauda abus iznākumus. Pārlūkā pēc ielādes augšā ir sekmīgā ziņa. (pārbaude sekmīga)
