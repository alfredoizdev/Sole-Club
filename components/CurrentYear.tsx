"use client";

import { useEffect, useState } from "react";

// The page is prerendered, so `initialYear` is the build year. Hydrate with it
// (matching the static HTML), then switch to the visitor's current year.
export default function CurrentYear({ initialYear }: { initialYear: number }) {
  const [year, setYear] = useState(initialYear);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return <>{year}</>;
}
