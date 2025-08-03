import React from 'react';
import { ErrorBoundary } from './src/components/utils/ErrorBoundary';
import SwipeNavigatorMinimal from './SwipeNavigator.minimal';
import { NavigationPreferencesProvider } from './src/contexts/NavigationPreferences.context';
import { BackgroundProvider } from './src/contexts/Background.context';
import { MusicPlayerProvider } from './src/contexts/MusicPlayer.context';
import { ModalNavigationProvider } from './src/contexts/ModalNavigation.context';

// Progressive test app - add services one by one to isolate crash
export default function App() {
  return (
    <ErrorBoundary>
      <NavigationPreferencesProvider>
        <BackgroundProvider initialBackground="sleep">
          <MusicPlayerProvider>
            <ModalNavigationProvider>
              <SwipeNavigatorMinimal />
            </ModalNavigationProvider>
          </MusicPlayerProvider>
        </BackgroundProvider>
      </NavigationPreferencesProvider>
    </ErrorBoundary>
  );
}
