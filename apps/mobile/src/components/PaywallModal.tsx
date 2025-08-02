import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePurchases } from '../contexts/PurchasesContext';
import { GlassCard } from './GlassCard';
import LivingGradient from './LivingGradient';
import { useBackground } from '../contexts/BackgroundContext';

interface PaywallModalProps {
  visible: boolean;
  onClose: () => void;
  feature?: string;
  highlightTier?: 'premium' | 'pro';
}

export const PaywallModal: React.FC<PaywallModalProps> = ({ 
  visible, 
  onClose, 
  feature,
  highlightTier = 'premium'
}) => {
  const { offerings, purchasePackage, isLoading, restorePurchases } = usePurchases();
  const { currentGradient } = useBackground();

  const handlePurchase = async (packageToPurchase: any) => {
    const success = await purchasePackage(packageToPurchase);
    if (success) {
      Alert.alert(
        'Success!',
        'Welcome to premium! Enjoy all the exclusive features.',
        [{ text: 'Continue', onPress: onClose }]
      );
    }
  };

  const handleRestore = async () => {
    try {
      await restorePurchases();
      Alert.alert('Success', 'Purchases restored successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to restore purchases. Please try again.');
    }
  };

  const features = {
    premium: [
      'Advanced sleep analytics',
      'Unlimited focus sessions',
      'Habit streak insights',
      'Premium sports clubs',
      'Export your data',
      'Custom themes',
      'Detailed statistics',
      'Priority email support'
    ],
    pro: [
      'Everything in Premium',
      'AI-powered recommendations',
      'Advanced coaching insights',
      'Beta feature access',
      'Team collaboration',
      'Priority phone support',
      'Custom integrations'
    ]
  };

  if (!offerings) return null;

  return (
    <Modal 
      visible={visible} 
      animationType="slide" 
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <LivingGradient gradient={currentGradient} style={styles.background} />
        
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={24} color="rgba(255, 255, 255, 0.8)" />
            </TouchableOpacity>
            
            <Text style={styles.title}>Unlock Premium</Text>
            <Text style={styles.subtitle}>
              {feature ? `Get access to ${feature} and more` : 'Transform your daily routine with premium features'}
            </Text>
          </View>

          {/* Feature Lists */}
          <View style={styles.featuresContainer}>
            <GlassCard style={[
              styles.tierCard,
              highlightTier === 'premium' && styles.highlightedCard
            ]}>
              <View style={styles.tierHeader}>
                <Ionicons name="star" size={24} color="#FFD700" />
                <Text style={styles.tierTitle}>Premium</Text>
                <Text style={styles.tierSubtitle}>Perfect for individuals</Text>
              </View>
              
              <View style={styles.featuresList}>
                {features.premium.map((feature, index) => (
                  <View key={index} style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#4ADE80" />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>
            </GlassCard>

            <GlassCard style={[
              styles.tierCard,
              highlightTier === 'pro' && styles.highlightedCard
            ]}>
              <View style={styles.tierHeader}>
                <Ionicons name="diamond" size={24} color="#8B5CF6" />
                <Text style={styles.tierTitle}>Pro</Text>
                <Text style={styles.tierSubtitle}>For power users</Text>
              </View>
              
              <View style={styles.featuresList}>
                {features.pro.map((feature, index) => (
                  <View key={index} style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#8B5CF6" />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>
            </GlassCard>
          </View>

          {/* Pricing Options */}
          <View style={styles.pricingContainer}>
            {offerings.availablePackages.map((pkg) => (
              <TouchableOpacity
                key={pkg.identifier}
                style={[
                  styles.packageButton,
                  pkg.identifier.includes('yearly') && styles.popularPackage
                ]}
                onPress={() => handlePurchase(pkg)}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                {pkg.identifier.includes('yearly') && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularBadgeText}>Most Popular</Text>
                  </View>
                )}
                
                <View style={styles.packageInfo}>
                  <Text style={styles.packageTitle}>{pkg.storeProduct.title}</Text>
                  <Text style={styles.packageDescription}>
                    {pkg.storeProduct.description}
                  </Text>
                </View>
                
                <View style={styles.packagePricing}>
                  <Text style={styles.packagePrice}>
                    {pkg.storeProduct.priceString}
                  </Text>
                  {pkg.identifier.includes('yearly') && (
                    <Text style={styles.saveText}>Save 40%</Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.restoreButton} onPress={handleRestore}>
              <Text style={styles.restoreButtonText}>Restore Purchases</Text>
            </TouchableOpacity>
            
            <Text style={styles.footerText}>
              • Cancel anytime{'\n'}
              • No hidden fees{'\n'}
              • All features included
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 24,
    alignItems: 'center',
    paddingTop: 60,
  },
  closeButton: {
    position: 'absolute',
    top: 60,
    right: 24,
    zIndex: 1,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
  },
  featuresContainer: {
    paddingHorizontal: 24,
    gap: 16,
    marginBottom: 32,
  },
  tierCard: {
    padding: 20,
  },
  highlightedCard: {
    borderColor: '#FFD700',
    borderWidth: 2,
  },
  tierHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  tierTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 8,
  },
  tierSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  featuresList: {
    gap: 8,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    flex: 1,
  },
  pricingContainer: {
    paddingHorizontal: 24,
    gap: 12,
    marginBottom: 32,
  },
  packageButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    padding: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  popularPackage: {
    borderColor: '#FFD700',
    borderWidth: 2,
  },
  popularBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#FFD700',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderBottomLeftRadius: 8,
  },
  popularBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#000000',
  },
  packageInfo: {
    flex: 1,
    marginBottom: 8,
  },
  packageTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  packageDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  packagePricing: {
    alignItems: 'flex-end',
  },
  packagePrice: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  saveText: {
    fontSize: 12,
    color: '#4ADE80',
    fontWeight: '600',
    marginTop: 2,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },
  restoreButton: {
    marginBottom: 20,
  },
  restoreButtonText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    textDecorationLine: 'underline',
  },
  footerText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 20,
  },
});