import { csv } from "d3-fetch";
import { useEffect, useMemo, useState } from "react";
import { countriesWithImage, Country } from "../domain/countries";
import { DailyRow, pickCountryCode } from "../domain/dailyCountry";

export function useCountry(dayString: string): [Country | undefined] {
  const [forcedCountryCode, setForcedCountryCode] = useState("");

  useEffect(() => {
    csv("/en/tradle/data.new.csv", (d): DailyRow => {
      return { country: d.country ?? "", date: d.date ?? "" };
    }).then((data) => {
      setForcedCountryCode(pickCountryCode(data, dayString) ?? "");
    });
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
  return [country];
}
