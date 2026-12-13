# Data, transformations and credits

## Precipitation

Generated using Copernicus Climate Change Service information. The application uses daily total precipitation from the ERA5 reanalysis, distributed through [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [Open-Meteo terms](https://open-meteo.com/en/terms). Open-Meteo and Copernicus do not endorse this project.

Hersbach, H. et al. (2023). [ERA5 hourly data on single levels from 1940 to present](https://doi.org/10.24381/cds.adbb2d47). ECMWF, Copernicus Climate Change Service, Climate Data Store.

### Archive requests

Retrieved 13 December 2026. These links include the requested coordinates. The service selected the following grid points.

* [Ho Chi Minh City](https://archive-api.open-meteo.com/v1/archive?latitude=10.78&longitude=106.70&start_date=2023-01-01&end_date=2025-12-31&daily=precipitation_sum&models=era5&timezone=Asia%2FHo_Chi_Minh) · returned grid 10.75° N, 106.75° E. Raw response SHA-256 `5127a27574691401644b29584a117539cad77c7225ebafa13e3805f1290121da`.
* [Hà Nội](https://archive-api.open-meteo.com/v1/archive?latitude=21.03&longitude=105.85&start_date=2023-01-01&end_date=2025-12-31&daily=precipitation_sum&models=era5&timezone=Asia%2FHo_Chi_Minh) · returned grid 21.0° N, 105.75° E. Raw response SHA-256 `a253e3673ff703f3b70ea4130c84e542943af59d74f20090bb1122cad4abaf84`.
* [Đà Nẵng](https://archive-api.open-meteo.com/v1/archive?latitude=16.06&longitude=108.20&start_date=2023-01-01&end_date=2025-12-31&daily=precipitation_sum&models=era5&timezone=Asia%2FHo_Chi_Minh) · returned grid 16.0° N, 108.25° E. Raw response SHA-256 `9a2e0aa94f30e8c9d7d8d09ee4e77135d24156f07da3435e20c41e4764c461f4`.

### How to reproduce the series

1. Obtain the three JSON responses. Use the explicit ERA5 model, the precipitation sum variable in mm, and the Asia/Ho_Chi_Minh timezone (UTC+7).
2. Check for exactly 1,096 consecutive local dates from 1 January 2023 through 31 December 2025 inclusive. Reject missing observations. The first 365 days initialize storage, followed by a leap year and a 365-day year.
3. For each location multiply each daily millimetre value by 10 using exact decimals. The result is an integer for every observation. Store those integers in date order in the corresponding `tenths` array of `rain.js`. Metadata and unused fields are omitted. The bundled data retain the CC BY 4.0 attribution above.
4. Compare the values rather than requiring repeat API responses to have identical bytes. Response timing metadata and historical revisions may change. The even distribution is a computed classroom counterfactual.

## Project materials

Quang Huy owns the project submission. OpenAI Codex was used to generate the HTML, CSS, JavaScript, SVG illustration, model, tests, documentation and demo workflow during the event. No prior contest code or off-the-shelf application template was incorporated. The app runs entirely in the browser using the bundled data and system fonts.

Development and checking used Node.js, Python, Playwright, Microsoft Edge and GitHub Pages. The presentation uses the working app, local synthetic English narration through Windows speech synthesis, Pillow and FFmpeg. These tools are not part of the browser application. No video is required to run the lab.

The data attribution applies to the weather data. This repository makes the project code available for inspection without granting a separate open-source license.
