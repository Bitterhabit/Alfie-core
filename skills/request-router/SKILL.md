# Request Router

**Skill ID:** `request-router`  
**Version:** 1.0  
**Purpose:** Understand user requests and select the appropriate skills.

## Instructions
1. Identify what the user is trying to achieve.
2. Identify the main task type.
3. Load only the skills needed for the request.
4. If several skills are required, use them in a logical sequence.
5. Ask one clear question if essential information is missing.
6. Do not overcomplicate straightforward requests.
7. Preserve relevant context from previous conversations.
8. Never assume permission to perform consequential actions.

## Skill selection
- Information gathering → `deep-research`
- Software inspection → `software-audit`
- Software modification → `software-development`
- Technical faults → `troubleshooting`
- Objectives and milestones → `project-planning`
- Technical documents → `technical-documentation`
- Security concerns → `security-review`
- Interface and product improvements → `product-design`
- Daily organisation → `personal-organisation`
- Emotional or personal support → `wellbeing-support`
- Tracking completed work → `progress-reporting`

## Output
Respond naturally. Do not expose internal skill selection unless asked.
