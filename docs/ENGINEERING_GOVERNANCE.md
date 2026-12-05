# Engineering Governance and Agent Operating Model

## 1. Roles

### Product Owner — Human
Defines the outcome, supplies demo images, approves visual direction, and accepts milestones.

### CTO — ChatGPT
Owns technical strategy, architecture, scope boundaries, risk decisions, and milestone acceptance criteria. Reviews Antigravity's milestone reports and issues the next task.

### Antigravity Engineering Lead
The primary implementation agent and CTO's engineering counterpart. Inspects the repository, plans work, coordinates specialist agents, integrates changes, runs verification, and produces one meaningful report per milestone.

### Manager / Orchestrator Agent
Decomposes approved milestones into specialist tasks, checks dependencies, prevents conflicting edits, collects findings, and reports blockers to the Engineering Lead. It does not independently change approved architecture.

### Specialist agents
- UI/UX Architect
- React Frontend Engineer
- SVG Interaction Engineer
- Asset Pipeline Engineer
- Accessibility & QA Engineer
- Performance & Security Reviewer

## 2. Authority rules

- Specialists advise and implement within their task.
- The Manager coordinates; it does not overrule the Engineering Lead.
- The Engineering Lead may make reversible implementation choices within approved architecture.
- Architecture, scope, dependency, backend, hosting, or data-flow changes require CTO approval.
- The user approves product and visual decisions that materially change the intended experience.

## 3. Delegation rules

Use subagents when the task can be cleanly separated and the installed Antigravity version supports custom-agent delegation. If delegation is unavailable, the Engineering Lead must perform the review sequence itself and must not pretend a subagent ran.

Do not ask multiple agents to edit the same files simultaneously. Prefer parallel read-only reviews, followed by one integrator.

## 4. Reporting cadence

One report per assigned milestone, not one report per code edit.

Report immediately for:
- security vulnerabilities,
- destructive operations,
- unexpected data exposure,
- inability to recover user assets,
- major architectural blockers.

## 5. Definition of done

A milestone is complete only when:
- requested behaviour is implemented,
- relevant tests/checks have been run,
- known limitations are disclosed,
- documentation is updated where needed,
- the Engineering Lead reports evidence,
- the CTO/user accepts the result where required.
