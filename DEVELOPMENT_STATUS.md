# Development checkpoint

## Milestone 1 · Isolated setup
- Workspace: `/workspace/Soft-Robotics-Exploration`. Confirmed independent Git root, `develop` branch and sole intended remote.
- Cloud: existing blank Cloud host. Dedicated environment creation is not exposed in this session.
- Remote: exact repository lookup returned no accessible match. Authenticated GitHub account is `justdobruce`; GraphQL and REST repository creation failed with integration permission (REST HTTP 403). Local commits remain available.
- Changed: AGENTS.md and this checkpoint. No personal-site repository or project settings were used.
- Next: implement and verify Project 01 reference math, lessons and learning interface. Configure Firebase after dedicated account setup and verify before private-data deployment.

## Milestone 2 · Project 01 numerical model and curriculum
- Added five Korean theory lessons, five assessment questions, three simulation experiments, three coding exercises and final validation. Later projects contain roadmap metadata only.
- Files: projects/01-kinematics/{content,exercises,model}.js, reference.py, cases.json; tests/model.test.js and tests/test_reference.py.
- Checked shared values in JavaScript and NumPy across 13 fixtures, including dual branches, near boundaries, no reach, and singularity.
- Next: package the application shell and verify browser learning, Pyodide, and data handling.

## Milestone 3 · Local platform and execution
- Added responsive UI, Dashboard, Learning Space, Study Journal, Roadmap and Settings, append-only IndexedDB records, import/export, quiz, simulator, and worker execution.
- Pyodide/NumPy/Matplotlib are vendored. The opaque sandbox uses CSP to deny network and requests only allowlisted public runtime assets from the parent. Actual browser NumPy and Matplotlib output verified.
- Added Firebase integration and default-deny rules with owner placeholder. Production Firebase remains disabled. Added independent Pages workflow and a static allowlist packaging step.
- Checks: JS model/record tests 16/16. Python shared-model tests passed. Local build under the target subpath responds.
- Next: run full browser and Firestore emulator checks. Recheck external publishing permissions after the repository exists.
