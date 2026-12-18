import { router, type Href } from "expo-router";

// Back, or to `fallback` when nothing is behind this screen: a project just created (it replaces the form),
// a link, or a reload on the web. A bare router.back() there throws "GO_BACK was not handled".
export function backOr(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export const projectHref = (id: string): Href => ({ pathname: "/project/[id]", params: { id } });
