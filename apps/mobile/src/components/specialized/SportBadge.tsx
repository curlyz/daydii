import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SportType } from '../../types/sport';
interface GlassSportBadgeProps {
  sportType: SportType;
  size?: 'small' | 'medium' | 'large';
  variant?: 'default' | 'solid' | 'outline';
  showIcon?: boolean;
  style?: ViewStyle;
}

const GlassSportBadge: React.FC<GlassSportBadgeProps> = ({
  sportType,
  size = 'medium',
  variant = 'default',
  showIcon = true,
  style,
}) => {
  const getSportIcon = (
    sportType: SportType
  ): keyof typeof Ionicons.glyphMap => {
    const iconMap: Record<SportType, keyof typeof Ionicons.glyphMap> = {
      running: 'walk',
      cycling: 'bicycle',
      tennis: 'tennisball',
      basketball: 'basketball',
      volleyball: 'american-football',
      swimming: 'water',
      hiking: 'trail-sign',
      yoga: 'leaf',
      soccer: 'football',
      badminton: 'tennisball',
      table_tennis: 'tennisball',
      other: 'fitness',
    };
    return iconMap[sportType] || 'fitness';
  };

  const getSportColor = (sportType: SportType): string => {
    const colorMap: Record<SportType, string> = {
      running: '#FF6B35', // Energetic orange
      cycling: '#4ECDC4', // Turquoise
      tennis: '#FFE66D', // Yellow
      basketball: '#FF8B94', // Coral
      volleyball: '#95E1D3', // Mint
      swimming: '#3CBCCF', // Ocean blue
      hiking: '#8FBC8F', // Forest green
      yoga: '#DDA0DD', // Lavender
      soccer: '#90EE90', // Light green
      badminton: '#FFB347', // Peach
      table_tennis: '#87CEEB', // Sky blue
      other: '#C0C0C0', // Silver
    };
    return colorMap[sportType] || colorMap.other;
  };

  const formatSportName = (sportType: SportType): string => {
    const nameMap: Record<SportType, string> = {
      running: 'Running',
      cycling: 'Cycling',
      tennis: 'Tennis',
      basketball: 'Basketball',
      volleyball: 'Volleyball',
      swimming: 'Swimming',
      hiking: 'Hiking',
      yoga: 'Yoga',
      soccer: 'Soccer',
      badminton: 'Badminton',
      table_tennis: 'Table Tennis',
      other: 'Other',
    };
    return nameMap[sportType] || nameMap.other;
  };

  const sizeStyles = {
    small: {
      container: styles.smallContainer,
      text: styles.smallText,
      icon: 12,
    },
    medium: {
      container: styles.mediumContainer,
      text: styles.mediumText,
      icon: 14,
    },
    large: {
      container: styles.largeContainer,
      text: styles.largeText,
      icon: 16,
    },
  };

  const sportColor = getSportColor(sportType);
  const currentSize = sizeStyles[size];

  const getVariantStyles = () => {
    switch (variant) {
      case 'solid':
        return {
          backgroundColor: sportColor,
          borderColor: sportColor,
          textColor: '#FFFFFF',
          iconColor: '#FFFFFF',
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderColor: sportColor,
          textColor: sportColor,
          iconColor: sportColor,
        };
      default:
        return {
          backgroundColor: `${sportColor}20`, // 20% opacity
          borderColor: `${sportColor}40`, // 40% opacity
          textColor: sportColor,
          iconColor: sportColor,
        };
    }
  };

  const variantStyles = getVariantStyles();

  return (
    <View
      style={[
        styles.container,
        currentSize.container,
        {
          backgroundColor: variantStyles.backgroundColor,
          borderColor: variantStyles.borderColor,
        },
        style,
      ]}
    >
      {showIcon && (
        <Ionicons
          name={getSportIcon(sportType)}
          size={currentSize.icon}
          color={variantStyles.iconColor}
          style={styles.icon}
        />
      )}
      <Text
        style={[
          styles.text,
          currentSize.text,
          { color: variantStyles.textColor },
        ]}
      >
        {formatSportName(sportType)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
  },

  // Size variants
  smallContainer: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  mediumContainer: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  largeContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },

  // Text styles
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
  smallText: {
    fontSize: 11,
  },
  mediumText: {
    fontSize: 12,
  },
  largeText: {
    fontSize: 14,
  },

  // Icon
  icon: {
    marginRight: 4,
  },
});

export default GlassSportBadge;
