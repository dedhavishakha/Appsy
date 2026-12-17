import { StyleSheet, View } from "react-native";
import { gutter, space, useColors } from "@/lib/app-settings";
import { useHeadingStyle } from "@/lib/theme-style";
import { Text } from "./text";

// Centred section title, the Seeaash default (docs/03), in the design's size and case.
export function SectionHeader({ title }: { title: string }) {
  const colors = useColors();
  const heading = useHeadingStyle();
  return (
    <View style={styles.wrap}>
      <Text accessibilityRole="header" style={[styles.title, heading, { color: colors.text }]}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingHorizontal: gutter, marginBottom: space.lg },
  title: { textAlign: "center" },
});
