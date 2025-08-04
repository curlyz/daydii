import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useUser, useAuth } from '@clerk/clerk-expo';
import { useUIColors } from '../../hooks/useUIColors.hook';
import { useModalNavigation } from '../../contexts/ModalNavigation.context';
import AuthModal from '../../screens/auth/Auth.screen';
import * as Haptics from 'expo-haptics';

// Extract initials calculation to reduce complexity
const getUserInitials = (isSignedIn: boolean, user: unknown): string => {
  if (!isSignedIn || !user || typeof user !== 'object') {
    return '?';
  }

  const userObj = user as {
    firstName?: string;
    lastName?: string;
    emailAddresses?: Array<{ emailAddress: string }>;
  };

  if (userObj.firstName && userObj.lastName) {
    return `${userObj.firstName[0]}${userObj.lastName[0]}`.toUpperCase();
  }
  
  if (userObj.firstName) {
    return userObj.firstName[0].toUpperCase();
  }
  
  if (userObj.emailAddresses?.[0]?.emailAddress) {
    return userObj.emailAddresses[0].emailAddress[0].toUpperCase();
  }
  
  return '?';
};

const ClerkUserButton: React.FC = () => {
  const { isSignedIn, user } = useUser();
  const { signOut } = useAuth();
  const { presentModal } = useModalNavigation();
  const colors = useUIColors();

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!isSignedIn) {
      presentModal(<AuthModal />, 'auth');
    } else {
      // TODO: Show profile menu modal instead
      signOut();
    }
  };

  const initials = getUserInitials(isSignedIn, user);

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.backgroundPrimary }]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.avatar,
          { backgroundColor: colors.primary },
          !isSignedIn && styles.guestAvatar,
        ]}
      >
        <Text style={styles.initials}>{initials}</Text>
      </View>
      {!isSignedIn && (
        <View style={[styles.indicator, styles.indicatorColor]} />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    padding: 2,
    position: 'relative',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  guestAvatar: {
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderStyle: 'dashed',
  },
  initials: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
  },
  indicator: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#0F172A',
  },
  indicatorColor: {
    backgroundColor: '#10B981',
  },
});

export default ClerkUserButton;
