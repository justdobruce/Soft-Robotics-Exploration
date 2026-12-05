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

## Milestone 4 · Acceptance checks and recovery
- Browser acceptance (`tests/browser.py`) passed on Chromium at desktop, tablet, and phone viewport sizes. It completed all 13 requirements through the UI, checked live NumPy output and Matplotlib PNG, invalid code feedback, Stop, 12-second termination, opaque worker, blocked network and storage, local restore, light/dark, offline theory, journal views, duplicate import, and two independent browser contexts via backup transfer.
- Firestore emulator (`tests/firestore-rules.mjs`) passed with the test UID: two allowed contexts, rejected anonymous/other/unverified accounts, immutable IDs, initial history restore, and two independent offline/concurrent code revisions preserved after reconnect. This did not use a real Google login or live backend.
- JS tests: 16 passed. Python reference: 2 suites passed with 13 shared fixtures. Validated JavaScript syntax and clean Git whitespace checks. Static app served and checked under `/Soft-Robotics-Exploration/`.
- Added curriculum prerequisite evaluator, theory diagrams, owner-only loading in configured auth mode, and README. Shared GitHub Pages origin is explicitly session-only.
- External blockers: owner-facing GitHub repository creation returned HTTP 403 for the connected GitHub integration, so no remote push, PR or Pages publication exists. No dedicated Firebase project, Google sign-in configuration or approved dedicated hosting origin is connected. No paid services were activated.
- Exact next step: after Bruce creates the empty robotics repository and grants the connector access, verify remote identity and push develop, then open a PR. Ask for explicit public-visibility and dedicated-origin approval where needed. Configure a dedicated Spark project and verify Google sign-in and real-session sync before enabling it. No changes are needed in the personal site.

## Milestone 5 · Repository found and Firebase Hosting staging verified
- GitHub confirmed `justdobruce/Soft-Robotics-Exploration` exists, is public and empty, has default branch name `main`, and has Pages disabled. The authenticated Git push of the initial checkpoint to `main` returned HTTP 403. Environment status confirmed the repository is outside the GitHub App installation's repository selection. No remote refs were changed.
- Prepared a separate Firebase Hosting package with an initial Google registration page and a subsequent owner-verified release. Production settings and Rules are rendered into an untracked staging directory, with no owner settings included in the Pages package. The private sync site requires explicit approval for the Firebase project's dedicated default `firebaseapp.com` origin.
- Tests: JavaScript 16/16, Python 3/3. Hosting Emulator served the site and registration page, verified the initial app configuration was disabled, and verified Firestore rules were absent from public files. This was a demo project, with no live account or deployment. The isolated Firebase CLI reported no authenticated account.
- Next for Pages: after the owner adds this repository to the connector's repository selection, confirm push access and inspect current remote refs. If still empty, retry the initial `main` bootstrap push once, then push `develop`, create a PR, configure Pages to use GitHub Actions, merge the verified code and confirm the deployed subpath returns the correct site.
- Next for Firebase: after the owner creates a dedicated Spark project, approves its separate origin, and supplies the public Web SDK configuration, obtain authorized administration access for that project. Prepare the initial Hosting deployment and default-deny rules, have the owner log in directly to enroll, then restrict access to the approved UID, redeploy, and test real cross-device sync. Keep private credentials, user records, and the owner UID out of the public repository.

## Milestone 6 · Repository pushed and initial PR merged
- Confirmed the owner authorized the GitHub App for this repository. Bootstrapped `main` at `701e343` and pushed the verified development branch. [PR #1](https://github.com/justdobruce/Soft-Robotics-Exploration/pull/1) merged to `main` at `357d1f96a27d747df54a687270e4e426c2f0cddf`.
- Checks rerun on the release source: JavaScript 16/16, Python 3/3. Cloud preview returned the app under the correct project subpath. GitHub Pages could not be enabled through the GitHub App API (HTTP 403 for the create-Pages API). The first [Pages workflow](https://github.com/justdobruce/Soft-Robotics-Exploration/actions/runs/47350057859) stopped in configure-pages because Pages was disabled.
- Opened the Firebase Console in the Cloud Browser. Google sign-in is required and the user has to complete it directly. No authenticated Firebase project has been changed.
- Next for Pages: when the owner chooses **GitHub Actions** as the Pages source, verify the Pages resource and rerun the failed workflow. Wait for the deployment to succeed and fetch the expected public path and assets.
- Next for Firebase: after the owner confirms direct Google login, create only the isolated Spark project, configure Google Authentication and Firestore rules with owner-only access, then deploy and check the dedicated domain. Pause for any service-agreement acceptance or new permissions that require the owner.

## Milestone 7 · GitHub Pages live and Firebase setup awaiting consent
- The owner enabled the GitHub Actions Pages source. Reran the original workflow on main commit `357d1f96a27d747df54a687270e4e426c2f0cddf`; [deployment run 47350057859](https://github.com/justdobruce/Soft-Robotics-Exploration/actions/runs/47350057859) completed successfully.
- [Public project site](https://justdobruce.github.io/Soft-Robotics-Exploration/) returned HTTPS 200. Verified that the live HTML, CSS, main and simulator JavaScript, sandbox worker and Pyodide WASM match the source copies byte for byte. The WASM response has `application/wasm` content type. Direct browser automation of the public URL hit a certificate trust error in the Cloud test browser; the matching local preview passed dashboard, equations, simulator, Python/NumPy, and 390 px phone viewport checks with Chromium.
- Firebase Cloud Browser sign-in succeeded. Filled the dedicated project name `Soft Robotics Exploration` and disabled optional Google Developer Program enrollment. Firebase requires agreement to its terms before the first project can be created, so the checkbox remains untouched and the form is ready for the owner's explicit confirmation. No project, billing, or account changes have been made.
- Next: upon explicit consent, resume the Firebase project form and create only the robotics project under Spark. Configure the authorized account, Google Auth, Firestore and locked rules, then verify real synchronization on the approved isolated origin. The public GitHub Pages site remains available in session mode in the meantime.

## Milestone 8 · Dedicated Firebase project, web app, and locked Firestore
- Verified the owner's new `soft-robotics-exploration` Firebase project is on Spark ($0/month). Registered **Soft Robotics Exploration Web** and selected the project's default Firebase Hosting site. No Hosting release has been deployed.
- Created the default Firestore database in Standard edition, Seoul (`asia-northeast3`), with production-mode deny-all rules. Paid backups are off. An unauthenticated request to the live Firestore `profiles` path returned HTTP 403 `PERMISSION_DENIED`.
- Initialized Firebase Authentication and prepared the Google sign-in form. The account support email is required before Google login can be saved. The authenticated owner was asked to approve use of the current Google account for the exclusive learning-record UID, the Google OAuth support email, the dedicated Firebase Hosting origin, and the separate Cloud Shell terms. The Google provider has not yet been saved and the Cloud Shell consent checkbox is untouched.
- Next: after confirmation, save the Google provider and open Cloud Shell in this project. Obtain the Firebase Web SDK configuration through the supported CLI, deploy the enrollment build with deny-by-default rules, verify the owner's Firebase UID via the enrollment flow, then deploy the restricted rules and enabled Hosting build and test real cross-session synchronization.

## Milestone 9 · Google provider enabled, Cloud Shell API authorization pending
- Owner approved the Cloud Shell terms, support email and dedicated Firebase origin. Accepted the terms and initialized the browser Cloud Shell session with the isolated Firebase project selected. Google separately asks whether Cloud Shell can call Google Cloud APIs using the signed-in user's credentials; explicit authorization was requested before proceeding.
- Set the OAuth display name to **Soft Robotics Exploration** and applied the approved support email. Verified that the Google sign-in provider is enabled and the canonical Firebase Hosting domain is present among the approved domains. Neither deployment nor access-rule changes have been made.
- GitHub Pages remains live (HTTPS 200). Firestore is still locked by its production defaults.
- Next: once explicitly authorized, approve the prompt in the existing Cloud Shell session, use only project `soft-robotics-exploration` for CLI operations, and deploy and verify the staged enrollment and restricted sync release. Use the approved account's verified UID for Firestore access.

## Milestone 10 · Firebase Hosting enrollment release is live
- Owner approved the Google Cloud API prompt for this project. Activated the Cloud Shell session and verified the Firebase CLI could read exactly one registered web app in `soft-robotics-exploration`.
- Built from remote commit `81631bf43b4417a2c380e14809ca75da7da99de6` and deployed Hosting, Firestore rules, and index settings only to the Spark robotics project. The first build leaves learning sync disabled and allows the owner to enroll for a verified UID.
- [Firebase site](https://soft-robotics-exploration.firebaseapp.com/) and [owner enrollment](https://soft-robotics-exploration.firebaseapp.com/owner-setup.html) returned HTTPS 200. Public Firestore rules paths returned 404, anonymous Firestore queries returned 403, and the deployed config confirmed no approved UID and disabled sync.
- Opened Google enrollment and selected the preapproved account. Google displayed its first-login consent for basic profile and email sharing with this app. Asked the owner to complete the sign-in on the enrollment page. This creates only an auth account while the live Firestore Rules continue denying record access.
- Next: after the owner confirms login, match the verified Google provider record to the approved email, stage the approved UID locally in Cloud Shell, deploy Hosting and the owner-only production rule, verify that the enrollment page is removed, and check authentication and sync. Keep the UID and SDK configuration out of the public repository.

## Milestone 11 · Owner-only sync release deployed
- Matched the approved Firebase Authentication user with a targeted console search and confirmed Google as the provider. Deployed Hosting and owner-only Firestore Rules to the existing Spark project. No account data was put in Git.
- Live configuration enables sync for the approved account. The enrollment page returns 404 and anonymous reads of the owner's events return 403. The production settings page loads and opens Google sign-in.
- Google required a device identity check during the automated sign-in test. Signed-in production sync across devices remains unverified. Use the approved account on the main Firebase site to finish Google's device verification and check sync status.
