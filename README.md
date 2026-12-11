# Airwatch

Responsive air quality dashboard built with plain HTML, CSS, and JavaScript. It uses Open-Meteo's geocoding API to find cities and its Air Quality API for hourly US AQI estimates and pollutant concentrations. No API key is required for non-commercial use. Attribution to Open-Meteo and CAMS is included in the page footer.

## Run locally

From this folder, run:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

AQI values use the US EPA scale provided by Open-Meteo; they are model estimates and not a regulatory monitoring-station reading. Open-Meteo describes forecasts from CAMS global and European models with different spatial and update resolutions. See its [Air Quality API documentation](https://open-meteo.com/en/docs/air-quality-api).

## City quick list and details

The quick list contains the eight commonly listed HRA X / Tier‑1 metros (Delhi, Mumbai, Bengaluru, Chennai, Hyderabad, Kolkata, Pune, Ahmedabad) plus Jaipur and Surat as additional major metros, along with Bareilly as requested. Indian city tier lists vary by source; this is a convenient 10-city selection, not a single official top-10 ranking.

The dashboard shows six pollutant concentrations, pollutant-specific US AQI impact bands where available, 24-hour AQI range/peak, and category-based health guidance. Concentrations are reported in μg/m³. Values are regional CAMS model estimates and are not CPCB station measurements.
