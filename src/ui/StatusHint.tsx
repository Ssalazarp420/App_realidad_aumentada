import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppStore } from "@/state/useAppStore";

/** Indicación sobre la toolbar según el modo y lo que ARCore ya detectó. */
export function StatusHint() {
  const mode = useAppStore((s) => s.mode);
  const trackingReady = useAppStore((s) => s.trackingReady);
  const hasReticle = useAppStore((s) => s.reticlePosition !== null);
  const hasCenter = useAppStore((s) => s.center !== null);
  const hasObjects = useAppStore((s) => s.placedObjects.length > 0);
  const insets = useSafeAreaInsets();

  let message: string | null = null;
  if (mode === "inventory") {
    message = null;
  } else if (!trackingReady) {
    message = "Mueve el teléfono lentamente…";
  } else if (!hasCenter) {
    message = hasReticle
      ? "Apunta al punto elegido y pulsa Fijar centro"
      : "Apunta al piso y mueve el teléfono de lado a lado";
  } else if (mode === "placing") {
    message = hasReticle
      ? "Mueve el círculo al lugar elegido y pulsa Colocar"
      : "Apunta al piso y mueve el teléfono de lado a lado";
  } else if (!hasObjects) {
    message = "Abre el inventario y elige un mueble";
  }

  if (!message) return null;

  return (
    <View style={[styles.hint, { bottom: insets.bottom + 110 }]} pointerEvents="none">
      <Text style={styles.text}>{message}</Text>
    </View>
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
