import { Image, Text, View } from "react-native";
import { color } from "@/theme";

const mark = require("../../../assets/images/logo/buildar-mark.png");
const markReversed = require("../../../assets/images/logo/buildar-mark-reversed.png");

// Block b mark + "buildar" in the phone's own font (DESIGN UI4, UI5). `reversed` is for purple backgrounds.
export function Logo({ height = 32, reversed = false }: { height?: number; reversed?: boolean }) {
  const fontSize = height * 0.93; // same proportions as docs/logo/svg/buildar-lockup.svg
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Buildar"
      style={{ flexDirection: "row", alignItems: "flex-end", gap: height * 0.28 }}
    >
      {/* Decorative: the wrapper already reads "Buildar". */}
      <Image source={reversed ? markReversed : mark} alt="" accessibilityElementsHidden importantForAccessibility="no" style={{ width: (height * 160) / 216, height }} />
      <Text
        importantForAccessibility="no"
        style={{
          fontSize,
          lineHeight: fontSize,
          fontWeight: "700",
          letterSpacing: -fontSize * 0.03,
          color: reversed ? color.white : color.purple,
          marginBottom: -fontSize * 0.04, // sit the text baseline on the mark's bottom edge
        }}
      >
        buildar
      </Text>
    </View>
  );
}
