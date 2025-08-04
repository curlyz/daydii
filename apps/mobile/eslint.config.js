import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import reactNativePlugin from 'eslint-plugin-react-native';
import reanimatedPlugin from 'eslint-plugin-reanimated';
import importPlugin from 'eslint-plugin-import';

export default [
  // Global ignores - must be the first config object
  {
    ignores: [
      'coverage/**/*',
      'dist/**/*',
      'node_modules/**/*',
      'ios/Pods/**/*',
      'ios/build/**/*',
      '.expo/**/*'
    ],
  },
  // JavaScript files configuration
  {
    files: ['scripts/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
      globals: {
        console: 'readonly',
        require: 'readonly',
        module: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        process: 'readonly',
        exports: 'readonly',
        Buffer: 'readonly',
      },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'warn',
    },
  },
  // TypeScript files configuration
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
        project: './tsconfig.json',
      },
      globals: {
        console: 'readonly',
        __DEV__: 'readonly',
        setTimeout: 'readonly',
        setInterval: 'readonly',
        clearTimeout: 'readonly',
        clearInterval: 'readonly',
        global: 'readonly',
        NodeJS: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
      'react-native': reactNativePlugin,
      reanimated: reanimatedPlugin,
      import: importPlugin,
    },
    rules: {
      // Base ESLint rules
      'no-undef': 'off', // TypeScript handles this
      'no-unused-vars': 'off', // Use TypeScript version instead
      'no-console': 'off', // Console statements are properly wrapped with __DEV__ checks

      // TypeScript-specific rules
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',

      // React rules
      'react/jsx-uses-react': 'off', // Not needed with new JSX transform
      'react/react-in-jsx-scope': 'off', // Not needed with new JSX transform
      'react/prop-types': 'off', // Using TypeScript instead
      'react/display-name': 'warn',

      // React Hooks rules
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',

      // React Native rules
      'react-native/no-unused-styles': 'warn',
      'react-native/split-platform-components': 'warn',
      'react-native/no-inline-styles': 'warn',
      'react-native/no-color-literals': 'off',
      'react-native/no-raw-text': 'off',

      // Import rules - relative parent imports are acceptable in React Native architecture
      // 'import/no-relative-parent-imports': 'error', // Disabled - legitimate RN patterns need relative imports

      // React Native Reanimated rules - These would have caught our crash!
      'reanimated/js-function-in-worklet': 'error', // Prevents JS functions in worklets
      // 'reanimated/no-multiple-animated-style-usages': 'warn', // Disabled due to compatibility issue
      'reanimated/unsupported-syntax': 'error', // Catches unsupported worklet syntax

      // Custom rules to enforce react-native-reanimated usage
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: ['Animated'],
              message:
                'Use Animated from react-native-reanimated instead of react-native for better performance and modern API. If you need the legacy Animated API, import from @/components/utils/animatedComponents instead.',
            },
          ],
          patterns: [
            {
              group: ['react-native'],
              importNames: ['Animated'],
              message:
                'Use Animated from react-native-reanimated instead of react-native for better performance and modern API. If you need the legacy Animated API, import from @/components/utils/animatedComponents instead.',
            },
          ],
        },
      ],

      // Custom rule to catch direct .value access during render (the crash we just fixed!)
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'JSXElement > JSXExpressionContainer > MemberExpression[property.name="value"]',
          message:
            'Avoid accessing shared value .value property directly in JSX. Use useAnimatedStyle or useState instead to prevent render-time crashes.',
        },
        {
          selector:
            'VariableDeclarator[init.type="MemberExpression"][init.property.name="value"]',
          message:
            'Avoid accessing shared value .value property during component render. Move to useAnimatedStyle or use useState for non-animated values.',
        },
      ],
    },
    settings: {
      react: {
        version: 'detect',
      },
      'import/resolver': {
        typescript: {
          project: './tsconfig.json',
        },
      },
    },
  },
  // Exception for the centralized animated components wrapper
  {
    files: ['src/components/utils/animatedComponents.ts'],
    rules: {
      'no-restricted-imports': 'off', // Allow this file to import from react-native
    },
  },
  // Exception for test files to allow `any` types for mocking
  {
    files: ['**/__tests__/**/*', '**/*.test.*', '**/*.spec.*'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off', // Allow any in test files for mocking
    },
  },
];