# Namų observatorija (Home Assistant)

Atskiras skydelis šoniniame meniu („Observatorija“). Tavo esami dashboard'ai lieka nepaliesti.

## Diegimas
1. Nukopijuok `custom_components/namu_observatorija` į HA `/config/custom_components/`
   (Samba share, File editor arba Studio Code Server add-on).
2. Perkrauk Home Assistant.
3. **Settings → Devices & services → Add integration → „Namų observatorija“**.
4. Šoniniame meniu atsiras **Observatorija**. Jei nematai, perkrauk naršyklę (Ctrl+F5).

## Redagavimas
- **✎ Redaguoti** parodo pieštukus ant kortelių. Paspaudus pieštuką atsidaro to sensoriaus laukas.
- **Pritaikyk**: visi sensoriai, kambariai (šviesos, galia, temperatūra, judesys), papildomos plytelės, eksportas ir importas.
- **↻ Sugeneruoti iš HA zonų** sukuria kambarius iš tavo Areas.
- Konfigūracija saugoma `/config/.storage/namu_observatorija.config`, todėl ji vienoda visuose įrenginiuose.

## Atnaujinimas
Pakeisk `www/observatorija-panel.js` ir `manifest.json`/`const.py` versiją, tada perkrauk HA.

## Diegimas per HACS
HACS → ⋮ → **Custom repositories** → `https://github.com/nojusu/ha-namu-obsservatorija`, kategorija **Integration** → Download → perkrauk HA.
