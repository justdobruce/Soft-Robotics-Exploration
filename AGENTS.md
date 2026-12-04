# Soft Robotics Exploration by Bruce

## Isolation and checkpoints

- Before changes, verify the working directory is the dedicated checkout, the remote is `https://github.com/justdobruce/Soft-Robotics-Exploration.git`, and the branch is the robotics development branch. Stop if the checkout is wrong. Never access or reuse Bruce's personal site's repository, workspace, environment, databases, browser storage, credentials, or deployment settings.
- Prefer a dedicated Codex Cloud environment. A shared Cloud host is allowed with an independent checkout, dependencies, credentials, Git history and deploy settings. Keep main and production stable.
- Read `DEVELOPMENT_STATUS.md` on resume. Record each tested milestone, files, checks, known issues, and the next step. Use small commits on develop and push when permitted. Checkpoint safely before limits or interruption. Report blockers and ask for owner approval for visibility, authentication, authorization and sensitive account changes.

## Learning platform

- Teach in Korean with standard English engineering terms. Progress from physical concepts and mathematical derivation through algorithm, code, simulation, testing and interpretation. Explain model assumptions and distinguish simulation from physical results.
- Maintain separate Learning Space and Study Journal with unified responsive navigation, Inter/Noto Sans KR/JetBrains Mono, accessible light/dark themes, the existing colors, and touch/keyboard access.
- Prewrite lessons, worked models, progressive hints, experiments, quizzes, troubleshooting and graders. Keep solutions hidden by default and require independent coding. Browser-only learning on phones, tablets and PCs. Zero paid services, required installations, required hardware purchases or runtime AI/Codex calls. For advanced projects, check browser/CPU feasibility and adapt fidelity transparently.
- Implement only requested projects. Add projects in dedicated folders with stable IDs and preserve history. Gate completion on all required lessons and experiments, at least 80% theory, all coding tests, and final validation. Unlock implemented successors only. For unimplemented successors, show Ready for Development and a copyable prompt. Develop a successor only on explicit request, using topics, difficulty, language, emphasis and exported learning records only as supplied.
- Maintain reference Python/NumPy, JavaScript simulator, shared numerical fixtures, true Python in a time-bounded isolated worker, Matplotlib, and rule-based feedback. Protect data and credentials from learner code and untrusted imports. Use an opaque execution origin and keep app state outside it.

## Data and publishing

- Preserve stable activity IDs, versioned records, autosave, offline recovery, append-only merge, code conflicts, opt-in exports, and cross-device continuity. Track only active time and deduplicate across devices/tabs. Generate date-based daily, weekly, and monthly records in Asia/Seoul from actual evidence, with deterministic summaries.
- Use dedicated Firebase Google Auth and Firestore under Spark only. Deny reads/writes by default and authorize one explicitly approved UID at the data layer. Keep private records and secrets out of Git. Preserve existing storage namespaces. Shared GitHub Pages origins are not privacy boundaries. Enable persistent private storage and Firebase only in isolation.
- Keep site paths repository-relative, the Pages build independent, and production unpublished until checks pass. Verify Python/JS math, browser grading and security, persistence, import, progress, journals, offline, responsive pages, Firebase rejection and two-session sync when configured. Disclose unavailable verification precisely.
