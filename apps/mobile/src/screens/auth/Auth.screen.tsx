import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSSO } from '@clerk/clerk-expo';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import GlassCard from '../../components/ui/layout/Card';
import { GlassVStack } from '../../components/ui/layout/Stack';
import { GlassButton } from '../../components/ui/layout/Card';
import {
  GlassHeading,
  GlassText,
} from '../../components/ui/display/Typography';
import GlassSpacing from '../../components/ui/layout/Spacing';
import { useModalNavigation } from '../../contexts/ModalNavigation.context';
import AppLogo from '../../components/brand/AppLogo';

const AuthModal: React.FC = () => {
  const { dismissModal } = useModalNavigation();
  
  // Clerk SSO hook (replaces deprecated useOAuth)
  const { startSSOFlow } = useSSO();

  // Warm up browser for better performance
  useEffect(() => {
    WebBrowser.warmUpAsync();
    return () => {
      WebBrowser.coolDownAsync();
    };
  }, []);

  const handleGoogleSignIn = React.useCallback(async () => {
    try {
      const { createdSessionId, signIn, signUp, setActive } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl: Linking.createURL('/'),
      });

      if (createdSessionId) {
        setActive!({ session: createdSessionId });
        dismissModal(); // Close modal on successful sign in
      } else {
        // Handle additional authentication requirements
        console.log('Additional steps required:', { signIn, signUp });
      }
    } catch (err) {
      console.error('Google OAuth error:', err);
    }
  }, [startSSOFlow, dismissModal]);

  const handleAppleSignIn = React.useCallback(async () => {
    try {
      const { createdSessionId, signIn, signUp, setActive } = await startSSOFlow({
        strategy: 'oauth_apple',
        redirectUrl: Linking.createURL('/'),
      });

      if (createdSessionId) {
        setActive!({ session: createdSessionId });
        dismissModal(); // Close modal on successful sign in
      } else {
        // Handle additional authentication requirements
        console.log('Additional steps required:', { signIn, signUp });
      }
    } catch (err) {
      console.error('Apple OAuth error:', err);
    }
  }, [startSSOFlow, dismissModal]);

  const handleGuestMode = () => {
    // Close modal, let user continue as guest
    dismissModal();
  };

  return (
    <View style={styles.container}>
      <GlassCard variant="prominent" depth="deep" style={styles.modalCard}>
        <GlassVStack spacing="lg" style={styles.content}>
          {/* Header with Logo */}
          <View style={styles.header}>
            <AppLogo style={styles.logo} />
            <View style={styles.titleContainer}>
              <Ionicons
                name="person-outline"
                size={24}
                color="rgba(255, 255, 255, 0.8)"
              />
              <GlassHeading size="lg" style={styles.title}>
                Hey Anonymous!
              </GlassHeading>
            </View>
            <GlassText size="md" opacity={0.8} style={styles.subtitle}>
              You're crushing it as a guest, but imagine what you could do with
              superpowers...
            </GlassText>
          </View>

          {/* Social Authentication Buttons */}
          <GlassVStack spacing="md" style={styles.authButtons}>
            <GlassButton
              variant="prominent"
              onPress={handleGoogleSignIn}
              style={styles.authButton}
            >
              <View style={styles.buttonContent}>
                <Ionicons name="logo-google" size={20} color="#FFFFFF" />
                <GlassText
                  size="md"
                  weight="semibold"
                  style={styles.buttonText}
                >
                  Unlock with Google
                </GlassText>
                <Ionicons name="rocket-outline" size={16} color="#FFFFFF" />
              </View>
            </GlassButton>

            <GlassButton
              variant="prominent"
              onPress={handleAppleSignIn}
              style={styles.authButton}
            >
              <View style={styles.buttonContent}>
                <Ionicons name="logo-apple" size={20} color="#FFFFFF" />
                <GlassText
                  size="md"
                  weight="semibold"
                  style={styles.buttonText}
                >
                  Level up with Apple
                </GlassText>
                <Ionicons
                  name="trending-up-outline"
                  size={16}
                  color="#FFFFFF"
                />
              </View>
            </GlassButton>
          </GlassVStack>

          {/* Benefits with Icons */}
          <View style={styles.benefits}>
            <View style={styles.benefitItem}>
              <Ionicons
                name="moon-outline"
                size={16}
                color="rgba(255, 255, 255, 0.7)"
              />
              <GlassText size="sm" opacity={0.9} style={styles.benefitText}>
                Track sleep (finally know why you're tired)
              </GlassText>
            </View>
            <View style={styles.benefitItem}>
              <Ionicons
                name="fitness-outline"
                size={16}
                color="rgba(255, 255, 255, 0.7)"
              />
              <GlassText size="sm" opacity={0.9} style={styles.benefitText}>
                Build habits (become that person you admire)
              </GlassText>
            </View>
            <View style={styles.benefitItem}>
              <Ionicons
                name="sync-outline"
                size={16}
                color="rgba(255, 255, 255, 0.7)"
              />
              <GlassText size="sm" opacity={0.9} style={styles.benefitText}>
                Sync everywhere (flex on all your devices)
              </GlassText>
            </View>
          </View>

          {/* Guest Mode with Sass */}
          <GlassSpacing size="md">
            <GlassButton
              variant="ghost"
              onPress={handleGuestMode}
              style={styles.guestButton}
            >
              <View style={styles.guestButtonContent}>
                <GlassText size="sm" opacity={0.6}>
                  Nah, I'll stay mysterious
                </GlassText>
                <Ionicons
                  name="glasses-outline"
                  size={14}
                  color="rgba(255, 255, 255, 0.6)"
                />
              </View>
            </GlassButton>
          </GlassSpacing>

          {/* Legal with Character */}
          <View style={styles.legalContainer}>
            <GlassText size="xs" opacity={0.5} style={styles.legal}>
              By signing up, you agree we're not responsible for your sudden
              productivity boost
            </GlassText>
            <Ionicons
              name="trending-up"
              size={12}
              color="rgba(255, 255, 255, 0.5)"
            />
          </View>
        </GlassVStack>
      </GlassCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  modalCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  content: {
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 8,
  },
  logo: {
    marginBottom: 16,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
  },
  authButtons: {
    marginVertical: 8,
  },
  authButton: {
    minHeight: 56,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  buttonText: {
    color: '#FFFFFF',
  },
  benefits: {
    alignItems: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  benefitText: {
    textAlign: 'left',
    lineHeight: 20,
    flex: 1,
  },
  guestButton: {
    minHeight: 44,
  },
  guestButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legalContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  legal: {
    textAlign: 'center',
    lineHeight: 16,
  },
});

export default AuthModal;
