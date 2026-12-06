import { csv } from "d3-fetch";
import { useEffect, useMemo, useState } from "react";
import { countriesWithImage, Country } from "../domain/countries";
import { DailyRow, pickCountryCode } from "../domain/dailyCountry";

export type CountryStatus = "loading" | "ready" | "unavailable";

export function useCountry(
  dayString: string
): [Country | undefined, CountryStatus] {
  const [forcedCountryCode, setForcedCountryCode] = useState("");
  const [status, setStatus] = useState<CountryStatus>("loading");

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    csv("/en/tradle/data.new.csv", (d): DailyRow => {
      return { country: d.country ?? "", date: d.date ?? "" };
    })
      .then((data) => {
        if (cancelled) return;
        const code = pickCountryCode(data, dayString) ?? "";
        setForcedCountryCode(code);
        setStatus(code ? "ready" : "unavailable");
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Could not load the list of daily countries", error);
        setForcedCountryCode("");
        setStatus("unavailable");
      });
    return () => {
      cancelled = true;
    };
  }, [dayString]);

  const country = useMemo(() => {
    const forcedCountry =
      forcedCountryCode !== ""
        ? countriesWithImage.find(
            (country) => country.code === forcedCountryCode
          )
        : undefined;
    return forcedCountry;
  }, [forcedCountryCode]);
  return [country, status];
}
