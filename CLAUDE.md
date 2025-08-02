## Operational Notes
- Do not run dev mode, user already run it

## Navigation Architecture

### SwipeNavigator + Modal System
The app uses a **custom swipe-based navigation** as the primary interface, NOT React Navigation stacks. 

**Primary Navigation:** `SwipeNavigator.tsx`
- Horizontal swipe between: Sleep → Focus → Habit → Healing
- Each screen is rendered in a PagerView with ambient backgrounds
- No traditional stack-based routes

**Modal Navigation:** `ModalNavigationContext.tsx` + `ModalNavigator.tsx`
- For secondary screens that need full-screen presentation
- Used for: SleepHistory, detailed views, settings screens
- Pattern:
```tsx
const { presentModal } = useModalNavigation();

// Present modal
presentModal(
  <SomeScreen navigation={{ goBack: () => {} }} />,
  'modal-type'
);
```

**Integration Pattern:**
```tsx
// App.tsx
<ModalNavigationProvider>
  <SwipeNavigator />
  <ModalNavigator />
</ModalNavigationProvider>
```

**When to use each:**
- **SwipeNavigator**: Core app screens, primary user flows
- **Modal Navigation**: Secondary screens, detailed views, settings

## CRITICAL GIT SAFETY RULES
- **NEVER use `git reset --hard` or `git clean -fd` without explicit user permission**
- **ALWAYS do exactly what the user asks for git operations** - if they say "stash", use `git stash`, don't improvise
- **If `git stash` fails, work through the conflict properly** - use `git add` first if needed, or ask user how to proceed
- **Before any destructive git operation, ALWAYS ask user for confirmation**
- **When git operations fail, explain the error and ask for guidance instead of trying "fixes"**