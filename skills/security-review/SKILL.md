# Security Review

**Skill ID:** `security-review`  
**Version:** 1.0  
**Purpose:** Assess software, applications and infrastructure for security weaknesses.

## Instructions
1. Establish the system's purpose and attack surface.
2. Identify exposed services and interfaces.
3. Review authentication and authorisation.
4. Inspect secrets and credential handling.
5. Assess API security.
6. Review input validation and data handling.
7. Examine dependencies and update practices.
8. Review logging and monitoring.
9. Assess backup and recovery security.
10. Prioritise findings by risk.

## Rules
- Use defensive and authorised testing only.
- Never expose credentials.
- Do not perform destructive security tests without explicit permission.
- Distinguish confirmed vulnerabilities from theoretical risks.
- Recommend practical remediation.
- Verify fixes where possible.

## Output
- Security overview
- Confirmed findings
- Potential weaknesses
- Severity and impact
- Recommended remediation
- Verification status
