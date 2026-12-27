# Event weather and daylight

The event overview has an offline daylight calculator. Open **Estimate daylight offline** and enter the latitude and longitude of a nearby town in decimal degrees. West and south use negative numbers. The dates and clocks use the viewer’s selected time zone. The inputs are kept in the open panel only.

The estimates use [NOAA’s fractional-year equations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF) and a 90.833° zenith angle. The calculator checks adjacent UTC dates and formats the crossings with the time zone rules for the event date. Terrain, elevation and local atmospheric conditions can shift the actual times. At high latitudes some dates have no sunrise or sunset.

## Optional city forecasts

Online lookup defaults to off. For an eligible noncommercial installation, set `VITE_OPEN_METEO_ENABLED=true` in `.env.local` and restart Vite or rebuild. No API key is required for this integration. Check [Open-Meteo’s terms](https://open-meteo.com/en/terms) and [usage limits](https://open-meteo.com/en/pricing) before enabling it. The free service specifies fewer than 600 calls per minute, 5,000 per hour and 10,000 per day. The client does not enforce application-wide quotas. Leave the option off for deployments outside these terms.

1. Open an upcoming event within the current seven UTC calendar dates. Submit a city name to [Open-Meteo’s geocoding API](https://open-meteo.com/en/docs/geocoding-api). Avoid entering a street address. No request occurs while typing.
2. Choose the correct result to send rounded city coordinates to the [forecast API](https://open-meteo.com/en/docs). The service also sees normal network metadata such as the client IP address. The app omits browser credentials and the referring URL. It never requests GPS permission. Neither query uses an event title, date, attendee, meeting point or account ID.
3. The browser selects the forecast for the UTC hour containing the event start. It displays the observation period in the selected city’s time zone, along with estimated local sun times. Temperatures are in Celsius and winds in km/h. Forecast availability and accuracy vary. Missing data or a failed request shows a message. There is no background refresh.

Forecast data comes from [Open-Meteo](https://open-meteo.com/) and place data from [GeoNames](https://www.geonames.org/). See [provider attribution](https://open-meteo.com/en/licence) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The application formats names, selects one forecast hour, localizes timestamps and computes the daylight estimates separately.

## Verification

Run `node --experimental-strip-types --test src/events/weather.test.ts` from the project folder. The tests cover date boundaries, daylight saving, polar days, request construction, missing fields, zero values and forecast range using local fixtures. No live service was contacted during these tests.

