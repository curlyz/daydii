import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  SharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useUIColors } from '@/hooks/useUIColors.hook';
import GlassCard from '@/components/ui/layout/Card';
import { Icon } from '@/components';

type FocusSound =
  | 'lofi_hip_hop'
  | 'binaural_beats'
  | 'ambient'
  | 'nature'
  | 'off';

interface FocusVibeSelectorProps {
  focusSound: FocusSound;
  onSoundChange: (sound: FocusSound) => void;
  onPreviewPlay: (sound: FocusSound) => void;
  vibeScales: Record<FocusSound, SharedValue<number>>;
}

const FOCUS_VIBES: Array<{
  key: FocusSound;
  label: string;
  icon: string;
  description: string;
}> = [
  {
    key: 'lofi_hip_hop',
    label: 'Lo-Fi Hip Hop',
    icon: 'music',
    description: 'Relaxed beats for coding',
  },
  {
    key: 'binaural_beats',
    label: 'Binaural Beats',
    icon: 'wave-square',
    description: 'Brain wave entrainment',
  },
  {
    key: 'ambient',
    label: 'Ambient',
    icon: 'cloud',
    description: 'Atmospheric soundscapes',
  },
  {
    key: 'nature',
    label: 'Nature',
    icon: 'leaf',
    description: 'Forest & rain sounds',
  },
  {
    key: 'off',
    label: 'Silence',
    icon: 'volume-x',
    description: 'Pure focus mode',
  },
];

const forceHaptic = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
};

interface VibeCardProps {
  vibe: {
    key: FocusSound;
    label: string;
    icon: string;
    description: string;
  };
  isSelected: boolean;
  onPress: (sound: FocusSound) => void;
  onLongPress: (sound: FocusSound) => void;
  vibeScale: SharedValue<number>;
  uiColors: ReturnType<typeof useUIColors>;
}

const VibeCard = React.memo<VibeCardProps>(
  ({ vibe, isSelected, onPress, onLongPress, vibeScale, uiColors }) => {
    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: vibeScale.value }],
    }));

    return (
      <Animated.View style={animatedStyle}>
        <TouchableOpacity
          onPress={() => onPress(vibe.key)}
          onLongPress={() => onLongPress(vibe.key)}
          delayLongPress={500}
        >
          <GlassCard
            variant={isSelected ? 'primary' : 'default'}
            style={
              [
                styles.vibeCard,
                {
                  borderColor: isSelected
                    ? uiColors.colors.accent.primary
                    : 'transparent',
                  borderWidth: isSelected ? 2 : 0,
                },
              ] as ViewStyle[]
            }
          >
            <Icon
              name={vibe.icon as import('@/components/icons/IconManager').IconName}
              size={24}
              color={
                isSelected
                  ? uiColors.colors.accent.primary
                  : uiColors.text.secondary
              }
            />
            <Text
              style={[
                styles.vibeLabel,
                {
                  color: isSelected
                    ? uiColors.text.primary
                    : uiColors.text.secondary,
                },
              ]}
            >
              {vibe.label}
            </Text>
            <Text
              style={[
                styles.vibeDescription,
                { color: uiColors.text.tertiary },
              ]}
            >
              {vibe.description}
            </Text>
          </GlassCard>
        </TouchableOpacity>
      </Animated.View>
    );
  }
);

VibeCard.displayName = 'VibeCard';

const FocusVibeSelector = React.memo<FocusVibeSelectorProps>(
  ({ focusSound, onSoundChange, onPreviewPlay, vibeScales }) => {
    const uiColors = useUIColors();

    const handleVibePress = (sound: FocusSound) => {
      forceHaptic();
      onSoundChange(sound);
    };

    const handleVibeLongPress = (sound: FocusSound) => {
      if (sound !== 'off') {
        forceHaptic();
        onPreviewPlay(sound);

        // Animate the pressed vibe card
        vibeScales[sound].value = withSpring(
          0.95,
          {
            duration: 150,
          },
          () => {
            vibeScales[sound].value = withSpring(1, { duration: 200 });
          }
        );
      }
    };

    return (
      <View style={styles.vibeSelectorContainer}>
        <Text style={[styles.sectionTitle, { color: uiColors.text.primary }]}>
          Focus Vibe
        </Text>

        <View style={styles.vibeGrid}>
          {FOCUS_VIBES.map(vibe => (
            <VibeCard
              key={vibe.key}
              vibe={vibe}
              isSelected={focusSound === vibe.key}
              onPress={handleVibePress}
              onLongPress={handleVibeLongPress}
              vibeScale={vibeScales[vibe.key]}
              uiColors={uiColors}
            />
          ))}
        </View>

        <Text style={[styles.hintText, { color: uiColors.text.tertiary }]}>
          Tap to select • Long press to preview
        </Text>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  vibeSelectorContainer: {
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  vibeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  vibeCard: {
    width: 100,
    height: 100,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vibeLabel: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 2,
  },
  vibeDescription: {
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 12,
  },
  hintText: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
  },
});

FocusVibeSelector.displayName = 'FocusVibeSelector';

export default FocusVibeSelector;
