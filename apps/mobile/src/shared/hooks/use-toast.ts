import { useCallback, useState } from "react";

const TOAST_MS = 3000;

/** The toast to show, and `say` to show one for three seconds. A newer toast keeps its own full time. */
export function useToast() {
  const [toast, setToast] = useState<string>();
  const say = useCallback((text: string) => {
    setToast(text);
    setTimeout(() => setToast((now) => (now === text ? undefined : now)), TOAST_MS);
  }, []);
  return { toast, say };
}
