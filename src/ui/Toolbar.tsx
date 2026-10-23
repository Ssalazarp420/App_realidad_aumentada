import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { pinCenterAtReticle } from "@/ar/FurnitureScene";
import { useAppStore } from "@/state/useAppStore";

type ToolButtonProps = {
  icon: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
};

function ToolButton({ icon, label, onPress, disabled, primary }: ToolButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && styles.primary,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.icon, primary && styles.primaryIcon]}>{icon}</Text>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

/**
 * Barra inferior de la pantalla AR. Se oculta mientras el inventario está
 * abierto. El botón central es "Fijar centro" hasta que haya un centro
 * anclado, luego "Inventario", y "Colocar" en modo `placing`.
 *
 * Nota: sin animaciones `entering`/`exiting` de Reanimated; en 4.5.1 causan
 * crashes nativos en Android (ver BITACORA).
 */
export function Toolbar() {
  const mode = useAppStore((s) => s.mode);
  const reticlePosition = useAppStore((s) => s.reticlePosition);
  const trackingReady = useAppStore((s) => s.trackingReady);
  const hasCenter = useAppStore((s) => s.center !== null);
  const hasObjects = useAppStore((s) => s.placedObjects.length > 0);
  const openInventory = useAppStore((s) => s.openInventory);
  const placeSelectedItem = useAppStore((s) => s.placeSelectedItem);
  const removeLastObject = useAppStore((s) => s.removeLastObject);
  const insets = useSafeAreaInsets();
  const [pinning, setPinning] = useState(false);

  if (mode === "inventory") return null;

  const pinCenter = async () => {
    setPinning(true);
    try {
      await pinCenterAtReticle();
    } finally {
      setPinning(false);
    }
  };

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
      <View style={styles.row}>
        {/* Se habilita en la Fase 7. */}
        <ToolButton icon="📷" label="Foto" onPress={() => {}} disabled />
        {!hasCenter ? (
          <ToolButton
            icon="⚓"
            label="Fijar centro"
            primary
            disabled={!reticlePosition || !trackingReady || pinning}
            onPress={pinCenter}
          />
        ) : mode === "placing" ? (
          <ToolButton
            icon="✓"
            label="Colocar"
            primary
            disabled={!reticlePosition}
            onPress={() => reticlePosition && placeSelectedItem(reticlePosition)}
          />
        ) : (
          <ToolButton icon="＋" label="Inventario" onPress={openInventory} primary />
        )}
        <ToolButton
          icon="🗑"
          label="Deshacer"
          onPress={removeLastObject}
          disabled={!hasObjects || mode === "placing"}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "flex-end",
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  primary: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#208AEF",
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
  icon: {
    fontSize: 22,
    color: "#fff",
  },
  primaryIcon: {
    fontSize: 30,
  },
  label: {
    fontSize: 10,
    color: "#fff",
    marginTop: 2,
  },
});
