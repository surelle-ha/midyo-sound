export function soundDNA(values: number[]) {
  const gains = Array.from({ length: 5 }, (_, i) => Math.max(-12, Math.min(12, Number(values[i]) || 0)));
  const [bass, low, mid, high, treble] = gains;
  const spread = Math.max(...gains) - Math.min(...gains);
  let name = 'The Balanced Listener';
  let description = 'A little of everything. A sound that feels at home.';
  if (gains.every(value => Math.abs(value) < 0.6)) {
    name = 'The Purist'; description = 'Natural balance. Every detail as it comes.';
  } else if (bass >= 4 && bass > treble + 3 && mid < bass - 2) {
    name = 'The Bass Seeker'; description = 'Weighty lows. A rhythm you can feel.';
  } else if (mid >= 3 && mid >= bass && mid >= treble) {
    name = 'The Vocal Lover'; description = 'Clear voices. Stories brought to the front.';
  } else if (treble >= 3 && treble > bass + 2) {
    name = 'The Detail Hunter'; description = 'Crisp highs. A curiosity for every texture.';
  } else if (bass + low > high + treble + 3) {
    name = 'The Deep Listener'; description = 'Warm lows. Smooth mids. Relaxed highs.';
  } else if (spread >= 7) {
    name = 'The Explorer'; description = 'Bold contrasts. A sound that follows your curiosity.';
  }
  const percent = (value: number) => Math.round(Math.max(0, Math.min(100, value)));
  const traits = [
    { label: 'Bass preference', value: percent(50 + (bass + low) * 2.1) },
    { label: 'Vocal clarity', value: percent(50 + mid * 3 + high) },
    { label: 'Treble preference', value: percent(50 + (high + treble) * 2.1) },
    { label: 'Sound warmth', value: percent(50 + (bass + low - high - treble) * 1.7) },
  ];
  const seed = gains.reduce((sum, value, index) => sum + (value + 12) * (index + 7), 0);
  const bars = Array.from({ length: 120 }, (_, index) => {
    const phase = index / 120 * Math.PI * 2;
    const blend = gains[Math.floor(index / 24)] / 12;
    return Math.min(78, 18 + (1 + Math.sin(phase * 3 + seed / 40)) * 20 +
      (1 + Math.cos(phase * 7 + seed / 23)) * 7 + (blend + 1) * 15);
  });
  return { name, description, traits, bars };
}
