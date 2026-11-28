export type BatterySample = { time: number; level: number; seconds: number; source?: string };

export function predictBattery(samples: BatterySample[], level?: number | null, source?: string) {
  if (level == null) return null;
  const readings = samples.filter(sample => !sample.source || sample.source === source);
  let latest = readings.at(-1);
  if (!latest) return null;

  // Work backwards within the current discharge cycle. A charge or history
  // reset makes readings before that boundary unsuitable for this estimate.
  let baseline = latest;
  for (let i = readings.length - 2; i >= 0; i--) {
    const earlier = readings[i];
    if (earlier.level < baseline.level || earlier.seconds > baseline.seconds) {
      const duration = latest.seconds - baseline.seconds;
      if (duration >= 300 && baseline.level > latest.level) break;
      // Reuse the most recent measured discharge cycle after a recharge.
      latest = earlier;
    }
    baseline = earlier;
  }
  const duration = latest.seconds - baseline.seconds;
  const drop = baseline.level - latest.level;
  if (duration < 300 || drop <= 0) return null;
  const rate = drop * 3600 / duration;
  return { rate, hours: level / rate, minutesObserved: Math.floor(duration / 60) };
}
