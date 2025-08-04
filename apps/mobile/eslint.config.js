import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import reactNativePlugin from 'eslint-plugin-react-native';
import reanimatedPlugin from 'eslint-plugin-reanimated';
import importPlugin from 'eslint-plugin-import';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default [
  // Global ignores - must be the first config object
  {
    ignores: [
      'coverage/**/*',
      'dist/**/*',
      'node_modules/**/*',
      'ios/Pods/**/*',
      'ios/build/**/*',
      '.expo/**/*',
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
        project: ['./tsconfig.json'],
        tsconfigRootDir: __dirname,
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

      // TypeScript-specific rules - relaxed for development
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
          destructuredArrayIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'warn', // Relaxed from error to warn
      // '@typescript-eslint/prefer-const': 'error', // Disabled due to plugin compatibility
      '@typescript-eslint/no-var-requires': 'error',
      '@typescript-eslint/explicit-function-return-type': 'off', // Too restrictive for React components
      '@typescript-eslint/no-empty-function': 'off', // Allow empty functions (common in React)
      '@typescript-eslint/no-inferrable-types': 'off', // Allow explicit types for clarity
      '@typescript-eslint/prefer-for-of': 'off', // Allow traditional for loops
      '@typescript-eslint/prefer-includes': 'off', // Allow indexOf usage
      '@typescript-eslint/prefer-string-starts-ends-with': 'off', // Allow substring usage

      // React rules - relaxed for development
      'react/jsx-uses-react': 'off', // Not needed with new JSX transform
      'react/react-in-jsx-scope': 'off', // Not needed with new JSX transform
      'react/prop-types': 'off', // Using TypeScript instead
      'react/display-name': 'off', // Not essential during development

      // React Hooks rules - relaxed
      'react-hooks/rules-of-hooks': 'error', // Keep this strict - prevents crashes
      'react-hooks/exhaustive-deps': 'warn', // Keep as warning

      // React Native rules - relaxed for development
      'react-native/no-unused-styles': 'off', // Allow unused styles (useful during development)
      'react-native/split-platform-components': 'off', // Allow platform-specific code in same file
      'react-native/no-inline-styles': 'off', // Allow inline styles
      'react-native/no-color-literals': 'off', // Allow color literals
      'react-native/no-raw-text': 'off', // Allow raw text outside Text components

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

      // Function length and complexity rules disabled per user request
      // 'max-lines-per-function': 'off',
      // complexity: 'off',
      // 'max-depth': 'off',
      // 'max-params': 'off',

      // General code quality rules - relaxed for development
      'prefer-const': 'warn', // Allow let if you prefer it
      'no-var': 'error', // Keep this strict - var is genuinely bad
      'no-duplicate-imports': 'warn', // Warn instead of error
      'no-unused-expressions': 'off', // Allow unused expressions (sometimes useful for debugging)
      'no-console': 'off', // Allow console statements completely
      eqeqeq: ['warn', 'always'], // Warn about == usage instead of erroring
      curly: 'off', // Allow single-line if statements without braces
      'no-eval': 'error', // Keep security rules strict
      'no-implied-eval': 'error', // Keep security rules strict
      'no-new-func': 'error', // Keep security rules strict

      // Documentation requirements - JSDoc rules deprecated in ESLint 9.x
      // Use @typescript-eslint/prefer-function-type or external JSDoc plugin if needed

      // Custom rule to catch direct shared value .value access during render (the crash we just fixed!)
      // Note: This rule specifically targets reanimated shared values, not regular object properties
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'JSXElement > JSXExpressionContainer > MemberExpression[object.name=/^(.*Animation|.*Anim|.*SharedValue|.*Opacity|.*Scale|.*Translation|.*Progress)$/][property.name="value"]',
          message:
            'Avoid accessing shared value .value property directly in JSX. Use useAnimatedStyle or useState instead to prevent render-time crashes.',
        },
        {
          selector:
            'VariableDeclarator[init.type="MemberExpression"][init.object.name=/^(.*Animation|.*Anim|.*SharedValue|.*Opacity|.*Scale|.*Translation|.*Progress)$/][init.property.name="value"]',
          message:
            'Avoid accessing shared value .value property during component render. Move to useAnimatedStyle or use useState for non-animated values.',
        },
        // Relaxed console and TODO restrictions
        // {
        //   selector: 'CallExpression[callee.name="console"][arguments.length>2]',
        //   message: 'Avoid excessive console.log arguments. Use a single object for multiple values.',
        // },
        // {
        //   selector: 'Literal[value=/TODO|FIXME|HACK/i]',
        //   message: 'TODO/FIXME/HACK comments should include issue numbers or detailed explanations.',
        // },
      ],
    },
    settings: {
      react: {
        version: 'detect',
      },
      'import/resolver': {
        typescript: {
          project: ['./tsconfig.json'],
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
  // Exception for test files to allow `any` types for mocking and relaxed rules
  {
    files: ['**/__tests__/**/*', '**/*.test.*', '**/*.spec.*'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off', // Allow any in test files for mocking
      // 'max-lines-per-function': 'off', // Already disabled globally
      // 'require-jsdoc': 'off', // Rule deprecated in ESLint 9.x
      // complexity: 'off', // Already disabled globally
    },
  },
  // Exception for large existing files to allow gradual improvement
  {
    files: [
      'src/screens/Focus.screen.tsx',
      'src/screens/Sleep.screen.tsx',
      'src/services/database/UnifiedMusicStorage.service.ts',
      'src/constants/sleepColors.ts',
    ],
    rules: {
      // 'max-lines-per-function': 'off', // Already disabled globally
      // 'require-jsdoc': 'warn', // Rule deprecated in ESLint 9.x
    },
  },
];
