"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Place } from "@/lib/api/address-types";

type Loaded = { key: string; places: Place[]; failed: boolean };

/** One of the place lists (GET /locations/…). `path` is null until the list before it has a choice. */
function usePlaceList(path: string | null, attempt: number) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = path && `${path}#${attempt}`;

  useEffect(() => {
    if (!path || !key) return;
    let current = true;
    api
      .get<Place[]>(path)
      .then(({ data }) => current && setLoaded({ key, places: data, failed: false }))
      .catch(() => current && setLoaded({ key, places: [], failed: true }));
    return () => {
      current = false;
    };
  }, [path, key]);

  // An answer for an earlier choice does not count.
  const own = loaded && loaded.key === key ? loaded : null;
  return { places: own?.places ?? [], loading: key !== null && own === null, failed: own?.failed ?? false };
}

/** Division → district → thana lists for an address form. */
export function usePlaces(divisionId: string, districtId: string) {
  const [attempt, setAttempt] = useState(0);
  const divisions = usePlaceList("/locations/divisions", attempt);
  const districts = usePlaceList(divisionId ? `/locations/districts?division=${divisionId}` : null, attempt);
  const thanas = usePlaceList(districtId ? `/locations/thanas?district=${districtId}` : null, attempt);
  return {
    divisions,
    districts,
    thanas,
    failed: divisions.failed || districts.failed || thanas.failed,
    retry: () => setAttempt((n) => n + 1),
  };
}
