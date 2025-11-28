# Pull Request

## 📋 Summary

<!-- Provide a clear and concise description of what this PR does -->

### Changes Made

<!-- List the key changes made in this PR -->

- [ ]
- [ ]
- [ ]

### Type of Change

<!-- Mark the relevant option with an x -->

- [ ] 🐛 Bug fix (non-breaking change which fixes an issue)
- [ ] ✨ New feature (non-breaking change which adds functionality)
- [ ] 💥 Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] 📚 Documentation update
- [ ] 🔧 Refactoring (no functional changes)
- [ ] 🧪 Testing improvements
- [ ] 🚀 Performance improvements
- [ ] 🔒 Security improvements

## 🎯 Related Issues

<!-- Link any related issues using # -->

Fixes #
Closes #
Related to #

## 🧪 Testing

<!-- Describe the tests you ran and how to reproduce them -->

### Test Environment

- [ ] iOS Simulator
- [ ] Android Emulator
- [ ] Physical Device (specify): ****\_\_\_\_****
- [ ] Web Browser (for expo web testing)

### Test Cases

<!-- List specific test cases you verified -->

- [ ]
- [ ]
- [ ]

### Screenshots/Videos

<!-- Add screenshots or videos of changes if applicable -->

## ✅ Quality Checklist

<!-- Ensure all items are checked before requesting review -->

### Code Quality

- [ ] **Linting**: `yarn quality-check` passes locally
- [ ] **TypeScript**: No type errors (`yarn type-check`)
- [ ] **Formatting**: Code is properly formatted (`yarn format`)
- [ ] **Tests**: New/updated tests added and passing
- [ ] **Coverage**: Test coverage maintained/improved

### Mobile App (if applicable)

- [ ] **React Native**: Uses react-native-reanimated (no legacy Animated)
- [ ] **Glass Design**: Follows Glass design system patterns
- [ ] **Performance**: No performance regressions
- [ ] **Accessibility**: Accessibility considerations implemented
- [ ] **Navigation**: Navigation patterns work correctly

### Backend (if applicable)

- [ ] **API Design**: RESTful/tRPC endpoints follow conventions
- [ ] **Database**: Database migrations are safe and reversible
- [ ] **Security**: Security best practices followed
- [ ] **Error Handling**: Proper error handling implemented
- [ ] **Validation**: Input validation implemented

### General

- [ ] **Documentation**: Code is self-documenting or has comments where needed
- [ ] **Breaking Changes**: Breaking changes are documented
- [ ] **Dependencies**: No unsafe or unnecessary dependencies added
- [ ] **Performance**: No performance regressions introduced
- [ ] **Security**: No security vulnerabilities introduced

## 🚀 Deployment Notes

<!-- Any special deployment considerations -->

### Environment Variables

<!-- List any new environment variables needed -->

- [ ] No new environment variables
- [ ] New variables documented in deployment guide

### Database Changes

- [ ] No database changes
- [ ] Database migrations included and tested
- [ ] Backward compatible changes only
- [ ] Breaking database changes (requires coordination)

### Infrastructure Changes

- [ ] No infrastructure changes required
- [ ] Infrastructure changes documented

## 🎯 Performance Impact

<!-- Describe any performance implications -->

### Bundle Size

- [ ] No significant bundle size changes
- [ ] Bundle size analyzed (provide details)

### Runtime Performance

- [ ] No performance impact
- [ ] Performance improvements (provide metrics)
- [ ] Performance regression analyzed and justified

## 📋 Review Checklist for Reviewers

<!-- For reviewers to verify -->

### Functionality

- [ ] Changes work as described
- [ ] Edge cases are handled
- [ ] Error scenarios are handled gracefully

### Code Quality

- [ ] Code is readable and maintainable
- [ ] Follows project conventions and patterns
- [ ] No code smells or anti-patterns
- [ ] Appropriate abstractions used

### Testing

- [ ] Adequate test coverage
- [ ] Tests are meaningful and not just for coverage
- [ ] Integration tests included where appropriate

### Security & Best Practices

- [ ] No security vulnerabilities
- [ ] Follows security best practices
- [ ] No hardcoded secrets or sensitive data
- [ ] Input validation is appropriate

---

## 🤝 Reviewer Assignment

<!-- Tag specific reviewers if needed -->

@<!-- username -->

## 📞 Additional Context

<!-- Add any other context, background information, or discussion points -->

---

**By submitting this PR, I confirm that:**

- [ ] I have tested this change thoroughly
- [ ] All quality checks pass locally
- [ ] This PR is ready for production deployment
- [ ] I have read and followed the project contribution guidelines
