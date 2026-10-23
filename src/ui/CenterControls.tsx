import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppStore } from "@/state/useAppStore";

/**
 * Esquina superior derecha cuando hay un centro: botón para reiniciarlo (como
 * "Reset Trigger" de Halo AR) y, en desarrollo, la leyenda de las marcas de
 * comparación que dibuja la escena.
 */
export function CenterControls() {
  const mode = useAppStore((s) => s.mode);
  const hasCenter = useAppStore((s) => s.center !== null);
  const resetCenter = useAppStore((s) => s.resetCenter);
  const insets = useSafeAreaInsets();

  if (!hasCenter || mode !== "menu") return null;

  return (
    <View style={[styles.container, { top: insets.top + 12 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Reiniciar centro"
        onPress={resetCenter}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.buttonText}>↺ Reiniciar centro</Text>
      </Pressable>
      {__DEV__ ? (
        <View style={styles.legend} pointerEvents="none">
          <Text style={[styles.legendText, { color: "#13D4FF" }]}>● Ancla ARCore</Text>
          <Text style={[styles.legendText, { color: "#FF9500" }]}>○ Pegada al plano</Text>
          <Text style={[styles.legendText, { color: "#FF3B30" }]}>○ Sin ancla</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    right: 16,
    alignItems: "flex-end",
    gap: 8,
  },
  button: {
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  pressed: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#fff",
    fontSize: 14,
  },
  legend: {
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  legendText: {
    fontSize: 11,
  },
});
