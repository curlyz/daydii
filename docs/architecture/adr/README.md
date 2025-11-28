# Architecture Decision Records (ADRs)

This directory contains Architecture Decision Records for the Daydii project. ADRs document important architectural decisions, their context, and consequences.

## ADR Format

Each ADR follows this structure:

```markdown
# ADR-XXXX: Title

**Status:** [Proposed | Accepted | Deprecated | Superseded]
**Date:** YYYY-MM-DD
**Deciders:** [List of people involved]
**Technical Story:** [Brief description/ticket reference]

## Context

What is the issue that we're seeing that is motivating this decision or change?

## Decision

What is the change that we're proposing or have agreed to implement?

## Consequences

What becomes easier or more difficult to do and any risks introduced by this change?

## Options Considered

### Option 1: [Title]

**Pros:**

- [List advantages]

**Cons:**

- [List disadvantages]

### Option 2: [Title]

**Pros:**

- [List advantages]

**Cons:**

- [List disadvantages]

## Implementation

How will this decision be implemented?

## Related Decisions

- [Links to related ADRs]
```

## Current ADRs

| ADR                                                         | Title                             | Status   | Date       |
| ----------------------------------------------------------- | --------------------------------- | -------- | ---------- |
| [ADR-0001](./ADR-0001-react-native-reanimated-mandatory.md) | React Native Reanimated Mandatory | Accepted | 2025-01-15 |
| [ADR-0002](./ADR-0002-sqlite-local-first-architecture.md)   | SQLite Local-First Architecture   | Accepted | 2025-01-10 |
| [ADR-0003](./ADR-0003-glass-morphism-design-system.md)      | Glass Morphism Design System      | Accepted | 2025-01-08 |
| [ADR-0004](./ADR-0004-clerk-authentication-provider.md)     | Clerk Authentication Provider     | Accepted | 2025-01-05 |
| [ADR-0005](./ADR-0005-turborepo-monorepo-structure.md)      | Turborepo Monorepo Structure      | Accepted | 2025-01-03 |
| [ADR-0006](./ADR-0006-trpc-api-layer.md)                    | tRPC API Layer                    | Accepted | 2024-12-28 |
| [ADR-0007](./ADR-0007-drizzle-orm-database-layer.md)        | Drizzle ORM Database Layer        | Accepted | 2024-12-25 |
| [ADR-0008](./ADR-0008-posthog-analytics-platform.md)        | PostHog Analytics Platform        | Accepted | 2024-12-20 |
| [ADR-0009](./ADR-0009-expo-react-native-framework.md)       | Expo React Native Framework       | Accepted | 2024-12-15 |
| [ADR-0010](./ADR-0010-swipe-based-navigation.md)            | Custom Swipe-Based Navigation     | Accepted | 2024-12-10 |

## ADR Process

### Creating a New ADR

1. **Copy the template**: Start with the ADR template above
2. **Assign number**: Use the next sequential ADR number
3. **Research options**: Document all viable alternatives
4. **Team discussion**: Present to the development team
5. **Decision**: Mark as "Accepted" when agreed upon
6. **Implementation**: Update codebase according to the decision

### ADR Lifecycle

- **Proposed**: Initial draft, under discussion
- **Accepted**: Decision made and being implemented
- **Deprecated**: No longer recommended, but still in use
- **Superseded**: Replaced by a newer ADR

### When to Create an ADR

Create an ADR for decisions that:

- Have long-term impact on the system architecture
- Are expensive to reverse (high cost of change)
- Affect multiple teams or components
- Have significant trade-offs
- Set precedents for future decisions

### Examples of ADR-worthy Decisions

- Choice of programming language or framework
- Database technology selection
- Authentication/authorization approach
- API design patterns
- Deployment architecture
- Testing strategy
- Monitoring and observability approach

## Related Documentation

- [Technical Architecture](../backend-architecture.md)
- [API Requirements](../api-requirements.md)
- [Implementation Status](../../implementation-status.md)
- [Development Setup](../../development-setup.md)
