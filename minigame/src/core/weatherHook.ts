// M3.3b: the weather mechanic ships in subpkg_side1 (side1/weather.ts). Core only keeps this hook so that
// createWorld(..., weatherOptions) still works wherever the weather module has been loaded (tests, tools).
import type { Weather, WeatherOptions } from "./weather.ts";

let factory: ((options: WeatherOptions) => Weather) | null = null;
export function registerWeather(create: (options: WeatherOptions) => Weather) {
  factory = create;
}

export function createWeather(options: WeatherOptions): Weather {
  if (!factory) throw new Error("weather module not loaded");
  return factory(options);
}
