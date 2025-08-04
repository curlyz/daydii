import React, { useEffect, useState } from 'react';
import { logger } from '@/services/logger';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSSO } from '@clerk/clerk-expo';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import GlassCard from '@/components/ui/layout/Card';
import { GlassVStack } from '@/components/ui/layout/Stack';
import { GlassHeading, GlassText } from '@/components/ui/display/Typography';
import { useModalNavigation } from '@/contexts/ModalNavigation.context';
import { useUIColors } from '@/hooks/useUIColors.hook';
import AppLogo from '@/components/brand/AppLogo';

const AuthModal: React.FC = () => {
  const { dismissModal } = useModalNavigation();
  const colors = useUIColors();
  const [loadingState, setLoadingState] = useState<'google' | 'apple' | null>(
    null
  );

  // Clerk SSO hook
  const { startSSOFlow } = useSSO();

  // Animation values
  const modalScale = useSharedValue(0.8);
  const modalOpacity = useSharedValue(0);
  const backdropOpacity = useSharedValue(0);
  const spinValue = useSharedValue(0);

  // Warm up browser for better performance
  useEffect(() => {
    WebBrowser.warmUpAsync();

    // Entrance animation
    modalScale.value = withSpring(1, { damping: 20, stiffness: 300 });
    modalOpacity.value = withTiming(1, { duration: 300 });
    backdropOpacity.value = withTiming(1, { duration: 400 });

    return () => {
      WebBrowser.coolDownAsync();
    };
  }, [modalScale, modalOpacity, backdropOpacity]);

  // Animation styles
  const animatedModalStyle = useAnimatedStyle(() => ({
    transform: [{ scale: modalScale.value }],
    opacity: modalOpacity.value,
  }));

  const animatedBackdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const animatedSpinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinValue.value * 360}deg` }],
  }));

  const handleGoogleSignIn = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setLoadingState('google');

      // Start spinning animation
      spinValue.value = withRepeat(
        withTiming(1, { duration: 1000 }),
        -1,
        false
      );

      const { createdSessionId, signIn, signUp, setActive } =
        await startSSOFlow({
          strategy: 'oauth_google',
          redirectUrl: Linking.createURL('/'),
        });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        dismissModal();
      } else if (signIn || signUp) {
        logger.debug('Additional steps required', { signIn: !!signIn, signUp: !!signUp });
      }
    } catch (err: unknown) {
      logger.error('Google OAuth error', err instanceof Error ? err : new Error(String(err)));
      // TODO: Show toast notification
    } finally {
      setLoadingState(null);
      spinValue.value = 0;
    }
  };

  const handleAppleSignIn = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setLoadingState('apple');

      // Start spinning animation
      spinValue.value = withRepeat(
        withTiming(1, { duration: 1000 }),
        -1,
        false
      );

      const { createdSessionId, signIn, signUp, setActive } =
        await startSSOFlow({
          strategy: 'oauth_apple',
          redirectUrl: Linking.createURL('/'),
        });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        dismissModal();
      } else if (signIn || signUp) {
        logger.debug('Additional steps required', { signIn: !!signIn, signUp: !!signUp });
      }
    } catch (err: unknown) {
      logger.error('Apple OAuth error', err instanceof Error ? err : new Error(String(err)));
      // TODO: Show toast notification
    } finally {
      setLoadingState(null);
      spinValue.value = 0;
    }
  };

  const handleGuestMode = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    dismissModal();
  };

  const handleDismiss = () => {
    modalScale.value = withSpring(0.8, { damping: 20, stiffness: 300 });
    modalOpacity.value = withTiming(0, { duration: 200 });
    backdropOpacity.value = withTiming(0, { duration: 300 });

    setTimeout(() => {
      dismissModal();
    }, 300);
  };

  return (
    <View style={styles.container}>
      {/* Backdrop with blur */}
      <TouchableOpacity
        style={StyleSheet.absoluteFill}
        activeOpacity={1}
        onPress={handleDismiss}
      >
        <Animated.View style={[StyleSheet.absoluteFill, animatedBackdropStyle]}>
          <BlurView
            intensity={40}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </TouchableOpacity>

      {/* Modal Content */}
      <View style={styles.modalContainer}>
        <Animated.View style={animatedModalStyle}>
          <GlassCard variant="prominent" depth={4} style={styles.modalCard}>
            <GlassVStack spacing="xl" style={styles.content}>
              {/* Header */}
              <View style={styles.header}>
                <AppLogo style={styles.logo} />
                <GlassHeading variant="hero" style={styles.title}>
                  Welcome Back
                </GlassHeading>
                <GlassText variant="body" opacity={0.8} style={styles.subtitle}>
                  Continue your wellness journey
                </GlassText>
              </View>

              {/* OAuth Buttons */}
              <GlassVStack spacing="md" style={styles.authSection}>
                {/* Google Button */}
                <TouchableOpacity
                  style={[
                    styles.authButton,
                    { backgroundColor: colors.backgroundPrimary },
                    loadingState === 'google' && styles.authButtonLoading,
                  ]}
                  onPress={handleGoogleSignIn}
                  disabled={loadingState !== null}
                  activeOpacity={0.8}
                >
                  <View style={styles.buttonContent}>
                    {loadingState === 'google' ? (
                      <Animated.View
                        style={[styles.loadingSpinner, animatedSpinStyle]}
                      >
                        <Ionicons
                          name="refresh"
                          size={20}
                          color="rgba(255, 255, 255, 0.9)"
                        />
                      </Animated.View>
                    ) : (
                      <Ionicons
                        name="logo-google"
                        size={20}
                        color="rgba(255, 255, 255, 0.9)"
                      />
                    )}
                    <GlassText
                      variant="body"
                      weight="600"
                      style={styles.buttonText}
                    >
                      Continue with Google
                    </GlassText>
                  </View>
                </TouchableOpacity>

                {/* Apple Button */}
                <TouchableOpacity
                  style={[
                    styles.authButton,
                    { backgroundColor: colors.backgroundPrimary },
                    loadingState === 'apple' && styles.authButtonLoading,
                  ]}
                  onPress={handleAppleSignIn}
                  disabled={loadingState !== null}
                  activeOpacity={0.8}
                >
                  <View style={styles.buttonContent}>
                    {loadingState === 'apple' ? (
                      <Animated.View
                        style={[styles.loadingSpinner, animatedSpinStyle]}
                      >
                        <Ionicons
                          name="refresh"
                          size={20}
                          color="rgba(255, 255, 255, 0.9)"
                        />
                      </Animated.View>
                    ) : (
                      <Ionicons
                        name="logo-apple"
                        size={20}
                        color="rgba(255, 255, 255, 0.9)"
                      />
                    )}
                    <GlassText
                      variant="body"
                      weight="600"
                      style={styles.buttonText}
                    >
                      Continue with Apple
                    </GlassText>
                  </View>
                </TouchableOpacity>
              </GlassVStack>

              {/* Divider */}
              <View style={styles.divider}>
                <View
                  style={[
                    styles.dividerLine,
                    { backgroundColor: colors.backgroundPrimary },
                  ]}
                />
                <GlassText
                  variant="caption"
                  opacity={0.6}
                  style={styles.dividerText}
                >
                  or
                </GlassText>
                <View
                  style={[
                    styles.dividerLine,
                    { backgroundColor: colors.backgroundPrimary },
                  ]}
                />
              </View>

              {/* Guest Mode */}
              <TouchableOpacity
                style={styles.guestButton}
                onPress={handleGuestMode}
                activeOpacity={0.7}
              >
                <View style={styles.guestContent}>
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color="rgba(255, 255, 255, 0.7)"
                  />
                  <GlassText
                    variant="body"
                    opacity={0.8}
                    style={styles.guestText}
                  >
                    Continue as Guest
                  </GlassText>
                  <Ionicons
                    name="arrow-forward"
                    size={16}
                    color="rgba(255, 255, 255, 0.5)"
                  />
                </View>
                <GlassText
                  variant="caption"
                  opacity={0.6}
                  style={styles.guestDescription}
                >
                  Limited features, no sync across devices
                </GlassText>
              </TouchableOpacity>

              {/* Footer */}
              <View style={styles.footer}>
                <GlassText
                  variant="caption"
                  opacity={0.5}
                  style={styles.legalText}
                >
                  By continuing, you agree to our Terms of Service and Privacy
                  Policy
                </GlassText>
              </View>
            </GlassVStack>
          </GlassCard>
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  content: {
    padding: 32,
  },
  header: {
    alignItems: 'center',
  },
  logo: {
    marginBottom: 24,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    textAlign: 'center',
  },
  authSection: {
    width: '100%',
  },
  authButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  authButtonLoading: {
    opacity: 0.7,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  buttonText: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  loadingSpinner: {
    // Animation will be added later
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginVertical: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    opacity: 0.2,
  },
  dividerText: {
    paddingHorizontal: 4,
  },
  guestButton: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderStyle: 'dashed',
  },
  guestContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  guestText: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  guestDescription: {
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 8,
  },
  legalText: {
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
});

export default AuthModal;
