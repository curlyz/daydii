/**
 * ESLint Configuration for Daydii Monorepo
 * 
 * Strict TypeScript configuration with zero tolerance for:
 * - any types
 * - unsafe operations
 * - non-null assertions without proper checks
 * - console.log in production code
 */

module.exports = {
  root: true,
  env: {
    node: true,
    es2022: true,
  },
  extends: [
    'eslint:recommended',
    '@typescript-eslint/recommended',
    '@typescript-eslint/recommended-requiring-type-checking',
    'prettier',
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    project: ['./tsconfig.json', './apps/*/tsconfig.json', './packages/*/tsconfig.json'],
    tsconfigRootDir: __dirname,
  },
  plugins: ['@typescript-eslint', 'import', 'prefer-arrow'],
  rules: {
    // ========================================================================
    // STRICT TYPESCRIPT RULES - ZERO TOLERANCE
    // ========================================================================
    
    // Ban 'any' types completely
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-unsafe-any': 'error',
    '@typescript-eslint/no-unsafe-assignment': 'error',
    '@typescript-eslint/no-unsafe-call': 'error',
    '@typescript-eslint/no-unsafe-member-access': 'error',
    '@typescript-eslint/no-unsafe-return': 'error',
    '@typescript-eslint/no-unsafe-argument': 'error',
    
    // Strict null checks
    '@typescript-eslint/no-non-null-assertion': 'error',
    '@typescript-eslint/prefer-nullish-coalescing': 'error',
    '@typescript-eslint/prefer-optional-chain': 'error',
    
    // Type annotations
    '@typescript-eslint/explicit-function-return-type': 'error',
    '@typescript-eslint/explicit-module-boundary-types': 'error',
    '@typescript-eslint/no-inferrable-types': 'off', // Allow explicit types for clarity
    
    // Array and object typing
    '@typescript-eslint/array-type': ['error', { default: 'array-simple' }],
    '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
    '@typescript-eslint/member-ordering': 'error',
    
    // Function typing
    '@typescript-eslint/prefer-function-type': 'error',
    '@typescript-eslint/unified-signatures': 'error',
    
    // ========================================================================
    // IMPORT/EXPORT RULES
    // ========================================================================
    
    'import/order': [
      'error',
      {
        groups: [
          'builtin',
          'external',
          'internal',
          'parent',
          'sibling',
          'index',
        ],
        'newlines-between': 'always',
        alphabetize: {
          order: 'asc',
          caseInsensitive: true,
        },
      },
    ],
    'import/no-default-export': 'error', // Prefer named exports
    'import/no-cycle': 'error',
    'import/no-unused-modules': 'error',
    
    // ========================================================================
    // CODE QUALITY RULES
    // ========================================================================
    
    // Variables
    'no-var': 'error',
    'prefer-const': 'error',
    '@typescript-eslint/no-unused-vars': [
      'error',
      { 
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        ignoreRestSiblings: true,
      },
    ],
    
    // Functions
    'prefer-arrow/prefer-arrow-functions': [
      'error',
      {
        disallowPrototype: true,
        singleReturnOnly: false,
        classPropertiesAllowed: false,
      },
    ],
    '@typescript-eslint/prefer-readonly': 'error',
    '@typescript-eslint/prefer-readonly-parameter-types': 'off', // Too strict for our use case
    
    // Objects and classes
    '@typescript-eslint/no-dynamic-delete': 'error',
    '@typescript-eslint/prefer-includes': 'error',
    '@typescript-eslint/prefer-string-starts-ends-with': 'error',
    
    // Promises and async
    '@typescript-eslint/no-floating-promises': 'error',
    '@typescript-eslint/no-misused-promises': 'error',
    '@typescript-eslint/promise-function-async': 'error',
    '@typescript-eslint/require-await': 'error',
    
    // ========================================================================
    // PRODUCTION CODE RULES
    // ========================================================================
    
    // No console.log in production code (allowed in development)
    'no-console': process.env.NODE_ENV === 'production' ? 'error' : 'warn',
    
    // No debugger statements
    'no-debugger': 'error',
    
    // No TODO comments in production
    'no-warning-comments': [
      process.env.NODE_ENV === 'production' ? 'error' : 'warn',
      {
        terms: ['todo', 'fixme', 'hack'],
        location: 'anywhere',
      },
    ],
    
    // ========================================================================
    // TIGHT COUPLING SPECIFIC RULES
    // ========================================================================
    
    // Encourage tight coupling patterns
    'max-classes-per-file': 'off', // Allow multiple related classes in one file
    'max-lines-per-function': ['warn', { max: 100, skipBlankLines: true }], // Allow larger functions for tight coupling
    'max-params': ['error', 5], // Reasonable limit for tight coupling
    
    // ========================================================================
    // PERFORMANCE RULES
    // ========================================================================
    
    '@typescript-eslint/prefer-for-of': 'error',
    '@typescript-eslint/prefer-reduce-type-parameter': 'error',
    'no-await-in-loop': 'error',
    
    // ========================================================================
    // SECURITY RULES
    // ========================================================================
    
    'no-eval': 'error',
    'no-implied-eval': 'error',
    'no-new-func': 'error',
    '@typescript-eslint/no-implied-eval': 'error',
  },
  
  overrides: [
    // ========================================================================
    // BACKEND SPECIFIC RULES
    // ========================================================================
    {
      files: ['apps/backend/**/*.ts'],
      env: {
        node: true,
      },
      rules: {
        // Backend can use console for logging
        'no-console': 'off',
        
        // Allow longer functions for business logic
        'max-lines-per-function': ['warn', { max: 150, skipBlankLines: true }],
        
        // Backend specific imports
        'import/no-nodejs-modules': 'off',
      },
    },
    
    // ========================================================================
    // MOBILE APP SPECIFIC RULES
    // ========================================================================
    {
      files: ['apps/mobile/**/*.{ts,tsx}'],
      env: {
        browser: true,
        'react-native/react-native': true,
      },
      extends: ['@react-native-community'],
      plugins: ['react', 'react-hooks', 'react-native'],
      rules: {
        // React specific rules
        'react/prop-types': 'off', // We use TypeScript
        'react-hooks/rules-of-hooks': 'error',
        'react-hooks/exhaustive-deps': 'error',
        
        // React Native specific
        'react-native/no-unused-styles': 'error',
        'react-native/no-inline-styles': 'warn',
        'react-native/no-color-literals': 'warn',
        
        // Allow default exports for React components
        'import/no-default-export': 'off',
      },
    },
    
    // ========================================================================
    // TEST FILES
    // ========================================================================
    {
      files: ['**/*.test.ts', '**/*.test.tsx', '**/*.spec.ts', '**/*.spec.tsx'],
      env: {
        jest: true,
      },
      rules: {
        // Allow console in tests
        'no-console': 'off',
        
        // Allow explicit any in tests for mocking
        '@typescript-eslint/no-explicit-any': 'warn',
        '@typescript-eslint/no-unsafe-any': 'warn',
        
        // Allow non-null assertions in tests
        '@typescript-eslint/no-non-null-assertion': 'off',
        
        // Allow longer test functions
        'max-lines-per-function': 'off',
      },
    },
    
    // ========================================================================
    // CONFIGURATION FILES
    // ========================================================================
    {
      files: [
        '*.config.js',
        '*.config.ts',
        '.eslintrc.js',
        'turbo.json',
        'package.json',
      ],
      rules: {
        // Allow default exports in config files
        'import/no-default-export': 'off',
        
        // Allow require in config files
        '@typescript-eslint/no-var-requires': 'off',
        
        // Allow console in config files
        'no-console': 'off',
      },
    },
  ],
  
  ignorePatterns: [
    'node_modules/',
    'dist/',
    'build/',
    '.next/',
    'coverage/',
    '*.min.js',
    '*.bundle.js',
    'drizzle/',
  ],
};