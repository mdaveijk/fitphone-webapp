import { useEffect, useState } from "react";
import { getWellbeing, WELLBEING_CHANGE, WELLBEING_KEY } from "../lib/wellbeing";

export function useWellbeing() {
  const [data, setData] = useState(getWellbeing);

  useEffect(() => {
    function refresh() {
      setData(getWellbeing());
    }

    function sync(event: StorageEvent) {
      if (event.key === WELLBEING_KEY || event.key === null) refresh();
    }

    window.addEventListener(WELLBEING_CHANGE, refresh);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WELLBEING_CHANGE, refresh);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return data;
}
