import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import { revealSection, selectedSection, subscribeInspector } from "@/lib/preview-inspector";

// One section in the editor's phone frame (preview mode only): marks it so the editor's
// select tool can find it, outlines it while it's selected, and scrolls to it when the
// editor selects it (lib/preview-inspector.ts).
export function PreviewSection({ id, children }: { id: string; children: ReactNode }) {
  const selected = useSyncExternalStore(
    subscribeInspector,
    () => selectedSection() === id,
    () => false,
  );
  const ref = useRef<View>(null);

  useEffect(() => {
    // On the web, react-native-web gives the element itself.
    if (selected) revealSection(ref.current as unknown as HTMLElement | null);
  }, [selected]);

  // react-native-web writes dataSet as data-* attributes; React Native's types don't list it.
  const marks = {
    dataSet: { appsySection: id, appsySelected: selected ? "true" : undefined },
  } as object as ViewProps;
  return (
    <View ref={ref} {...marks}>
      {children}
    </View>
  );
}
