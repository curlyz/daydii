## Operational Notes
- Do not run dev mode, user already run it

## CRITICAL GIT SAFETY RULES
- **NEVER use `git reset --hard` or `git clean -fd` without explicit user permission**
- **ALWAYS do exactly what the user asks for git operations** - if they say "stash", use `git stash`, don't improvise
- **If `git stash` fails, work through the conflict properly** - use `git add` first if needed, or ask user how to proceed
- **Before any destructive git operation, ALWAYS ask user for confirmation**
- **When git operations fail, explain the error and ask for guidance instead of trying "fixes"**