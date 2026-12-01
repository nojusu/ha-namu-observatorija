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

## Namo planas (Planas)
1. Sugeneruok plano JSON iš ArchiCAD/vektorinio PDF (1:100):
   ```bash
   pip install pymupdf shapely scikit-image opencv-python-headless scipy
   python3 tools/pdf_to_plan.py brezinys.pdf     # → house.json (+ preview_plan.py peržiūrai)
   ```
   `BBOX` faile nurodo, kurioje lapo vietoje yra planas (pt).
2. Observatorija → **Planas** → „Importuoti plano JSON“ → **Išsaugoti planą**.
3. **✎ Redaguoti**: baldų prefabai, šviestuvai, LED juostos, sensoriai; dešinėje – dar nepadėti kambario įrenginiai.
   Spustelėk kambarį – susiek su skydelio kambariu ir tempk kampus ribų taisymui.

Plano kortelė bet kuriam dashboard'ui:
```yaml
type: custom:observatorija-floorplan-card
height: 520px
title: Namai
```
Planas saugomas tik tavo HA (`.storage`), ne repozitorijoje.

## Atnaujinimas
Pakeisk `www/observatorija-panel.js` ir `manifest.json`/`const.py` versiją, tada perkrauk HA.

## Diegimas per HACS
HACS → ⋮ → **Custom repositories** → `https://github.com/nojusu/ha-namu-obsservatorija`, kategorija **Integration** → Download → perkrauk HA.
