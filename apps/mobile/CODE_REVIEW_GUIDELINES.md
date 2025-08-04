# Code Review Guidelines - Daydii Mobile App

## Table of Contents

1. [Overview](#overview)
2. [Pre-Review Checklist](#pre-review-checklist)
3. [Review Process](#review-process)
4. [Code Quality Criteria](#code-quality-criteria)
5. [Common Issues to Watch For](#common-issues-to-watch-for)
6. [Security Review Guidelines](#security-review-guidelines)
7. [Performance Review Guidelines](#performance-review-guidelines)
8. [Accessibility Review Guidelines](#accessibility-review-guidelines)
9. [Review Templates](#review-templates)
10. [Best Practices for Reviewers](#best-practices-for-reviewers)

## Overview

Code reviews are essential for maintaining high code quality, sharing knowledge, and preventing bugs from reaching production. This document provides comprehensive guidelines for conducting effective code reviews in the Daydii mobile application.

### Goals of Code Review

- **Quality Assurance**: Catch bugs, logic errors, and edge cases
- **Knowledge Sharing**: Spread understanding of codebase and patterns
- **Consistency**: Ensure adherence to coding standards and architecture
- **Security**: Identify potential security vulnerabilities
- **Performance**: Spot performance issues and optimization opportunities
- **Maintainability**: Ensure code is readable and maintainable long-term

## Pre-Review Checklist

Before submitting code for review, authors must complete this checklist:

### Automated Quality Gates

- [ ] **ESLint passes**: No linting errors (warnings are acceptable with justification)
- [ ] **TypeScript compiles**: `yarn type-check` passes without errors
- [ ] **Prettier formatting**: Code is properly formatted (`yarn format`)
- [ ] **Tests pass**: All existing tests pass, new features have tests
- [ ] **Quality check passes**: `yarn quality-check` runs successfully

### Manual Quality Checks

- [ ] **Function length**: No function exceeds 50 lines (with documented exceptions)
- [ ] **Documentation**: Public functions have JSDoc comments
- [ ] **Error handling**: All async operations have proper error handling
- [ ] **Memory leaks**: useEffect hooks have proper cleanup
- [ ] **Type safety**: No `any` types in production code
- [ ] **Animation safety**: No direct `.value` access in render methods

### Functional Requirements

- [ ] **Feature completeness**: All acceptance criteria are met
- [ ] **Edge cases**: Edge cases and error scenarios are handled
- [ ] **Accessibility**: Components meet accessibility requirements
- [ ] **Performance**: No performance regressions introduced
- [ ] **Security**: No security vulnerabilities introduced

## Review Process

### 1. Initial Review (5-10 minutes)

- **Architecture**: Does the solution fit the overall architecture?
- **Scope**: Is the change focused and appropriately sized?
- **Breaking changes**: Are there any breaking changes that need coordination?

### 2. Detailed Code Review (15-30 minutes)

- **Logic**: Is the business logic correct and complete?
- **Standards**: Does the code follow our coding standards?
- **Patterns**: Does it use established patterns consistently?
- **Testing**: Are there appropriate tests for the changes?

### 3. Security & Performance Review (5-15 minutes)

- **Security**: Look for security vulnerabilities
- **Performance**: Check for performance implications
- **Resource usage**: Memory leaks, excessive re-renders, etc.

### 4. Final Review (5 minutes)

- **Documentation**: Is the code self-documenting or well-commented?
- **Maintainability**: Will this be easy to maintain and modify?
- **Overall quality**: Does this raise the bar for our codebase?

## Code Quality Criteria

### ✅ Approval Criteria

**Must Have:**

- All automated quality gates pass
- Code follows established patterns and architecture
- Security vulnerabilities addressed
- Performance implications acceptable
- Proper error handling and edge case coverage
- Documentation for public APIs

**Should Have:**

- Optimal performance characteristics
- Comprehensive test coverage
- Clear and self-documenting code
- Consistent with team conventions

### ❌ Rejection Criteria

**Immediate Rejection:**

- Fails automated quality gates (ESLint, TypeScript, tests)
- Introduces security vulnerabilities
- Contains hardcoded secrets or sensitive data
- Uses banned patterns (direct `.value` access, legacy `Animated` API)
- No error handling for async operations

**Request Changes:**

- Functions exceed 50 lines without justification
- Missing documentation for public APIs
- Performance regressions without justification
- Inconsistent with coding standards
- Missing tests for new functionality

## Common Issues to Watch For

### React Native & React Patterns

```typescript
// ❌ Bad: Direct .value access in render
<View style={{ opacity: opacity.value }} />

// ✅ Good: Use useAnimatedStyle
const animatedStyle = useAnimatedStyle(() => ({
  opacity: opacity.value,
}));
<Animated.View style={animatedStyle} />
```

```typescript
// ❌ Bad: Missing cleanup in useEffect
useEffect(() => {
  const subscription = audioService.subscribe(handler);
  // No cleanup!
}, []);

// ✅ Good: Proper cleanup
useEffect(() => {
  const subscription = audioService.subscribe(handler);
  return () => subscription.unsubscribe();
}, []);
```

```typescript
// ❌ Bad: Using any type
const userData: any = response.data;

// ✅ Good: Proper typing
interface UserData {
  id: string;
  name: string;
  email: string;
}
const userData: UserData = response.data;
```

### Database & Service Patterns

```typescript
// ❌ Bad: No error handling
const createAlarm = async data => {
  const alarm = await db.insert(alarms).values(data);
  return alarm;
};

// ✅ Good: Proper error handling
const createAlarm = async (data: NewAlarm): Promise<Alarm> => {
  try {
    const [alarm] = await db.insert(alarms).values(data).returning();
    logger.debug('Alarm created', { alarmId: alarm.id });
    return alarm;
  } catch (error) {
    logger.error('Failed to create alarm', error);
    throw new DatabaseError('Unable to create alarm', { cause: error });
  }
};
```

### Performance Issues

```typescript
// ❌ Bad: Expensive operation in render
const ExpensiveComponent = ({ data }) => {
  const processedData = expensiveComputation(data); // Runs every render!
  return <View>{processedData}</View>;
};

// ✅ Good: Memoized expensive operation
const ExpensiveComponent = ({ data }) => {
  const processedData = useMemo(() =>
    expensiveComputation(data), [data]
  );
  return <View>{processedData}</View>;
};
```

## Security Review Guidelines

### Data Protection Checklist

- [ ] **Input validation**: All user inputs are validated
- [ ] **SQL injection**: Parameterized queries used (Drizzle ORM handles this)
- [ ] **Sensitive data**: No sensitive data in logs or console statements
- [ ] **Authentication**: Proper authentication checks for protected operations
- [ ] **Deep links**: Deep link parameters are validated

### Common Security Issues

```typescript
// ❌ Bad: Logging sensitive data
logger.debug('User login', {
  email: user.email,
  password: user.password, // Never log passwords!
});

// ✅ Good: Safe logging
logger.debug('User login attempt', {
  userId: user.id,
  timestamp: new Date().toISOString(),
});
```

```typescript
// ❌ Bad: No input validation
const handleDeepLink = (url: string) => {
  const userId = url.split('/').pop();
  fetchUserData(userId); // What if userId is malicious?
};

// ✅ Good: Input validation
const handleDeepLink = (url: string) => {
  const userId = url.split('/').pop();
  if (!isValidUserId(userId)) {
    throw new ValidationError('Invalid user ID in deep link');
  }
  fetchUserData(userId);
};
```

## Performance Review Guidelines

### Performance Checklist

- [ ] **Re-renders**: Components don't re-render unnecessarily
- [ ] **Memory leaks**: Proper cleanup of subscriptions and timers
- [ ] **Bundle size**: New dependencies justified and tree-shakeable
- [ ] **Animation performance**: Animations use native driver where possible
- [ ] **Database queries**: Efficient queries with proper indexing

### Performance Patterns

```typescript
// ❌ Bad: Unnecessary re-renders
const ParentComponent = () => {
  const [count, setCount] = useState(0);

  return (
    <ChildComponent
      onPress={() => setCount(count + 1)} // New function every render!
      data={{ value: count }} // New object every render!
    />
  );
};

// ✅ Good: Optimized renders
const ParentComponent = () => {
  const [count, setCount] = useState(0);

  const handlePress = useCallback(() => {
    setCount(prev => prev + 1);
  }, []);

  const data = useMemo(() => ({ value: count }), [count]);

  return (
    <ChildComponent onPress={handlePress} data={data} />
  );
};
```

## Accessibility Review Guidelines

### Accessibility Checklist

- [ ] **Screen reader support**: Proper `accessibilityLabel` and `accessibilityHint`
- [ ] **Focus management**: Logical focus order for keyboard navigation
- [ ] **Color contrast**: Sufficient contrast ratios for text
- [ ] **Touch targets**: Minimum 44px touch target size
- [ ] **Alternative text**: Images have descriptive alt text

### Accessibility Examples

```typescript
// ❌ Bad: No accessibility support
<TouchableOpacity onPress={handlePress}>
  <Text>Submit</Text>
</TouchableOpacity>

// ✅ Good: Proper accessibility
<TouchableOpacity
  onPress={handlePress}
  accessibilityLabel="Submit form"
  accessibilityHint="Submits the sleep profile form"
  accessibilityRole="button"
>
  <Text>Submit</Text>
</TouchableOpacity>
```

## Review Templates

### Approval Template

```markdown
## ✅ Approved

**Strengths:**

- Clean, well-structured code following our patterns
- Comprehensive error handling
- Good test coverage
- Proper documentation

**Minor suggestions (non-blocking):**

- Consider extracting the validation logic into a separate utility
- The loading state could use a more specific type

Great work! This raises the bar for our codebase.
```

### Request Changes Template

```markdown
## 🔄 Changes Requested

**Must Fix:**

- [ ] Line 45: Function exceeds 50 lines, please break into smaller functions
- [ ] Line 67: Missing error handling for async operation
- [ ] Line 123: Direct `.value` access in render will cause crashes

**Should Fix:**

- [ ] Missing JSDoc for public `calculateSleepDebt` function
- [ ] Consider using useMemo for expensive computation on line 89

**Security/Performance:**

- [ ] Line 156: Sensitive data should not be logged

Please address the "Must Fix" items before re-review.
```

### Nitpick Template

```markdown
## 📝 Approved with Nitpicks

Code is functionally correct and follows our standards. A few minor suggestions:

**Nitpicks (optional):**

- Line 23: Could use more descriptive variable name (`userPrefs` → `userPreferences`)
- Line 67: Consider extracting this magic number to a constant
- Line 89: This comment could be clearer

Feel free to address these in a follow-up PR or ignore if you disagree.
```

## Best Practices for Reviewers

### Do's ✅

1. **Be constructive**: Focus on the code, not the person
2. **Explain the "why"**: Don't just say what's wrong, explain why it's problematic
3. **Suggest solutions**: If you identify a problem, suggest how to fix it
4. **Acknowledge good work**: Call out particularly elegant or clever solutions
5. **Be thorough**: Take time to understand the full context
6. **Ask questions**: If you don't understand something, ask for clarification

### Don'ts ❌

1. **Don't be overly pedantic**: Focus on issues that actually matter
2. **Don't make it personal**: Keep feedback about the code, not the developer
3. **Don't rubber-stamp**: Actually review the code, don't just approve everything
4. **Don't delay unnecessarily**: Provide timely feedback
5. **Don't ignore context**: Consider the broader system and constraints

### Review Comments Guidelines

````markdown
// ❌ Bad review comment
"This is wrong."

// ✅ Good review comment  
"This could cause a memory leak because the subscription isn't cleaned up.
Consider adding a cleanup function in the useEffect return:

```typescript
useEffect(() => {
  const sub = service.subscribe(handler);
  return () => sub.unsubscribe();
}, []);
```
````

See our coding standards document for more details on useEffect cleanup patterns."

```

### Severity Levels

Use these labels to indicate the importance of your feedback:

- **🚨 Critical**: Blocks merge, must be fixed (security, crashes, data loss)
- **⚠️ Major**: Should be fixed before merge (bugs, performance issues)
- **📝 Minor**: Nice to have, can be addressed later (style, optimization)
- **💡 Suggestion**: Optional improvement or alternative approach
- **❓ Question**: Seeking clarification or understanding

## Quality Metrics

### Review Effectiveness Metrics
- **Review coverage**: Percentage of changes that receive thorough review
- **Defect detection**: Bugs caught in review vs. production
- **Review turnaround**: Time from PR creation to approval
- **Revision cycles**: Number of review rounds needed

### Code Quality Metrics
- **ESLint violations**: Should trend toward zero
- **TypeScript errors**: Must always be zero
- **Test coverage**: Should maintain or improve coverage
- **Function complexity**: Monitor functions approaching limits
- **Documentation coverage**: Percentage of public APIs documented

## Conclusion

Effective code reviews are essential for maintaining the high quality and security of the Daydii mobile application. By following these guidelines, we ensure that our codebase remains maintainable, performant, and secure while fostering a collaborative development environment.

Remember: The goal is not to find fault, but to collectively improve our code and share knowledge. Every review is an opportunity to learn and teach.

---

**Document Version**: 1.0
**Last Updated**: January 2025
**Next Review**: Quarterly or as standards evolve
```
