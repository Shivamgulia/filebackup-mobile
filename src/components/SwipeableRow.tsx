import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Icon } from './Icon';
import { colors, spacing, type } from '../theme';

let openRow: SwipeableMethods | null = null;

/** Close the row revealed by a swipe, if any. */
export function closeOpenSwipeable() {
  openRow?.close();
  openRow = null;
}

/** Swipe left to reveal Delete; tapping it asks the caller to confirm. */
export function SwipeableRow({
  children,
  onDelete,
  enabled = true,
}: {
  children: ReactNode;
  onDelete: () => void;
  enabled?: boolean;
}) {
  const ref = useRef<SwipeableMethods>(null);

  // A row can unmount while open (FlatList recycling); drop the stale handle.
  useEffect(
    () => () => {
      if (openRow === ref.current) openRow = null;
    },
    [],
  );

  return (
    <ReanimatedSwipeable
      ref={ref}
      enabled={enabled}
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      onSwipeableWillOpen={() => {
        if (openRow !== null && openRow !== ref.current) openRow.close();
        openRow = ref.current;
      }}
      onSwipeableClose={() => {
        if (openRow === ref.current) openRow = null;
      }}
      renderRightActions={(_progress, _translation, methods) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete"
          onPress={() => {
            methods.close();
            onDelete();
          }}
          style={styles.action}>
          <Icon name="trash-outline" size={20} color={colors.onDanger} />
          <Text style={styles.label}>Delete</Text>
        </Pressable>
      )}>
      {children}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  action: {
    width: 88,
    height: '100%',
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  label: { ...type.meta, color: colors.onDanger, fontWeight: '600' },
});
