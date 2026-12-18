// Design tokens from docs/DESIGN.md (UI9 colours, UI5 system font, UI10 shape).
// shortcut: plain values, move into the Tailwind config when gluestack/NativeWind lands (UI6).
export const color = {
  purple: "#330072",
  orange: "#EC5F0A",
  yellow: "#F3B33E",
  concrete: "#F1F2EF",
  white: "#FFFFFF",
  ink: "#1D1630",
  cement: "#56636D",
  joint: "#D3D7D2",
  line: "#E7E9E6", // dividers on white
  pressed: "#ECEDEA", // a pressed row on white
  // Status tints (DESIGN UI9): text on its own background, both above 4.5:1.
  waiting: "#A9430A",
  waitingBg: "#FDEDE3",
  approved: "#1B6B3F",
  approvedBg: "#E3F1E8",
  problem: "#B42328",
  problemBg: "#FBE7E7",
  // On purple: secondary text and errors, both checked above 4.5:1.
  onPurpleMuted: "#CFC4E6",
  onPurpleError: "#FFC9C4",
  onPurpleBorder: "rgba(255,255,255,0.45)",
  onPurpleOff: "rgba(255,255,255,0.16)", // a disabled button
  onPurpleRipple: "rgba(255,255,255,0.2)",
  outline: "rgba(255,255,255,0.4)", // unbuilt pieces of the mark
  outlineYellow: "rgba(243,179,62,0.6)",
  // Dashboard (DESIGN UI11): frosted cards on a soft ground, dark glass over photos.
  ground: "#F4F2F6",
  placeholder: "#7E7B88", // the ground of app-assets/placeholders/site-v1.svg; keep them the same
  glass: "rgba(255,255,255,0.8)",
  glassLine: "rgba(255,255,255,0.95)",
  onPhoto: "rgba(29,22,48,0.5)", // stamps and buttons over a photo
  onPhotoOk: "#BFF0D2", // "On site" on that dark glass, 9:1
  onPhotoFar: "#FFC38F", // "2.3 km from site" on that dark glass, 7:1
  onPhotoLine: "rgba(255,255,255,0.3)",
  viewfinder: "rgba(51,0,114,0.42)", // over the blurred latest photo on the camera tile
  bar: "rgba(255,255,255,0.96)", // nearly solid: no backdrop blur in RN, so content must not show through labels
  scrim: "rgba(29,22,48,0.45)",
  blockBuilding: "rgba(51,0,114,0.35)", // the current stage while the contractor works
  blockEmpty: "rgba(51,0,114,0.07)",
  blockLine: "rgba(51,0,114,0.25)",
  pill: "rgba(51,0,114,0.09)",
  bone: "rgba(51,0,114,0.12)", // skeletons on the light ground and cards
  bonePurple: "rgba(255,255,255,0.2)", // skeletons on purple
  // The site pin's map (DESIGN UI23).
  mapGround: "#EAE8E1", // under the map image, and past its edge
  mapOutside: "rgba(29,22,48,0.09)", // the map beyond the 500 m limit
  limitLine: "rgba(51,0,114,0.6)",
  limitFill: "rgba(51,0,114,0.045)",
  limitFillPast: "rgba(180,35,40,0.06)",
  meHalo: "rgba(51,0,114,0.14)",
  askBg: "#FFF6F0",
  askLine: "#F6D2BA",
};

// The soft lilac-to-peach wash behind the dashboard.
export const ground =
  "radial-gradient(circle at 0% 0%, rgba(51,0,114,0.14), transparent 60%), radial-gradient(circle at 0% 60%, rgba(236,95,10,0.11), transparent 55%), radial-gradient(circle at 100% 100%, rgba(51,0,114,0.1), transparent 60%)";
export const shadow = "0px 10px 28px -8px rgba(51,0,114,0.2)";
export const shadowSoft = "0px 4px 12px -4px rgba(51,0,114,0.18)"; // a small control over a bar, where the full shadow would blot
export const shadowUp = "0px -10px 30px -10px rgba(29,22,48,0.25)"; // a sheet over a photo
export const shadowThumb = "0px 1px 3px rgba(29,22,48,0.3)"; // a switch thumb
export const shadowOrange = "0px 6px 12px -4px rgba(236,95,10,0.55)"; // the "needs you" accents
// Darkening over photos so white text stays readable: top and bottom for the hero, bottom for cards.
export const photoFade = "linear-gradient(180deg, rgba(29,22,48,0.45) 0%, rgba(29,22,48,0) 30%, rgba(29,22,48,0) 50%, rgba(29,22,48,0.72) 88%)";
export const cardFade = "linear-gradient(180deg, rgba(29,22,48,0) 40%, rgba(29,22,48,0.72) 100%)";

// One frosted card style for every dashboard surface.
export const card = {
  backgroundColor: color.glass,
  borderColor: color.glassLine,
  borderWidth: 1,
  borderRadius: 24,
  boxShadow: shadow,
} as const;

export const type = { title: 22, body: 15, label: 13, input: 18 };
export const radius = 12;

// A dashboard screen: the soft ground under everything.
export const screen = { flex: 1, backgroundColor: color.ground, experimental_backgroundImage: ground } as const;
