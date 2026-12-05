"use client";

import { useState } from "react";
import { CITIES } from "@/lib/rules";

/** Město + čtvrť (u obědu jedna, v profilu víc). Čtvrti se mění podle města. */
export function CityPicker({
  multiple,
  defaultCity = "Praha",
  defaultDistricts = [],
}: {
  multiple?: boolean;
  defaultCity?: string;
  defaultDistricts?: string[];
}) {
  const [city, setCity] = useState(defaultCity);
  return (
    <>
      <label className="label">
        Město
        <select name="city" value={city} onChange={(e) => setCity(e.target.value)} className="input">
          {Object.keys(CITIES).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      {multiple ? (
        <fieldset className="label">
          Čtvrti, kde obědvám
          <span className="flex flex-wrap gap-x-4 gap-y-1 font-normal">
            {CITIES[city].map((d) => (
              <label key={`${city}-${d}`} className="flex items-center gap-1">
                <input type="checkbox" name="districts" value={d} defaultChecked={defaultDistricts.includes(d)} /> {d}
              </label>
            ))}
          </span>
        </fieldset>
      ) : (
        <label className="label">
          Čtvrť
          <select key={city} name="district" required className="input" defaultValue={defaultDistricts[0]}>
            {CITIES[city].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}
