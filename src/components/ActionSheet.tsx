import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { Icon, type IconName } from './Icon';
import { ListRow } from './ListRow';
import { ListSection } from './ListSection';
import { colors, radius, spacing, type } from '../theme';

export type SheetAction = {
  label: string;
  icon: IconName;
  onPress: () => void;
  destructive?: boolean;
};

/** Bottom action sheet: dimmed scrim, spring entrance, grouped rows. */
export function ActionSheet({
  visible,
  title,
  subtitle,
  actions,
  onClose,
  onClosed,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  actions: SheetAction[];
  onClose: () => void;
  /** Fires after the exit animation; use it to clear the sheet's data. */
  onClosed?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  const [mounted, setMounted] = useState(visible);
  const onClosedRef = useRef(onClosed);

  // Mount during render (not in the effect) so the entrance animates the first frame.
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    onClosedRef.current = onClosed;
  }, [onClosed]);

  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      Animated.spring(progress, {
        toValue: 1,
        damping: 24,
        stiffness: 260,
        mass: 0.9,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(progress, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setMounted(false);
          onClosedRef.current?.();
        }
      });
    }
  }, [visible, mounted, progress]);

  if (!mounted) return null;

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, { opacity: progress }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            style={StyleSheet.absoluteFill}
            onPress={onClose}
          />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              paddingBottom: insets.bottom + spacing.sm,
              transform: [
                {
                  translateY: reduceMotion
                    ? 0
                    : progress.interpolate({ inputRange: [0, 1], outputRange: [480, 0] }),
                },
              ],
            },
          ]}>
          <View style={styles.grabber} />
          <View style={styles.head}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {subtitle !== undefined && <Text style={type.meta}>{subtitle}</Text>}
          </View>

          <ListSection>
            {actions.map((action, index) => (
              <ListRow
                key={action.label}
                divider={index > 0}
                onPress={() => {
                  onClose();
                  action.onPress();
                }}
                style={styles.row}>
                <View style={[styles.iconWrap, action.destructive && styles.iconWrapDanger]}>
                  <Icon
                    name={action.icon}
                    size={18}
                    color={action.destructive ? colors.danger : colors.primary}
                  />
                </View>
                <Text style={[styles.actionLabel, action.destructive && styles.destructive]}>
                  {action.label}
                </Text>
              </ListRow>
            ))}
          </ListSection>

          <ListSection style={styles.cancelCard}>
            <ListRow onPress={onClose}>
              <Text style={styles.cancelLabel}>Cancel</Text>
            </ListRow>
          </ListSection>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  scrim: { backgroundColor: colors.scrim },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  head: { gap: spacing.xs, marginBottom: spacing.lg },
  title: { ...type.headline },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start', // ListRow centers by default; keep every label on the same left edge.
    gap: spacing.xl,
    paddingVertical: spacing.lg,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapDanger: { backgroundColor: colors.dangerSoft },
  actionLabel: { ...type.headline },
  destructive: { color: colors.danger },
  cancelCard: { marginTop: spacing.md },
  cancelLabel: { ...type.headline, color: colors.primary, width: '100%', textAlign: 'center' },
});
