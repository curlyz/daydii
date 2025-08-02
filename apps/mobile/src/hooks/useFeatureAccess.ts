import { usePurchases } from '../contexts/PurchasesContext';
import { useUser } from '../contexts/UserContext';

export const useFeatureAccess = () => {
  const { subscriptionTier, hasActiveSubscription } = usePurchases();
  const { hasFeature, trackFeatureUsage } = useUser();

  const checkFeatureAccess = (featureName: string): boolean => {
    return hasFeature(featureName);
  };

  const requiresPremium = (featureName: string): boolean => {
    const premiumFeatures = [
      'advanced_sleep_analytics',
      'unlimited_focus_sessions',
      'habit_streak_insights',
      'premium_sports_clubs',
      'export_data',
      'custom_themes',
      'detailed_statistics'
    ];
    return premiumFeatures.includes(featureName);
  };

  const requiresPro = (featureName: string): boolean => {
    const proFeatures = [
      'ai_recommendations',
      'priority_support',
      'beta_features',
      'advanced_coaching',
      'team_features',
      'api_access'
    ];
    return proFeatures.includes(featureName);
  };

  const trackFeatureUsageWithAccess = async (featureName: string, metadata?: any) => {
    const hasAccess = checkFeatureAccess(featureName);
    await trackFeatureUsage(featureName, {
      ...metadata,
      hasAccess,
      subscriptionTier,
      timestamp: new Date().toISOString(),
    });
    return hasAccess;
  };

  const getRequiredTier = (featureName: string): 'free' | 'premium' | 'pro' => {
    if (requiresPro(featureName)) return 'pro';
    if (requiresPremium(featureName)) return 'premium';
    return 'free';
  };

  return {
    // Subscription state
    subscriptionTier,
    hasActiveSubscription,
    isPremium: subscriptionTier === 'premium' || subscriptionTier === 'pro',
    isPro: subscriptionTier === 'pro',
    isFree: subscriptionTier === 'free',
    
    // Feature access checks
    hasFeature: checkFeatureAccess,
    requiresPremium,
    requiresPro,
    getRequiredTier,
    
    // Usage tracking
    trackFeatureUsage: trackFeatureUsageWithAccess,
  };
};