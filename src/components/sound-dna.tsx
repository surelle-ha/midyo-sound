import { useMemo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { soundDNA } from '@/audio/sound-dna';
import { useListening } from '@/hooks/use-listening';
import { Kicker } from '@/components/ui';

export function SoundDNA() {
  const { preferences } = useListening();
  const dna = useMemo(() => soundDNA(preferences.gains), [preferences.gains]);
  return <View className="mb-6 overflow-hidden rounded-[27px] bg-[#15121e] px-4 pb-5 pt-5">
    <Kicker>SOUND DNA</Kicker>
    <View accessible accessibilityLabel={'Sound fingerprint. ' + dna.name} className="items-center">
      <Svg width="100%" height={284} viewBox="0 0 360 300">
        {[84, 112, 140].map(radius => <Circle key={radius} cx={180} cy={150} r={radius} fill="none" stroke="#3b304d" strokeWidth={1} strokeDasharray="3 7" />)}
        {dna.bars.map((length, index) => {
          const angle = index / dna.bars.length * Math.PI * 2 - Math.PI / 2;
          return <Line key={index} x1={180 + Math.cos(angle) * 57} y1={150 + Math.sin(angle) * 57}
            x2={180 + Math.cos(angle) * (57 + length)} y2={150 + Math.sin(angle) * (57 + length)}
            stroke={index % 3 === 0 ? '#c9baff' : '#9d7bff'} strokeWidth={2.5} strokeLinecap="round" />;
        })}
        <Circle cx={180} cy={150} r={48} fill="#251c37" />
        <Polyline points="155,150 165,150 174,132 182,171 191,132 200,150 209,150" fill="none" stroke="#c8b9ff" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
    </View>
    <Text className="text-center text-[21px] font-bold tracking-[-0.5px] text-ink">{dna.name}</Text>
    <Text className="mb-5 mt-1 text-center text-xs leading-5 text-muted">{dna.description}</Text>
    <View className="gap-3 border-t border-edge pt-4">
      {dna.traits.map(trait => <View key={trait.label} className="gap-1.5">
        <View className="flex-row justify-between"><Text className="text-xs text-ink">{trait.label}</Text><Text className="text-xs font-semibold text-accent">{trait.value}%</Text></View>
        <View className="h-1 overflow-hidden rounded-full bg-edge"><View className="h-full rounded-full bg-accent" style={{ width: trait.value + '%' }} /></View>
      </View>)}
    </View>
    <Text className="mt-4 text-center text-[11px] text-muted">Your EQ settings, expressed as a signature.</Text>
  </View>;
}
