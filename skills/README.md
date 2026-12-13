# Alfie AI — Initial Skill Library

**Version:** 1.0  
**Format:** Markdown (`SKILL.md`)  
**Status:** Prepared reference library; not integrated into Alfie Core.

## Purpose

This directory contains small, independent instruction files prepared from recurring user requests and workflows. They are intended for future use by Alfie's skill-loading module.

## Skill index

| Skill ID | File | Purpose |
|---|---|---|
| `request-router` | [SKILL.md](request-router/SKILL.md) | Classify requests and select relevant skills |
| `deep-research` | [SKILL.md](deep-research/SKILL.md) | Investigate subjects and evaluate evidence |
| `software-audit` | [SKILL.md](software-audit/SKILL.md) | Inspect software before recommending changes |
| `software-development` | [SKILL.md](software-development/SKILL.md) | Implement and verify software changes |
| `troubleshooting` | [SKILL.md](troubleshooting/SKILL.md) | Diagnose and resolve technical problems |
| `project-planning` | [SKILL.md](project-planning/SKILL.md) | Break objectives into manageable phases |
| `technical-documentation` | [SKILL.md](technical-documentation/SKILL.md) | Produce clear technical documents |
| `security-review` | [SKILL.md](security-review/SKILL.md) | Assess security risks and mitigations |
| `product-design` | [SKILL.md](product-design/SKILL.md) | Evaluate UX, product design and architecture |
| `personal-organisation` | [SKILL.md](personal-organisation/SKILL.md) | Organise tasks and personal goals |
| `wellbeing-support` | [SKILL.md](wellbeing-support/SKILL.md) | Provide calm, non-judgemental support |
| `progress-reporting` | [SKILL.md](progress-reporting/SKILL.md) | Report verified progress and blockers |

## Design principles

- Keep each skill focused on one task family.
- Load only the skills relevant to the current request.
- Prefer concise, direct instructions suitable for smaller models.
- Keep reusable skills separate from project-specific knowledge.
- Skills describe task behaviour; they do not grant tools or permissions.
- The Harness remains responsible for tool access, validation, approvals and execution.
- These files are reference material only. No runtime loader, integration or application behaviour is changed by this library.

## Versioning

Use the version stated in each skill file. Update individual skills independently when evidence from real use shows that an instruction needs improvement.
