import { supabase } from "@/infrastructure/supabase";

// App files from the public `app-assets` bucket (sources in supabase/assets/app-assets/).
// Names carry a version and are cached for a year: to change a file, upload it under the next version.
// A grey drawing of an unfinished building, shown where a project has no site photos yet.
export const sitePlaceholder = supabase.storage.from("app-assets").getPublicUrl("placeholders/site-v1.svg").data.publicUrl;
