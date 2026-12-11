# Airwatch India

Airwatch is a static, responsive India air-quality dashboard. It displays CPCB continuous-monitoring-station readings published on India’s Open Government Data platform, using the [India API air-quality endpoint](https://api.dharun.dev/docs/air-quality) as a third-party relay.

## Run locally

From this folder, run:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## What it shows

- An interactive Leaflet map using OpenStreetMap tiles, the supplied India TopoJSON outline, and AQI-colored CPCB station markers.
- A selected station for Delhi, Mumbai, Bengaluru, Chennai, Hyderabad, Kolkata, Pune, Ahmedabad, Jaipur, Surat, or Bareilly.
- A bar comparison using the mean AQI of valid reporting stations in each selected city, with station count shown. This is an Airwatch calculation, not an official citywide CPCB average.
- The selected station’s average pollutant sub-indices and its reported primary pollutant.
- The highest reported valid station reading in the current feed as the hotspot.

The feed is refreshed hourly by its provider. Airwatch retries it every five minutes and when Refresh is pressed. No API key is required. Only numeric AQIs from 0–500 and coordinates within India bounds are included in the map and comparison. City comparison matching follows the API’s city field; cities without matching current stations show no reading.

The map uses the OpenStreetMap standard tile service and displays its required attribution in the map controls. Keep tile requests at normal interactive map usage, respect server caching, and use a dedicated tile provider if traffic grows beyond a small public site. The India boundary is simplified from the TopoJSON outline supplied for this project and saved as `india.geojson`.

## AQI and data notes

Airwatch uses India’s CPCB National AQI bands: Good (0–50), Satisfactory (51–100), Moderate (101–200), Poor (201–300), Very Poor (301–400), and Severe (401–500). Pollutant figures are shown as CPCB sub-indices, not pollutant concentrations. Station readings can vary across a city and data may be delayed or absent.

Sources: [CPCB All India AQI dashboard](https://app.cpcbccr.com/AQIIndia), [CPCB AQI documentation](https://app.cpcbccr.com/ccr_docs/About_AQI.pdf), [data.gov.in dataset](https://www.data.gov.in/resource/real-time-air-quality-index-various-locations), [API documentation](https://api.dharun.dev/docs/air-quality), [OpenStreetMap copyright and attribution](https://www.openstreetmap.org/copyright), and [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/).
