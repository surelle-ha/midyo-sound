import { batteryPart, type DeviceKind, type Telemetry } from '@/bluetooth/telemetry';

// Specific form factors are useful when a device publishes only a generic audio class.
const inEar = /ear\s?buds?|ear\s?phones?|in[ -]ear|air\s?pods?\b(?!\s*max)|\btws\b|\bbuds?\d*\b|\bwf[ -]?\d|\bwfc\d|\br[56]0i\b|\bp[234]0i\b|\ba[234]0i\b|\bspace a40\b|\bliberty\s*\d|\belite (?:[3478]|10|65t|75t|85t)\b/i;
const overEar = /\bair\s?pods?\s*max\b|\b(?:over|on)[ -]ear\b|head\s?phones?|\bwh[ -]?\d|\bwhch\d|\blife q\d|\bspace (?:one|q45)\b|\bquietcomfort (?:ultra )?headphones\b/i;

export function detectDeviceKind(telemetry?: Telemetry, ...names: (string | undefined)[]): DeviceKind | undefined {
  if (telemetry?.kind === 'earbuds' || telemetry?.batteries.some(({ label }) => batteryPart(label))) return 'earbuds';

  const descriptions = [...names, telemetry?.details.find(({ label }) => label === 'Model')?.value];
  if (descriptions.some((value) => value && inEar.test(value))) return 'earbuds';
  if (telemetry?.kind === 'headphones' || descriptions.some((value) => value && overEar.test(value))) return 'headphones';
}
