import { ViroARSceneNavigator } from "@reactvision/react-viro";
import { router } from "expo-router";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FurnitureScene } from "@/ar/FurnitureScene";
import { useAppStore } from "@/state/useAppStore";
import { CenterControls } from "@/ui/CenterControls";
import { InventoryPanel } from "@/ui/InventoryPanel";
import { PlacingBanner } from "@/ui/PlacingBanner";
import { StatusHint } from "@/ui/StatusHint";
import { Toolbar } from "@/ui/Toolbar";

export default function ARScreen() {
  const insets = useSafeAreaInsets();
  const resetSession = useAppStore((s) => s.resetSession);

  // Cada vez que se entra a la pantalla AR se empieza desde cero.
  useEffect(() => {
    resetSession();
    return resetSession;
  }, [resetSession]);

  return (
    <View style={styles.container}>
      <ViroARSceneNavigator
        autofocus
        initialScene={{ scene: FurnitureScene }}
        style={styles.container}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        style={[styles.back, { top: insets.top + 12 }]}
        onPress={() => router.back()}
      >
        <Text style={styles.backText}>← Volver</Text>
      </Pressable>

      <CenterControls />
      <PlacingBanner />
      <StatusHint />
      <Toolbar />
      <InventoryPanel />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  back: {
    position: "absolute",
    left: 16,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  backText: {
    color: "#fff",
    fontSize: 16,
  },
});
