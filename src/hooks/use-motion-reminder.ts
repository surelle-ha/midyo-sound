import { Pedometer } from 'expo-sensors';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

type Motion = 'walking' | 'running';

export function useMotionReminder(enabled: boolean) {
  const [motion, setMotion] = useState<Motion | null>(null);

  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    let disposed = false;
    let subscription: ReturnType<typeof Pedometer.watchStepCount> | undefined;
    let expires: ReturnType<typeof setTimeout> | undefined;
    let latest = 0;
    let points: { time: number; steps: number }[] = [];
    let version = 0;

    function stop() {
      version += 1;
      subscription?.remove();
      subscription = undefined;
      clearTimeout(expires);
      latest = 0;
      points = [];
      if (!disposed) setMotion(null);
    }

    async function start() {
      const request = ++version;
      const available = await Pedometer.isAvailableAsync().catch(() => false);
      const permission = available ? await Pedometer.getPermissionsAsync().catch(() => null) : null;
      if (disposed || request !== version || !permission?.granted || AppState.currentState !== 'active') return;
      subscription = Pedometer.watchStepCount(({ steps }) => {
        if (steps <= latest) return;
        const time = Date.now();
        points = points.filter((point) => time - point.time <= 8000);
        points.push({ time, steps });
        latest = steps;
        if (points.length >= 3) {
          const first = points[0];
          const span = time - first.time;
          if (span >= 900) setMotion((steps - first.steps) * 60000 / span >= 150 ? 'running' : 'walking');
        }
        clearTimeout(expires);
        expires = setTimeout(() => {
          points = [];
          setMotion(null);
        }, 7000);
      });
    }

    const state = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        if (!subscription) void start();
      } else {
        stop();
      }
    });
    if (AppState.currentState === 'active') void start();
    return () => {
      stop();
      disposed = true;
      state.remove();
    };
  }, [enabled]);

  return enabled ? motion : null;
}
