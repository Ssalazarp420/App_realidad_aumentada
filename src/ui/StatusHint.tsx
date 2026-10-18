import { StyleSheet, Text } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppStore } from "@/state/useAppStore";

/** Indicación sobre la toolbar según el modo y lo que ARCore ya detectó. */
export function StatusHint() {
  const mode = useAppStore((s) => s.mode);
  const trackingReady = useAppStore((s) => s.trackingReady);
  const planesFound = useAppStore((s) => s.planesFound);
  const placedItemId = useAppStore((s) => s.placedItemId);
  const insets = useSafeAreaInsets();

  let message: string | null = null;
  if (mode === "inventory") {
    message = null;
  } else if (!trackingReady) {
    message = "Mueve el teléfono lentamente…";
  } else if (mode === "placing") {
    message = planesFound
      ? "Toca una zona azul para colocar el objeto"
      : "Apunta al piso y muévete despacio para detectarlo";
  } else if (!placedItemId) {
    message = "Abre el inventario y elige un mueble";
  }

  if (!message) return null;

  return (
    <Animated.View
      key={message}
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={[styles.hint, { bottom: insets.bottom + 110 }]}
      pointerEvents="none"
    >
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hint: {
    position: "absolute",
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  text: {
    color: "#fff",
    fontSize: 14,
  },
});
