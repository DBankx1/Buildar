import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

// Loads data each time the screen comes into view; an answer that lands after leaving is ignored.
export function useOnFocus<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  const run = useCallback(() => {
    let live = true;
    setFailed(false);
    load().then((d) => live && setData(d), () => live && setFailed(true));
    return () => { live = false; };
  }, [load]);
  useFocusEffect(run);
  return { data, failed, retry: run };
}
