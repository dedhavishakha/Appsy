import * as WebBrowser from "expo-web-browser";
import { Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import { GA4_FEATURE } from "@appsy/app-config";
import { Text } from "@/components/text";
import { useAnalytics } from "@/lib/analytics";
import { gutter, space, useSettings } from "@/lib/app-settings";
import { BORDER } from "@/lib/menu-drawer";
import { usePush } from "@/lib/push";

// Privacy choices, from the side menu: the shopper's answers about usage data and, when the
// store sends them, notifications, which they can change at any time, and the store's
// privacy policy.
export default function PrivacyScreen() {
  const settings = useSettings();
  const { colors } = settings.theme;
  const { consent, setConsent } = useAnalytics();
  const push = usePush();
  const name = settings.app?.name ?? "this store";
  // Turning usage data off deletes what Appsy has; Google Analytics keeps what it was sent.
  const ga4 = settings.features[GA4_FEATURE]?.enabled === true;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={[styles.row, { borderBottomColor: BORDER }]}>
        <View style={styles.words}>
          <Text style={[styles.label, { color: colors.text }]}>Share usage data</Text>
          <Text style={[styles.note, { color: colors.text }]}>
            Data about how you use the app, like which products you view and add to your bag,
            helps {name} improve it. It doesn't include your name or email.{" "}
            {ga4
              ? "Turning it off stops it and deletes what this phone sent to the app. " +
                "What Google Analytics already has stays there."
              : "Turning it off also deletes the usage data this phone has sent."}
          </Text>
        </View>
        <Switch
          accessibilityLabel="Share usage data"
          value={consent === "granted"}
          onValueChange={setConsent}
          trackColor={{ true: colors.brand }}
        />
      </View>
      {push.offered && (
        <View style={[styles.row, { borderBottomColor: BORDER }]}>
          <View style={styles.words}>
            <Text style={[styles.label, { color: colors.text }]}>Notifications</Text>
            <Text style={[styles.note, { color: colors.text }]}>
              Offers and news from {name}, and reminders about items in your bag or on your
              wishlist. Turning them off also deletes this phone&apos;s notification address,
              and what it shared about your bag and wishlist, from {name}&apos;s records.
            </Text>
            {push.testCode && (
              <Text style={[styles.note, { color: colors.text }]}>
                Test code for store staff: {push.testCode}
              </Text>
            )}
          </View>
          <Switch
            accessibilityLabel="Notifications"
            value={push.on}
            onValueChange={push.setOn}
            trackColor={{ true: colors.brand }}
          />
        </View>
      )}
      <Pressable
        accessibilityRole="link"
        onPress={() => void WebBrowser.openBrowserAsync(settings.links.privacyPolicy)}
        style={[styles.row, { borderBottomColor: BORDER }]}
      >
        <Text style={[styles.label, { color: colors.text }]}>Privacy policy</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingBottom: space.xxl },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.lg,
    paddingVertical: space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  words: { flex: 1, gap: space.xs },
  label: { fontSize: 15 },
  note: { fontSize: 13, lineHeight: 19, opacity: 0.7 },
});
