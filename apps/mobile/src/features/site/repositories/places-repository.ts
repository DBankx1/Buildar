import { supabase } from "@/infrastructure/supabase";

// Google address search through our `places` edge function (the key never ships in the app).
export type Suggestion = { id: string; main: string; secondary: string };
export type Place = { address: string; lat: number; lng: number };

async function call<T>(body: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke("places", { body });
  if (error) throw error;
  return data as T;
}

// One token per search, so Google bills the typing and the final lookup as one session.
export const newSession = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
export const suggest = (input: string, session: string) =>
  call<{ suggestions: Suggestion[] }>({ action: "suggest", input, session }).then((r) => r.suggestions);
export const place = (id: string, session: string) => call<Place>({ action: "place", id, session });
export const mapImage = (lat: number, lng: number) => call<{ image: string }>({ action: "map", lat, lng }).then((r) => r.image);
/** The site pin's ground: square tiles around the point, row by row (site/utils/site-geo COLS, ROWS), at one map pixel per dp. */
export const siteTiles = (lat: number, lng: number) =>
  call<{ images: string[] }>({ action: "map", lat, lng, wide: true }).then((r) => r.images);
