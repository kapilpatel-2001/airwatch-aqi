# Airwatch India

Airwatch is a static, responsive India air-quality dashboard. It displays CPCB continuous-monitoring-station readings published on India’s Open Government Data platform, using the [India API air-quality endpoint](https://api.dharun.dev/docs/air-quality) as a third-party relay.

## Run locally

From this folder, run:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## What it shows

- A national map of reporting station AQIs, colored with India’s six National AQI bands.
- A selected station for Delhi, Mumbai, Bengaluru, Chennai, Hyderabad, Kolkata, Pune, Ahmedabad, Jaipur, Surat, or Bareilly.
- A bar comparison using the mean AQI of valid reporting stations in each selected city, with station count shown. This is an Airwatch calculation, not an official citywide CPCB average.
- The selected station’s average pollutant sub-indices and its reported primary pollutant.
- The highest reported valid station reading in the current feed as the hotspot.

The feed is refreshed hourly by its provider. Airwatch retries it every five minutes and when Refresh is pressed. No API key is required. Only numeric AQIs from 0–500 and coordinates within India bounds are included in the map and comparison. City comparison matching follows the API’s city field; cities without matching current stations show no reading.

## AQI and data notes

Airwatch uses India’s CPCB National AQI bands: Good (0–50), Satisfactory (51–100), Moderate (101–200), Poor (201–300), Very Poor (301–400), and Severe (401–500). Pollutant figures are shown as CPCB sub-indices, not pollutant concentrations. Station readings can vary across a city, data may be delayed or absent, and the map is a schematic locator rather than a boundary-accurate GIS map.

Sources: [CPCB All India AQI dashboard](https://app.cpcbccr.com/AQIIndia), [CPCB AQI documentation](https://app.cpcbccr.com/ccr_docs/About_AQI.pdf), [data.gov.in dataset](https://www.data.gov.in/resource/real-time-air-quality-index-various-locations), and the [API documentation](https://api.dharun.dev/docs/air-quality).
