import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Image, Line, Polyline } from 'react-native-svg';
import { Award, ChevronRight } from 'lucide-react-native';
import { soundDNA } from '@/audio/sound-dna';
import { useListening } from '@/hooks/use-listening';
import { colors, Kicker } from '@/components/ui';

const flat = [0, 0, 0, 0, 0];

export function SoundDNA({ openAchievements }: { openAchievements: () => void }) {
  const { preferences, audio } = useListening();
  const history = audio?.soundHistory;
  const gains = history?.gains ?? flat;
  const minutes = Math.round((history?.seconds ?? 0) / 60);
  const hasHistory = Boolean(history?.seconds);
  const dna = useMemo(() => soundDNA(gains), [gains]);
  const name = preferences.name.trim() || 'My profile';
  const title = hasHistory ? dna.name : 'Still learning';
  return <Pressable accessibilityRole="button" accessibilityLabel={'Sound DNA, ' + name + ', ' + title + '. View achievements'}
    onPress={openAchievements} className="mb-6 overflow-hidden rounded-[27px] bg-[#15121e] px-4 pb-5 pt-5">
    <Kicker>SOUND DNA</Kicker>
    <View className="items-center">
      <Svg width="100%" height={284} viewBox="0 0 360 300">
        {[84, 112, 140].map(radius => <Circle key={radius} cx={180} cy={150} r={radius} fill="none" stroke="#3b304d" strokeWidth={1} strokeDasharray="3 7" />)}
        {dna.bars.map((length, index) => {
          const angle = index / dna.bars.length * Math.PI * 2 - Math.PI / 2;
          return <Line key={index} x1={180 + Math.cos(angle) * 57} y1={150 + Math.sin(angle) * 57}
            x2={180 + Math.cos(angle) * (57 + length)} y2={150 + Math.sin(angle) * (57 + length)}
            stroke={index % 3 === 0 ? '#c9baff' : '#9d7bff'} strokeWidth={2.5} strokeLinecap="round" />;
        })}
        <Circle cx={180} cy={150} r={48} fill="#251c37" />
        {preferences.avatarUri ? <>
          <Defs><ClipPath id="dna-avatar"><Circle cx={180} cy={150} r={46} /></ClipPath></Defs>
          <Image href={{ uri: preferences.avatarUri }} x={134} y={104} width={92} height={92}
            preserveAspectRatio="xMidYMid slice" clipPath="url(#dna-avatar)" />
        </> : <Polyline points="155,150 165,150 174,132 182,171 191,132 200,150 209,150" fill="none" stroke="#c8b9ff" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />}
      </Svg>
    </View>
    <Text className="mb-1 text-center text-sm font-semibold text-accent">{name}</Text>
    <Text className="text-center text-[21px] font-bold tracking-[-0.5px] text-ink">{title}</Text>
    <Text className="mb-5 mt-1 text-center text-xs leading-5 text-muted">{hasHistory ? dna.description
      : 'Track Bluetooth listening time to build your Sound DNA.'}</Text>
    {hasHistory && <View className="gap-3 border-t border-edge pt-4">
      {dna.traits.map(trait => <View key={trait.label} className="gap-1.5">
        <View className="flex-row justify-between"><Text className="text-xs text-ink">{trait.label}</Text><Text className="text-xs font-semibold text-accent">{trait.value}%</Text></View>
        <View className="h-1 overflow-hidden rounded-full bg-edge"><View className="h-full rounded-full bg-accent" style={{ width: trait.value + '%' }} /></View>
      </View>)}
      <Text className="text-center text-[11px] text-muted">Based on {minutes ? minutes + ' min' : 'less than 1 min'} of listening</Text>
    </View>}
    <View className="mt-5 flex-row items-center gap-2">
      <Award color={colors.accent} size={18} />
      <Text className="flex-1 text-sm font-semibold text-accent">View achievements</Text>
      <ChevronRight color={colors.accent} size={16} />
    </View>
  </Pressable>;
}
