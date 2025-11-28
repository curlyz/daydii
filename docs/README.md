# Daydii Documentation

Comprehensive documentation for the Daydii mobile wellness platform - your complete resource for development, operations, and maintenance.

## Quick Navigation

### 🚀 Getting Started

- **[Developer Onboarding](./onboarding/README.md)** - Complete setup guide for new developers
- **[Development Setup](./development-setup.md)** - Local development environment
- **[Project Summary](./project-summary.md)** - High-level project overview

### 🏗️ Architecture & Design

- **[Architecture Overview](./architecture/README.md)** - System architecture and decisions
- **[Architecture Decision Records (ADRs)](./architecture/adr/README.md)** - Technical decision history
- **[API Documentation](./api/README.md)** - Complete API reference with examples
- **[Design System](./design/README.md)** - Glass morphism UI components

### 🔧 Development & Operations

- **[Troubleshooting Guide](./troubleshooting/README.md)** - Solutions for common issues
- **[Operations & Maintenance](./operations/README.md)** - Production operations runbooks
- **[Features Documentation](./features/README.md)** - Feature-specific implementation guides
- **[Implementation Status](./implementation-status.md)** - Current feature development status

### 🤖 Automation & Tools

- **[Documentation Automation](./automation/README.md)** - Automated documentation processes
- **[Development Tools](./development/README.md)** - Debug tools and utilities

## Documentation Standards

### File Organization

```
docs/
├── README.md                     # This file - main documentation index
├── project-summary.md            # High-level project overview
├── development-setup.md          # Local development setup
├── implementation-status.md      # Feature implementation tracking
│
├── api/                         # API documentation
│   ├── README.md               # Complete API reference
│   └── generated/              # Auto-generated API docs
│
├── architecture/               # Technical architecture
│   ├── README.md              # Architecture overview
│   ├── adr/                   # Architecture Decision Records
│   │   ├── README.md          # ADR index and process
│   │   ├── ADR-0001-*.md      # Individual ADRs
│   │   └── ADR-0002-*.md
│   └── diagrams/              # Architecture diagrams
│
├── onboarding/                # Developer onboarding
│   └── README.md              # Complete onboarding guide
│
├── troubleshooting/           # Problem resolution
│   └── README.md              # Troubleshooting guide
│
├── operations/                # Production operations
│   └── README.md              # Operations runbooks
│
├── features/                  # Feature documentation
│   ├── README.md              # Features overview
│   ├── authentication.md     # Auth implementation
│   ├── sleep-tracking.md     # Sleep features
│   └── sports-community.md   # Sports features
│
├── design/                    # Design system
│   ├── README.md              # Design overview
│   ├── glassmorphism-design-system.md
│   └── ui-ux-guidelines.md
│
├── development/               # Development tools
│   ├── README.md              # Development overview
│   ├── debug-logging-system.md
│   └── skia-graphics.md
│
└── automation/               # Documentation automation
    └── README.md             # Automation tools and processes
```

### Writing Standards

#### Content Guidelines

- **Clarity**: Write for your audience's technical level
- **Completeness**: Include all necessary information
- **Currency**: Keep information up-to-date
- **Consistency**: Follow established patterns and terminology

#### Formatting Guidelines

- **Headers**: Use descriptive, hierarchical headers
- **Code blocks**: Include language hints and proper indentation
- **Links**: Use descriptive link text, verify all links work
- **Examples**: Include practical, working examples

## Documentation Health

### Current Status ✅

| Category              | Status      | Last Updated | Coverage |
| --------------------- | ----------- | ------------ | -------- |
| **API Documentation** | ✅ Complete | 2025-01-02   | 100%     |
| **Architecture Docs** | ✅ Complete | 2025-01-02   | 95%      |
| **Onboarding Guide**  | ✅ Complete | 2025-01-02   | 100%     |
| **Troubleshooting**   | ✅ Complete | 2025-01-02   | 90%      |
| **Operations**        | ✅ Complete | 2025-01-02   | 95%      |
| **Feature Docs**      | ⚠️ Partial  | 2024-12-15   | 75%      |
| **Component Docs**    | ⚠️ Partial  | 2024-12-10   | 60%      |

### Recent Updates

#### January 2025

- ✅ Complete documentation restructure
- ✅ Added comprehensive API documentation
- ✅ Created Architecture Decision Records (ADRs)
- ✅ Established troubleshooting guides
- ✅ Built operations & maintenance runbooks
- ✅ Created developer onboarding documentation
- ✅ Set up documentation automation

## Search & Discovery

### Common Searches

| Looking for...             | Start here                                     |
| -------------------------- | ---------------------------------------------- |
| **Setup instructions**     | [Developer Onboarding](./onboarding/README.md) |
| **API endpoints**          | [API Documentation](./api/README.md)           |
| **Error solutions**        | [Troubleshooting](./troubleshooting/README.md) |
| **Architecture decisions** | [ADRs](./architecture/adr/README.md)           |
| **Production issues**      | [Operations Guide](./operations/README.md)     |
| **Feature implementation** | [Features](./features/README.md)               |
| **UI components**          | [Design System](./design/README.md)            |

## Contributing to Documentation

### Making Updates

1. **Small Changes**: Edit files directly and create PR
2. **Large Changes**: Create issue first to discuss approach
3. **New Features**: Update relevant docs as part of feature PR

### Documentation Checklist

When updating documentation:

- [ ] Content is accurate and complete
- [ ] Examples are tested and working
- [ ] Links are valid and descriptive
- [ ] Formatting follows style guide
- [ ] Related documentation is cross-referenced
- [ ] "Last Updated" date is current

## Feedback & Support

### Getting Help

| Type of Help               | Where to Ask                                         |
| -------------------------- | ---------------------------------------------------- |
| **Technical Issues**       | [Troubleshooting Guide](./troubleshooting/README.md) |
| **Setup Problems**         | #engineering (Slack)                                 |
| **Architecture Questions** | Technical leads                                      |
| **Documentation Issues**   | #documentation (Slack)                               |

---

**Welcome to the Daydii documentation ecosystem!** 🎉

Whether you're a new developer getting started, an experienced engineer diving deep into the architecture, or an operator managing production systems, you'll find the information you need here.

---

_Documentation maintained by the Daydii Engineering Team_  
_Last comprehensive review: January 2025_  
_Next scheduled review: April 2025_
