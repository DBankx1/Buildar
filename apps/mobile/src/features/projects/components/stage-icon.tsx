import { memo } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";

// One drawn icon per stage of the template (default_stage), keyed by its position, in the line style of the
// app's other icons (24 grid, round 1.9 stroke). A stage past the template gets a plain picture.
const DASH = "2 2.5";
const ICONS: Record<number, React.ReactNode> = {
  // Site clearing: a shovel
  1: <><Path d="M2 22v-5l5-5 5 5-5 5z" /><Path d="M9.5 14.5 16 8" /><Path d="m17 2 5 5-.5.5a3.53 3.53 0 0 1-5 0 3.53 3.53 0 0 1 0-5z" /></>,
  // Setting out: two pegs and a string line
  2: <><Path d="M3 21h18" /><Path d="M6 21V9" /><Path d="M18 21V9" /><Path d="m4.5 9 1.5-5 1.5 5z" /><Path d="m16.5 9 1.5-5 1.5 5z" /><Path d="M6 13h12" strokeDasharray="1.5 2.5" /></>,
  // Foundation: a footing in its trench
  3: <><Path d="M2 10h5" /><Path d="M17 10h5" /><Path d="M7 10v11h10V10" /><Path d="M7 16h10" /><Path d="M11 16V6h2v10" /></>,
  // DPC: a low wall under its damp-proof line
  4: <><Path d="M3 21h18" /><Rect x={3} y={13} width={18} height={8} rx={1.5} /><Path d="M3 17h18" /><Path d="M8 13v4" /><Path d="M16 13v4" /><Path d="M12 17v4" /><Path d="M3 9.5h18" strokeDasharray={DASH} /></>,
  // Blockwork to lintel: a block wall
  5: <><Rect x={3} y={3} width={18} height={18} rx={2} /><Path d="M3 9h18" /><Path d="M3 15h18" /><Path d="M8 3v6" /><Path d="M16 3v6" /><Path d="M12 9v6" /><Path d="M8 15v6" /><Path d="M16 15v6" /></>,
  // Lintel: a beam over an opening
  6: <><Rect x={2} y={5} width={20} height={4} rx={1} /><Path d="M4 9v12" /><Path d="M20 9v12" /><Path d="M9 13h6v8H9z" /></>,
  // Blockwork to roof: walls up to the gable
  7: <><Path d="M3 21V10l9-6.5L21 10v11z" /><Path d="M3 15h18" /><Path d="M3 10h18" /><Path d="M8 15v6" /><Path d="M16 15v6" /><Path d="M12 10v5" /></>,
  // Decking / slab: a slab with its bars standing
  8: <><Rect x={2} y={12} width={20} height={5} rx={1.5} /><Path d="M6 12V8" /><Path d="M12 12V8" /><Path d="M18 12V8" /><Path d="M4 20h16" /></>,
  // Roofing: a roof going on
  9: <><Path d="M2 13 12 4l10 9" /><Path d="M5.5 10v10h13V10" /><Path d="m7 9 5-4.5L17 9" /></>,
  // Plastering: a trowel
  10: <><Path d="M14 3.5 20.5 10 12 18.5 5.5 12z" /><Path d="m8.5 15.5-5.5 5.5" /></>,
  // Electrical and plumbing: a pipe bend and a spark
  11: <><Path d="M4 4h6a4 4 0 0 1 4 4v12" /><Path d="M4 8h5a1 1 0 0 1 1 1v11" /><Path d="m20 3-3 5h4l-3 5" /></>,
  // Finishing: the keys
  12: <><Path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" /><Circle cx={16.5} cy={7.5} r={1} /></>,
};
const PICTURE = <><Rect x={3} y={3} width={18} height={18} rx={2} /><Circle cx={9} cy={9} r={2} /><Path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /></>;

export const StageIcon = memo(function StageIcon({ position, size = 22, color }: { position: number | null; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {(position !== null && ICONS[position]) || PICTURE}
    </Svg>
  );
});
