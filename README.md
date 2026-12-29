# Namų observatorija (Home Assistant)

Atskiras skydelis šoniniame meniu („Observatorija“). Tavo esami dashboard'ai lieka nepaliesti.

## Diegimas
1. Nukopijuok `custom_components/namu_observatorija` į HA `/config/custom_components/`
   (Samba share, File editor arba Studio Code Server add-on).
2. Perkrauk Home Assistant.
3. **Settings → Devices & services → Add integration → „Namų observatorija“**.
4. Šoniniame meniu atsiras **Observatorija**. Jei nematai, perkrauk naršyklę (Ctrl+F5).

## Observatorija kaip numatytasis dashboard'as
Observatorija yra HA dashboard'ų sąraše, todėl ją galima atidaryti iškart paleidus HA:
- visiems naudotojams: **Settings → Dashboards** → prie „Observatorija“ **⋮ → Set as default**;
- tik sau: spustelėk savo vardą (profilis) → **Dashboard** → „Observatorija“. Šis pasirinkimas svarbesnis už bendrą.

Sąraše ji pažymėta kaip „YAML file“, nes per HA dashboard'ų redaktorių nekeičiama; redaguok pačioje Observatorijoje.

## Pirmas paleidimas
Nauja instaliacija prasideda tuščia: jokie sensoriai nepriskirti, o kambariai pasiūlomi iš tavo HA zonų (Areas).
Atidaryk **Nustatymai** ir pasirink savo sensorius (saulė, tinklas, šilumos siurblys, rekuperatorius, signalizacija…).
Kol rodinio sensoriai nepasirinkti, jo viršuje rodomas priminimas su nuoroda į Nustatymus. Kas nepasirinkta, rodoma kaip „—“.

## Redagavimas
- **Pieštukas** viršuje dešinėje parodo pieštukus ant kortelių. Paspaudus pieštuką atsidaro to sensoriaus laukas.
- **Nustatymai** suskirstyti į išskleidžiamas dalis: visi sensoriai, kambariai (šviesos, galia, temperatūra, judesys), papildomos plytelės, eksportas ir importas.
- **Sukurti iš HA zonų** sukuria kambarius iš tavo Areas.
- Konfigūracija saugoma `/config/.storage/namu_observatorija.config`, todėl ji vienoda visuose įrenginiuose.

## Namo planas (Planas)
1. Sugeneruok plano JSON iš ArchiCAD/vektorinio PDF (1:100):
   ```bash
   pip install pymupdf shapely scikit-image opencv-python-headless scipy
   python3 tools/pdf_to_plan.py brezinys.pdf     # → house.json (+ preview_plan.py peržiūrai)
   ```
   `BBOX` faile nurodo, kurioje lapo vietoje yra planas (pt).
2. Observatorija → **Planas** → „Importuoti plano JSON“ → **Išsaugoti planą**.
3. **Pieštukas**: baldų prefabai, šviestuvai, LED juostos, sensoriai; dešinėje – dar nepadėti kambario įrenginiai.
   Spustelėk kambarį – susiek su skydelio kambariu ir tempk kampus ribų taisymui.

Plano kortelė bet kuriam dashboard'ui:
```yaml
type: custom:observatorija-floorplan-card
height: 520px
title: Namai
```
Planas saugomas tik tavo HA (`.storage`), ne repozitorijoje.

## Laikotarpiai
Apžvalgoje, Šildyme ir Vėdinime viršuje pasirink laikotarpį: šiandien, vakar, 7 dienos, šis mėnuo, praėjęs mėnuo, šie metai.
Suvestinės ir grafikai skaičiuojami iš HA ilgalaikės statistikos ir lyginami su ankstesniu tokiu pat laikotarpiu.

### Ilgalaikė statistika
HA kaupia statistiką tik sensoriams, turintiems `state_class`. Pvz. rekuperatoriaus Modbus sensoriai jo dažnai neturi,
todėl vėdinimo duomenys rodomi tik ~10 dienų atgal. Pridėk `state_class` į `configuration.yaml`
(pakeisk `rekuperatorius` į savo sensorių pavadinimo pradžią):
```yaml
homeassistant:
  customize_glob:
    "sensor.rekuperatorius_*_temperatura":
      state_class: measurement
    "sensor.rekuperatorius_*_dregme":
      state_class: measurement
    "sensor.rekuperatorius_*srautas":
      state_class: measurement
```
Arba geriau – tiesiai Modbus sensorių aprašyme (`state_class: measurement`). Statistika pradės kauptis nuo perkrovimo.

## Šilumos siurblio efektyvumas
Šildymas → Statistika → **COP pagal lauko temperatūrą**: kiekviena šildymo sezono (nuo rugsėjo 1 d.) diena – taškas
(dienos vidutinė lauko temperatūra ir šildymo COP = pagaminta šiluma ÷ elektra). Pilki taškai – praėjęs sezonas,
geltona linija – tikėtinas COP pagal praėjusio sezono dienas (kol jų mažai – pagal visas). Dienos, kai COP buvo
15 % ar daugiau žemiau linijos, pažymimos oranžiškai, o prasčiausios išvardijamos po grafiku.
Reikia Nustatymuose → Šildymas pasirinkti „Pagaminta šiluma šildymui“, „Elektra šildymui“ (kaupiamą arba dienos)
ir lauko temperatūrą; visi trys turi turėti ilgalaikę statistiką. Dienos su mažiau nei 1,5 kWh elektros neįtraukiamos.

## Labs
Proxmox mazgas, virtualios mašinos ir konteineriai, saugyklos, atnaujinimai (su mygtuku „Atnaujinti“) ir atsarginės kopijos.
Viskas randama automatiškai: Proxmox VE integracijos įrenginiai (entitetų pavadinimų kalba nesvarbi), visi `update.*` ir HA backup sensoriai.

## Energija
Atkartoja HA Energy skydelį: srautų diagrama (saulė, tinklas, namai), rodikliai (kiek saulės suvartota pačių,
savarankiškumas, tinklo balansas), suvartojimo ir saulės gamybos (su prognoze) grafikai, šaltiniai, prietaisai ir vanduo.
Šaltiniai ir prietaisai imami tiesiai iš HA Energy nustatymų – nieko konfigūruoti nereikia.

## Apsauga ir pranešimai
- **Apsauga**: signalizacija (įjungimas išvykus / namie / naktį, kodo klaviatūra), AWAY režimas, garažo vartai, kamerų rozetės,
  kameros (kadras atsinaujina kas 3 s, bakstelėjus – tiesioginis vaizdas), Frigate aptikimai ir paskutinių aptikimų nuotraukos.
- **Pranešimai**: plačiame ekrane – juosta dešinėje, siauresniame – varpelis ir iššokantys pranešimai.
  Taisykles (objektas, sąlyga, tekstas) keisk Nustatymuose → Pranešimai. Automatiniai: signalizacija, žmogus kameroje,
  atidaryti garažo vartai, atnaujinimai, sena atsarginė kopija, beveik pilna VM atmintis.
- **Sistemos būklė** (Nustatymai → Pranešimai), randama automatiškai, ribas galima keisti:
  - diskas pildosi – Proxmox VE saugyklos ir VM/konteinerių diskai, System Monitor diskai (numatytai dėmesio nuo 85 %, svarbu nuo 95 %);
  - kamera neprisijungusi – `camera.*` nepasiekiama arba Frigate `sensor.<kamera>_camera_fps` rodo 0 ilgiau nei 5 min.;
  - seniai nėra duomenų – pasirinkti objektai, kurie nepasiekiami ar neatsinaujino ilgiau nei nurodyta valandų.

## Išdėstymo eksportas, importas ir atsarginės kopijos
Nustatymai → **Atsarginės kopijos ir perkėlimas**:
- **Eksportuoti į failą** – visas išdėstymas (sensoriai, kambariai, plytelės, pranešimai, kameros, pasirinktinai ir grindų planas)
  į `observatorija-<data>.json`. Faile įrašoma ir panelės versija bei data.
- **Importuoti iš failo** – failas patikrinamas (formatas, versija, laukų tipai), parodoma, kas jame yra ir kurių objektų
  šiame Home Assistant nerasta. Galima pasirinkti tik dalis (pvz. tik kambarius ar tik grindų planą) – kitos lieka kaip buvo.
  Tinka ir senesni eksportai (be versijos antraštės).
- **Ankstesnės versijos** – prieš kiekvieną išsaugojimą, importą ar atkūrimą esamas išdėstymas nukeliamas į
  `.storage/namu_observatorija.config.backups` (laikomos 10 paskutinių). Bet kurią galima atkurti vienu mygtuku.

Serveris irgi tikrina kiekvieną išsaugomą išdėstymą (tuščias ar netinkamo formato neįrašomas).

## Kodo struktūra
`custom_components/namu_observatorija/www/`:
- `observatorija-panel.js` – įėjimo taškas: panelės elementas, įkėlimas, piešimas, navigacija, bendri pagalbiniai metodai.
- `panel/const.js` (slotai, numatytieji, navigacija), `panel/util.js` (formatavimas, laikotarpiai), `panel/styles.js` (CSS), `panel/scene.js` (numatytasis namo SVG).
- `panel/views/*.js` – po failą kiekvienam rodiniui (Apžvalga, Energija, Kambariai, Apsauga, Planas, Šildymas, Vėdinimas, Labs, Istorija, Nustatymai).
- `panel/period.js`, `panel/notes.js`, `panel/controls.js`, `panel/charts.js` – laikotarpiai ir statistika, pranešimai, valdikliai, grafikai.
- `panel/store.js` – išdėstymo nuskaitymas (kartoja, kol HA paleidžiamas) ir išsaugojimas (keičiama tik tai, ką pakeitei).
- `panel/transfer.js` – išdėstymo failo formatas, tikrinimas ir importas dalimis.
- `panel/update.js` – atidaryto puslapio perkėlimas į naują versiją.
- `panel/gestures.js` – braukimas pirštu: „Daugiau“ meniu, pranešimų skydelis ir iššokantys pranešimai.
- `panel/health.js` – sistemos būklės pranešimai (diskai, kameros, seni duomenys).
- `floorplan.js` – namo planas ir plano kortelė.

Rodinių failai eksportuoja panelės metodus, kurie įėjimo taške priskiriami klasei. Visi moduliai įkeliami su tuo pačiu `?v=<versija>`,
todėl po atnaujinimo naršyklė niekada nesumaišo naujų ir senų failų. Kompiliavimo žingsnio nėra.

## Atnaujinimas
Versija laikoma tik `manifest.json` (`"version"`). Python ją pasiima iš manifesto, o panelė ir `floorplan.js` – iš įkėlimo adreso (`?v=…`),
todėl naršyklė visada gauna naują JS.

Nuo v0.19.0 po atnaujinimo HA perkrauti nereikia (`updater.py`):
- Atnaujinus per HA Marketplace arba HACS, integracija pati perima naują Python ir JS, o pranešimas „Restart required“ dingsta.
- Atidaryti skydeliai persikrauna patys po kelių sekundžių. Jei yra neišsaugotų pakeitimų, palaukiama, kol juos išsaugosi ar atšauksi.
- Jei failus kopijuoji ranka: **Settings → Devices & services → Namų observatorija → ⋮ → Reload**.
- Jei nauja versija nepasileidžia, toliau veikia senoji, o pranešimas apie perkrovimą lieka. Perkrauti reikia ir tada, kai pasikeičia
  `dependencies`, `after_dependencies` ar `requirements` faile `manifest.json`.

Marketplace sąraše prie integracijos iki kito HA perkrovimo gali likti užrašas, kad laukiama perkrovimo; tai tik užrašas.
Atnaujinant iš senesnės nei v0.19.0 versijos vieną kartą perkrauti dar reikia.

### Leidimai (releases)
Kai į `main` patenka pakeista `manifest.json` versija, GitHub Actions („Release“) pats sukuria žymę `v<versija>`
ir GitHub release su automatinėmis pastabomis. Jei tokia žymė jau yra, nieko nedaro. Paleisti galima ir ranka
(Actions → Release → Run workflow). Kiekvienas PR ir `main` tikrinami su hassfest ir HACS validacija („Validate“).

## Diegimas per HACS
HACS → ⋮ → **Custom repositories** → `https://github.com/nojusu/ha-namu-observatorija`, kategorija **Integration** → Download → perkrauk HA.
