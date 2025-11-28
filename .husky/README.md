# Pre-commit Hooks Setup

This directory contains Git hooks managed by Husky to ensure code quality before commits.

## Hooks Configured

### `pre-commit`

Runs before each commit to check:

- **ESLint**: Code linting and auto-fixing
- **Prettier**: Code formatting
- **TypeScript**: Type checking
- **Only on staged files** (via lint-staged)

### `commit-msg`

Validates commit message format using conventional commits:

- `feat(scope): description` - New features
- `fix(scope): description` - Bug fixes
- `docs: description` - Documentation changes
- `style: description` - Code style changes
- `refactor: description` - Code refactoring
- `test: description` - Test changes
- `chore: description` - Build/tool changes

## Setup Instructions

1. **Install dependencies** (run from project root):

   ```bash
   npm install
   ```

2. **Initialize husky** (run from project root):

   ```bash
   npm run prepare
   ```

3. **Test the setup**:
   ```bash
   # This should trigger pre-commit hooks
   git add .
   git commit -m "test: verify pre-commit hooks"
   ```

## Manual Quality Checks

Run these commands manually if needed:

```bash
# From project root
npm run lint          # Lint all workspaces
npm run format        # Format all workspaces
npm run type-check    # Type check all workspaces

# From mobile app directory
npm run quality-check # Run all checks for mobile app
```

## Bypassing Hooks (Emergency Only)

```bash
# Skip pre-commit hooks (not recommended)
git commit --no-verify -m "emergency: bypass hooks"
```

## Troubleshooting

- **Hook not running**: Check that files are executable (`chmod +x .husky/*`)
- **Lint errors**: Run `npm run lint` to auto-fix issues
- **Type errors**: Run `npm run type-check` to see detailed errors
- **Format issues**: Run `npm run format` to auto-format files
