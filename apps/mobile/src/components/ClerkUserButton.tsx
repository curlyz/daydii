import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useUser, useAuth } from '@clerk/clerk-expo';
import { useUIColors } from '../hooks/useUIColors';

const ClerkUserButton: React.FC = () => {
  const { isSignedIn, user } = useUser();
  const { signOut } = useAuth();
  const colors = useUIColors();

  if (!isSignedIn) {
    return (
      <TouchableOpacity
        style={[styles.container, { backgroundColor: colors.backgroundColor }]}
      >
        <View style={[styles.avatar, { backgroundColor: colors.borderColor }]}>
          <Text style={[styles.initials, { color: colors.textColor }]}>?</Text>
        </View>
      </TouchableOpacity>
    );
  }

  const initials =
    user?.firstName && user?.lastName
      ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
      : user?.firstName
        ? user.firstName[0].toUpperCase()
        : user?.emailAddresses[0]?.emailAddress[0].toUpperCase() || '?';

  const handlePress = () => {
    // For now, just sign out on press
    // In a real app, you'd show a profile menu
    signOut();
  };

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.backgroundColor }]}
      onPress={handlePress}
    >
      <View style={[styles.avatar, { backgroundColor: colors.borderColor }]}>
        <Text style={[styles.initials, { color: colors.textColor }]}>
          {initials}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    padding: 2,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    fontSize: 18,
    fontWeight: '600',
  },
});

export default ClerkUserButton;
