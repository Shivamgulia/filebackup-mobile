import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { Icon } from './Icon';
import { colors, spacing, type } from '../theme';

const ACTION_WIDTH = 88;
const clamp = (n: number) => Math.max(-ACTION_WIDTH, Math.min(0, n));

type RowHandle = { token: object; close: () => void };

let openRow: RowHandle | null = null;

/** Close the row revealed by a swipe, if any. */
export function closeOpenSwipeable() {
  openRow?.close();
  openRow = null;
}

/**
 * Swipe left to reveal Delete; tapping it asks the caller to confirm.
 * Driven by the responder system, so no gesture library is involved: the drag
 * only takes over once it is clearly horizontal, which leaves taps, long
 * presses and vertical list scrolling alone. The row settles with a spring and
 * the trash icon grows in as the red panel is uncovered, like iOS Mail.
 */
export function SwipeableRow({
  children,
  onDelete,
  enabled = true,
}: {
  children: ReactNode;
  onDelete: () => void;
  enabled?: boolean;
}) {
  const [tx] = useState(() => new Animated.Value(0));
  const [isOpen, setOpen] = useState(false);
  const [token] = useState(() => ({}));
  const touch = useRef({ x: 0, y: 0 });
  const track = useRef({ x: 0, t: 0 });
  const velocity = useRef(0);
  const last = useRef(0);

  // A row can unmount while open (FlatList recycling); drop the stale handle.
  useEffect(
    () => () => {
      if (openRow?.token === token) openRow = null;
    },
    [token],
  );

  const close = useCallback(() => {
    setOpen(false);
    if (openRow?.token === token) openRow = null;
    Animated.spring(tx, { toValue: 0, ...spring }).start();
  }, [token, tx]);

  const open = useCallback(
    (v = 0) => {
      setOpen(true);
      if (openRow?.token !== token) openRow?.close();
      openRow = { token, close };
      Animated.spring(tx, { toValue: -ACTION_WIDTH, velocity: v, ...spring }).start();
    },
    [close, token, tx],
  );

  function startDrag(e: GestureResponderEvent) {
    touch.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
  }

  // Capture only a clear horizontal drag; taps and vertical scroll pass through.
  function wantsDrag(e: GestureResponderEvent) {
    if (!enabled) return false;
    const dx = e.nativeEvent.pageX - touch.current.x;
    const dy = e.nativeEvent.pageY - touch.current.y;
    return Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy);
  }

  function onGrant(e: GestureResponderEvent) {
    last.current = isOpen ? -ACTION_WIDTH : 0;
    velocity.current = 0;
    track.current = { x: e.nativeEvent.pageX, t: e.nativeEvent.timestamp };
    if (openRow?.token !== token) openRow?.close();
  }

  function onMove(e: GestureResponderEvent) {
    const { pageX, timestamp } = e.nativeEvent;
    const dt = timestamp - track.current.t;
    if (dt > 0) velocity.current = (pageX - track.current.x) / dt;
    track.current = { x: pageX, t: timestamp };

    last.current = clamp((isOpen ? -ACTION_WIDTH : 0) + (pageX - touch.current.x));
    tx.setValue(last.current);
  }

  function settle() {
    // A fling in either direction wins; otherwise the half-way point decides.
    const v = velocity.current;
    if (v < -0.4 || (last.current < -ACTION_WIDTH / 2 && v < 0.4)) open(v * 1000);
    else close();
  }

  const actionScale = tx.interpolate({
    inputRange: [-ACTION_WIDTH, 0],
    outputRange: [1, 0.7],
    extrapolate: 'clamp',
  });

  return (
    <View
      style={styles.container}
      onTouchStart={startDrag}
      onMoveShouldSetResponderCapture={wantsDrag}
      onResponderTerminationRequest={() => false}
      onResponderGrant={onGrant}
      onResponderMove={onMove}
      onResponderRelease={settle}
      onResponderTerminate={settle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete"
        pointerEvents={isOpen ? 'auto' : 'none'}
        onPress={() => {
          close();
          onDelete();
        }}
        style={styles.action}>
        <Animated.View style={[styles.actionInner, { transform: [{ scale: actionScale }] }]}>
          <Icon name="trash-outline" size={20} color={colors.onDanger} />
          <Text style={styles.label}>Delete</Text>
        </Animated.View>
      </Pressable>

      <Animated.View style={[styles.content, { transform: [{ translateX: tx }] }]}>
        {children}
      </Animated.View>

      {isOpen && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close actions"
          onPress={close}
          style={styles.closeArea}
        />
      )}
    </View>
  );
}

const spring = { stiffness: 340, damping: 32, mass: 0.9, useNativeDriver: true } as const;

const styles = StyleSheet.create({
  container: { backgroundColor: colors.card },
  content: { backgroundColor: colors.card },
  action: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: ACTION_WIDTH,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionInner: { alignItems: 'center', gap: spacing.xs },
  label: { ...type.meta, color: colors.onDanger, fontWeight: '600' },
  closeArea: { position: 'absolute', top: 0, bottom: 0, left: 0, right: ACTION_WIDTH },
});
