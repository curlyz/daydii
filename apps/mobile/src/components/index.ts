// Clean Glass Design System - Organized Exports

// UI Components (Core Design System)
export * from './ui';

// Loading Components
export * from './ui/loading';

// Modals
export { default as LocationModal } from './modals/Location.modal';
export { default as SportModal } from './modals/Sport.modal';
export { default as BaseModal } from './modals/Base.modal';
export { default as CreateClubModal } from './modals/CreateClub.modal';

// Animations
export * from './animations/WakeUpIcons.animation';
export { default as LinearGradient } from './animations/LinearGradient.animation';
export { default as LivingGradient } from './animations/LivingGradient.animation';

// Specialized Components
export { default as SportBadge } from './specialized/SportBadge';
export { default as SportCard } from './specialized/SportCard';
export { default as SportFilter } from './specialized/SportFilter';
export { default as ClubMemberCounter } from './specialized/ClubMemberCounter';

// Providers
export { default as SwipeTrailProvider } from './providers/SwipeTrail.provider';
export { default as ModalNavigator } from './providers/ModalNavigator.provider';

// Brand Components
export { default as AppLogo } from './brand/AppLogo';
export { default as MorningLogo } from './brand/MorningLogo';

// Screen Components
export { default as SleepProfileSetup } from './screens/SleepProfileSetup.component';
export { default as SmartAlarmDashboard } from './screens/SmartAlarmDashboard.component';

// Integration Components
export { default as ClerkUserButton } from './integrations/ClerkUserButton';
export { MusicDownloadManager } from './integrations/MusicDownloadManager';

// Demo Components (Development only)
export { default as ButtonDemo } from './demo/ButtonDemo';
export { default as LayoutDemo } from './demo/LayoutDemo';

// Note: sleep, sport, and examples components available but require direct imports

// Utilities
export * from './utils/glassUtils';

// Icons (Optimized bundle size)
export {
  default as Icon,
  getSportIcon,
  type IconName,
} from './icons/IconManager';
