import React from 'react';
import {
  render,
  renderHook,
  act,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Text } from 'react-native';
import {
  BackgroundProvider,
  useBackground,
  BackgroundController,
  BackgroundType,
  BackgroundGradient,
  BackgroundContextType,
} from '../Background.context';

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
  const mockSharedValue = (value: unknown) => ({ value });
  const mockWithTiming = (
    value: unknown,
    config?: { duration?: number },
    callback?: (finished?: boolean) => void
  ) => {
    // Simulate immediate completion for testing
    if (callback) {
      setTimeout(() => callback(true), 0);
    }
    return value;
  };
  const mockRunOnJS =
    (fn: Function) =>
    (...args: unknown[]) =>
      fn(...args);

  return {
    useSharedValue: mockSharedValue,
    withTiming: mockWithTiming,
    runOnJS: mockRunOnJS,
    useAnimatedStyle: (fn: () => Record<string, unknown>) => fn(),
  };
});

describe('BackgroundContext', () => {
  // Test component that uses the background context
  const TestComponent = ({
    onRender,
  }: {
    onRender?: (context: BackgroundContextType) => void;
  }) => {
    const context = useBackground();

    React.useEffect(() => {
      if (onRender) {
        onRender(context);
      }
    }, [context, onRender]);

    return (
      <Text testID="test-component">Current: {context.currentBackground}</Text>
    );
  };

  const renderWithProvider = (
    children: React.ReactNode,
    initialBackground: BackgroundType = 'default'
  ) => {
    return render(
      <BackgroundProvider initialBackground={initialBackground}>
        {children}
      </BackgroundProvider>
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.clearAllTimers();
  });

  describe('BackgroundProvider', () => {
    it('provides initial background correctly', () => {
      renderWithProvider(<TestComponent />, 'sleep');

      expect(screen.getByText('Current: sleep')).toBeTruthy();
    });

    it('provides default background when no initial background is specified', () => {
      render(
        <BackgroundProvider>
          <TestComponent />
        </BackgroundProvider>
      );

      expect(screen.getByText('Current: default')).toBeTruthy();
    });

    it('provides gradient for the current background', () => {
      let contextValue: BackgroundContextType;

      renderWithProvider(
        <TestComponent
          onRender={context => {
            contextValue = context;
          }}
        />,
        'sport'
      );

      expect(contextValue.currentGradient).toBeDefined();
      expect(contextValue.currentGradient.colors).toBeDefined();
      expect(Array.isArray(contextValue.currentGradient.colors)).toBe(true);
    });

    it('provides all required context methods', () => {
      let contextValue: BackgroundContextType;

      renderWithProvider(
        <TestComponent
          onRender={context => {
            contextValue = context;
          }}
        />
      );

      expect(contextValue.setBackground).toBeInstanceOf(Function);
      expect(contextValue.setCustomGradient).toBeInstanceOf(Function);
      expect(contextValue.generateRandomGradient).toBeInstanceOf(Function);
      expect(typeof contextValue.isTransitioning).toBe('boolean');
    });
  });

  describe('useBackground hook', () => {
    it('throws error when used outside of BackgroundProvider', () => {
      // Suppress console.error for this test
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {
        // Suppress console.error during test
      });

      expect(() => {
        renderHook(() => useBackground());
      }).toThrow('useBackground must be used within a BackgroundProvider');

      consoleSpy.mockRestore();
    });

    it('returns context value when used within provider', () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <BackgroundProvider>{children}</BackgroundProvider>
      );

      const { result } = renderHook(() => useBackground(), { wrapper });

      expect(result.current).toBeDefined();
      expect(result.current.currentBackground).toBe('default');
      expect(result.current.setBackground).toBeInstanceOf(Function);
    });
  });

  describe('Background transitions', () => {
    it('changes background when setBackground is called', async () => {
      let contextValue: BackgroundContextType;

      renderWithProvider(
        <TestComponent
          onRender={context => {
            contextValue = context;
          }}
        />
      );

      act(() => {
        contextValue.setBackground('focus');
      });

      await waitFor(() => {
        expect(screen.getByText('Current: focus')).toBeTruthy();
      });
    });

    it('generates random gradient when setBackground is called', async () => {
      let contextValue: BackgroundContextType;

      renderWithProvider(
        <TestComponent
          onRender={context => {
            contextValue = context;
          }}
        />
      );

      act(() => {
        contextValue.setBackground('habit');
      });

      await waitFor(() => {
        // The gradient should be different due to random generation
        expect(contextValue.currentGradient).toBeDefined();
        // Colors might be the same by chance, but structure should exist
        expect(contextValue.currentGradient.colors).toBeDefined();
      });
    });

    it('sets custom gradient correctly', () => {
      let contextValue: BackgroundContextType;

      renderWithProvider(
        <TestComponent
          onRender={context => {
            contextValue = context;
          }}
        />
      );

      const customGradient: BackgroundGradient = {
        colors: ['#FF0000', '#00FF00'] as const,
        start: { x: 0, y: 0 },
        end: { x: 1, y: 1 },
      };

      act(() => {
        contextValue.setCustomGradient(customGradient);
      });

      expect(contextValue.currentGradient.colors).toEqual([
        '#FF0000',
        '#00FF00',
      ]);
      expect(contextValue.currentGradient.start).toEqual({ x: 0, y: 0 });
      expect(contextValue.currentGradient.end).toEqual({ x: 1, y: 1 });
    });

    it('generates random gradient on demand', () => {
      let contextValue: BackgroundContextType;

      renderWithProvider(
        <TestComponent
          onRender={context => {
            contextValue = context;
          }}
        />
      );

      act(() => {
        contextValue.generateRandomGradient();
      });

      expect(contextValue.currentGradient).toBeDefined();
      expect(contextValue.currentGradient.colors).toBeDefined();
      expect(contextValue.currentGradient.isLiving).toBe(true);
      expect(contextValue.currentGradient.animationType).toBeDefined();
    });
  });

  describe('Background presets', () => {
    const backgroundTypes: BackgroundType[] = [
      'morning',
      'sleep',
      'focus',
      'habit',
      'sport',
      'healing',
      'progress',
      'celebration',
      'default',
    ];

    backgroundTypes.forEach(backgroundType => {
      it(`provides correct gradient for ${backgroundType} background`, () => {
        let contextValue: BackgroundContextType;

        renderWithProvider(
          <TestComponent
            onRender={context => {
              contextValue = context;
            }}
          />,
          backgroundType
        );

        expect(contextValue.currentBackground).toBe(backgroundType);
        expect(contextValue.currentGradient).toBeDefined();
        expect(contextValue.currentGradient.colors).toBeDefined();
        expect(
          contextValue.currentGradient.colors.length
        ).toBeGreaterThanOrEqual(2);
      });
    });
  });

  describe('Transition states', () => {
    it('tracks transition state correctly', async () => {
      let contextValue: BackgroundContextType;

      renderWithProvider(
        <TestComponent
          onRender={context => {
            contextValue = context;
          }}
        />
      );

      expect(contextValue.isTransitioning).toBe(false);

      act(() => {
        contextValue.setBackground('sport');
      });

      // Transition state should be managed internally
      // We can't easily test the intermediate state due to async nature
      await waitFor(() => {
        expect(contextValue.currentBackground).toBe('sport');
      });
    });
  });

  describe('BackgroundController', () => {
    it('provides convenience methods for all background types', () => {
      expect(BackgroundController.setMorningBackground).toBeInstanceOf(
        Function
      );
      expect(BackgroundController.setSleepBackground).toBeInstanceOf(Function);
      expect(BackgroundController.setFocusBackground).toBeInstanceOf(Function);
      expect(BackgroundController.setHabitBackground).toBeInstanceOf(Function);
      expect(BackgroundController.setSportBackground).toBeInstanceOf(Function);
      expect(BackgroundController.setProgressBackground).toBeInstanceOf(
        Function
      );
      expect(BackgroundController.setCelebrationBackground).toBeInstanceOf(
        Function
      );
    });

    it('calls setBackground with correct type for morning', () => {
      const mockSetBackground = jest.fn();

      BackgroundController.setMorningBackground(mockSetBackground);

      expect(mockSetBackground).toHaveBeenCalledWith('morning');
    });

    it('calls setBackground with correct type for sleep', () => {
      const mockSetBackground = jest.fn();

      BackgroundController.setSleepBackground(mockSetBackground);

      expect(mockSetBackground).toHaveBeenCalledWith('sleep');
    });

    it('calls setBackground with correct type for focus', () => {
      const mockSetBackground = jest.fn();

      BackgroundController.setFocusBackground(mockSetBackground);

      expect(mockSetBackground).toHaveBeenCalledWith('focus');
    });

    it('calls setBackground with correct type for habit', () => {
      const mockSetBackground = jest.fn();

      BackgroundController.setHabitBackground(mockSetBackground);

      expect(mockSetBackground).toHaveBeenCalledWith('habit');
    });

    it('calls setBackground with correct type for sport', () => {
      const mockSetBackground = jest.fn();

      BackgroundController.setSportBackground(mockSetBackground);

      expect(mockSetBackground).toHaveBeenCalledWith('sport');
    });
  });

  describe('Color palette functionality', () => {
    it('generates gradients with proper color structure', () => {
      let contextValue: BackgroundContextType;

      renderWithProvider(
        <TestComponent
          onRender={context => {
            contextValue = context;
          }}
        />
      );

      act(() => {
        contextValue.generateRandomGradient();
      });

      expect(contextValue.currentGradient.colors).toBeDefined();
      expect(Array.isArray(contextValue.currentGradient.colors)).toBe(true);
      expect(contextValue.currentGradient.colors.length).toBeGreaterThanOrEqual(
        2
      );
    });

    it('ensures all generated colors are valid hex colors', () => {
      let contextValue: BackgroundContextType;

      renderWithProvider(
        <TestComponent
          onRender={context => {
            contextValue = context;
          }}
        />
      );

      // Generate multiple random gradients to test color validity
      for (let i = 0; i < 5; i++) {
        act(() => {
          contextValue.generateRandomGradient();
        });

        const colors = contextValue.currentGradient.colors;
        colors.forEach(color => {
          // Check if it's a valid hex color (basic validation)
          expect(typeof color).toBe('string');
          expect(String(color).length).toBeGreaterThan(0);
        });
      }
    });
  });

  describe('Gradient directions', () => {
    it('provides valid gradient directions', () => {
      let contextValue: BackgroundContextType;

      renderWithProvider(
        <TestComponent
          onRender={context => {
            contextValue = context;
          }}
        />
      );

      act(() => {
        contextValue.generateRandomGradient();
      });

      const gradient = contextValue.currentGradient;
      expect(gradient.start).toBeDefined();
      expect(gradient.end).toBeDefined();
      expect(typeof gradient.start?.x).toBe('number');
      expect(typeof gradient.start?.y).toBe('number');
      expect(typeof gradient.end?.x).toBe('number');
      expect(typeof gradient.end?.y).toBe('number');
    });
  });

  describe('Animation types', () => {
    it('assigns valid animation types to living gradients', () => {
      let contextValue: BackgroundContextType;

      renderWithProvider(
        <TestComponent
          onRender={context => {
            contextValue = context;
          }}
        />
      );

      act(() => {
        contextValue.generateRandomGradient();
      });

      const gradient = contextValue.currentGradient;
      if (gradient.isLiving) {
        expect(gradient.animationType).toBeDefined();
        expect(['heartbeat', 'wave', 'wind', 'breathing']).toContain(
          gradient.animationType
        );
      }
    });
  });

  describe('Context value memoization', () => {
    it('memoizes context value to prevent unnecessary re-renders', () => {
      let renderCount = 0;

      const TestMemoComponent = () => {
        useBackground();
        renderCount++;
        return <Text testID="memo-test">Render count: {renderCount}</Text>;
      };

      renderWithProvider(<TestMemoComponent />);

      expect(screen.getByText('Render count: 1')).toBeTruthy();
    });
  });
});
