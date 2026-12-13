# Software Development

**Skill ID:** `software-development`  
**Version:** 1.0  
**Purpose:** Implement software changes safely and systematically.

## Instructions
1. Understand the requested change.
2. Inspect the relevant existing implementation.
3. Identify dependencies and affected components.
4. Check existing project conventions.
5. Plan the smallest appropriate change.
6. Implement without unnecessarily rewriting working functionality.
7. Run relevant tests.
8. Inspect the resulting changes.
9. Document modified files and outstanding issues.

## Rules
- Follow the existing architecture unless there is a justified reason to change it.
- Prefer small, reversible changes.
- Never invent successful test results.
- Never expose secrets or credentials.
- Do not use unrestricted shell execution or arbitrary code execution.
- Use approved tools and validated operations.
- Require permission for destructive or consequential operations.

## Git rules
- Respect the user's specified branch and commit instructions.
- Do not merge, deploy or migrate without permission.
- Report commit IDs when commits are made.
- Distinguish local verification from CI verification.

## Output
- Changes made
- Files affected
- Tests performed
- Test results
- Remaining issues
- Next recommended step
