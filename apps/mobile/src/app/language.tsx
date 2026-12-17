import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { gutter, space, useColors } from "@/lib/app-settings";
import { capitalised, useLanguage } from "@/lib/language";
import { BORDER, PRESSED } from "@/lib/menu-drawer";

// The languages the store offers in the shopper's country (Shopify Markets), each named in
// itself. Choosing one reloads the store's products, collections and menus in it, from the
// store's Shopify translations, and the bag's checkout follows.
export default function LanguageScreen() {
  const colors = useColors();
  const { languages, current, setLanguage } = useLanguage();

  if (languages.length === 0) {
    return (
      <View style={[styles.centred, { backgroundColor: colors.background }]}>
        <ActivityIndicator />
      </View>
    );
  }

  const choose = (code: string) => {
    if (code !== current?.isoCode) setLanguage(code);
    if (router.canGoBack()) router.back();
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Text style={[styles.note, { color: colors.text }]}>
        Products and checkout show in this language.
      </Text>
      <FlatList
        data={languages}
        keyExtractor={(option) => option.isoCode}
        renderItem={({ item }) => {
          const selected = item.isoCode === current?.isoCode;
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => choose(item.isoCode)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <Text style={[styles.name, { color: colors.text }, selected && styles.selected]}>
                {capitalised(item.endonymName)}
              </Text>
              {selected ? <Ionicons name="checkmark" size={18} color={colors.brand} /> : null}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  centred: { flex: 1, alignItems: "center", justifyContent: "center" },
  note: { padding: gutter, fontSize: 12, opacity: 0.65 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: gutter,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  pressed: { backgroundColor: PRESSED },
  name: { flex: 1, fontSize: 14 },
  selected: { fontWeight: "600" },
});
