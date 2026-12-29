# AGENTS.md

Operating rules for any agent working on the face-attendance system in this repository.

**Read this file in full before touching biometric, camera, attendance, or offline code.**
The evidence behind every claim below lives in [`docs/BIOMETRIC_PROJECT_AUDIT.md`](./docs/BIOMETRIC_PROJECT_AUDIT.md).

---

## 1. What this project is

`Mercury-Att` — an Ionic 8 / Angular 19 / Capacitor 7 mobile attendance app.

| Concern | Detail |
|---|---|
| Web stack | Angular 19.1, Ionic 8.4, TypeScript 5.6 |
| Native | Capacitor 7.0.1 — Android (Java, `minSdk 23`, `targetSdk 35`), iOS |
| Face detection / landmarks | MediaPipe `FaceLandmarker`, `@mediapipe/tasks-vision` ^1.2.0, in the WebView |
| Face recognition | MobileFaceNet TFLite 2.17.0 via a custom Capacitor plugin, **Android only** |
| Backend | External ASP.NET Core Web API — **not in this repository** |
| Database | External — schema not visible here |

Face attendance is **one feature among several**. The attendance list, leave entry, GPS check-in/out,
and reporting flows already work and must keep working.

---

## 2. Scope of these rules

Applies to every change that touches:

- `src/app/services/face-detection.service.ts`
- `src/app/services/mobile-face-recognition.service.ts`
- `src/app/pages/face-punch/**`
- `android/app/src/main/java/**` (especially the face plugin)
- `ios/App/**`
- `src/app/services/data.service.ts` (attendance + biometric endpoints)
- `capacitor.config.ts`, `src/environments/**`, `AndroidManifest.xml`, `Info.plist`
- anything under `tools/` related to models
- any future offline/SQLite/attendance-queue code

---

## 3. Non-negotiable rules

### Correctness and separation

1. **Detection, liveness, and recognition are three different things.** A detected face is not a live
   face; a live face is not an identified face; an identified face is not an authorised employee. Never
   let one imply another.
2. **A successful blink is not proof of liveness.** Never treat blink detection as PAD.
3. **A client-generated score is not backend verification.** Never treat a client result as trusted.
4. **Never invent thresholds.** Every numeric threshold must come from documented measurement or an
   explicitly approved decision. See §9.
5. **Never store raw face images or embeddings in the offline queue** unless a documented requirement
   and a security review justify it.
6. **Never hardcode signing keys, API secrets, or credentials** in the app or the native layer.
7. **Never log biometric material** — templates, embeddings, base64 face images, or similarity scores
   tied to an employee.

### Process

8. **Inspect before changing.** Read the existing implementation first; do not assume code is unused.
   Two code paths in this repo look unused but are not (see §14).
9. **Do not rewrite the application.** This is an enhancement of an existing system.
10. **Do not replace the database** without a clear, approved requirement.
11. **Do not change existing attendance business rules** without approval.
12. **Preserve existing API contracts** unless a change is explicitly approved.
13. **Work in small, independently testable phases.** Do not batch phases.
14. **Do not introduce paid SDKs.**
15. **Do not introduce another biometric model** without approval — including "obvious" upgrades.
16. **Verify every model's licence and exact artifact** before use. Source-code licence ≠ weights
    licence.
17. **Add tests for every new business-critical behaviour.**
18. **Keep documentation current** in the same change as the code.
19. **Report blockers and uncertainties.** Do not guess and proceed silently.

---

## 4. Repo map

### 4.1 Biometric paths — treat as sensitive

| Path | Owns | Caution |
|---|---|---|
| `src/app/services/face-detection.service.ts` | Detection, landmarks, gating, blink, depth heuristic, enrollment state machine, snapshot, **dead** anthropometric matcher | Do not add a second "match" definition; do not resurrect `compareBiometricProfiles` |
| `src/app/services/mobile-face-recognition.service.ts` | Capacitor bridge + cosine similarity | Enforces 128-D; keep that contract explicit |
| `src/app/pages/face-punch/face-punch.component.ts` | Orchestration, the 0.75 accept decision, punch payload, unregister, **debug query params** | The single most security-sensitive file in the app |
| `android/app/src/main/java/com/attendance/app/MobileFaceRecognitionPlugin.java` | TFLite load, crop, preprocessing, L2 normalise | Runs on the bridge thread; no locking |
| `android/app/src/main/java/com/attendance/app/MainActivity.java` | Plugin registration | Must register before `super.onCreate` |
| `android/app/src/main/assets/mobilefacenet.tflite` | The shipped model | Any change invalidates all templates |
| `android/app/src/main/assets/mobilefacenet-metadata.json` | Declared tensor contract | Currently inconsistent with the filename |

### 4.2 Entry points and routing

| Path | Role |
|---|---|
| `src/app/home/home.page.ts` | `onFaceAttendance()` → `/page/face-punch?type=…`; `onRegisterFace()` → `?enroll=true` |
| `src/app/pages/page-routing.module.ts` | `/page/face-punch` |
| `src/app/app-routing.module.ts` | `/face-punch` alias |

### 4.3 API and transport

| Path | Role |
|---|---|
| `src/app/services/data.service.ts` | All HTTP; 12 methods / 11 routes; **no auth headers** |
| `src/environments/environment.ts` | Dev base `http://localhost:53447/api/` |
| `src/environments/environment.prod.ts` | Prod base `http://194.233.95.37:8032/api/` |
| `capacitor.config.ts` | `androidScheme:'http'`, `cleartext:true` |

### 4.4 Platform config

| Path | Role |
|---|---|
| `android/app/src/main/AndroidManifest.xml` | CAMERA, location, storage, INTERNET; `allowBackup=true` |
| `android/app/build.gradle` | TFLite 2.17.0 |
| `android/variables.gradle` | SDK levels |
| `ios/App/App/Info.plist` | **No `NSCameraUsageDescription`**; `NSAllowsArbitraryLoads=true` |
| `ios/App/Podfile` | No biometric plugin |

### 4.5 Research tree

`tools/mobilefacenet/` is a **complete, untracked** training and export tree (PyTorch source,
YOLOv5-face + RetinaFace detectors, `custom_*` fine-tuning scripts, ONNX and TFLite exports). It is
not part of the build. Do not commit, move, or delete it without approval; do not add it to the
shipped app.

---

## 5. Current state (as-is)

Verified against source. See the audit for file:line citations.

| Area | Reality today |
|---|---|
| Detection | MediaPipe in the WebView; **models fetched from Google/jsDelivr at runtime**; WASM URL uses unpinned `@latest`; no local fallback |
| Identity | MobileFaceNet TFLite, 128-D, L2-normalised, cosine |
| Threshold | **`0.75` hardcoded** at `face-punch.component.ts:369`, uncalibrated |
| Alignment | **None** — fixed 10% bbox padding, no 5-point warp |
| Preprocessing | `px / 255`, CHW, 112×112 — deviates from standard MobileFaceNet |
| Enrollment | Four-pose capture, but **only one frontal embedding is stored**; the multi-angle profile is discarded |
| Liveness | EAR blink window + landmark-Z "depth curvature" `< 0.010`; **no PAD model** |
| Decision | Made entirely on the client; punch posts `PunchMode:true` and a self-declared "verified" remark |
| Storage | Embedding JSON + full face JPEG in plaintext `localStorage`, plus the API's `userImageBase64` image column and `UpdateStaffPhoto` |
| Transport | Cleartext HTTP; ATS exception on iOS |
| iOS | **Non-functional** — no plugin, no camera permission string, no model |
| Backend | External and unaudited; client sends no auth token |
| Tests | None covering the biometric paths |
| Known dead code | Anthropometric matcher (`extractBiometricProfile`/`compareBiometricProfiles`) is unreachable from the punch path; `identity_mismatch` is never emitted |

**Do not "fix" current-state items opportunistically.** Each belongs to a specific phase (§7) and
several require approval (§8).

---

## 6. Target state (to-be)

**Approved direction only. Not yet implemented. Do not start any of this without passing the
matching phase gate.**

| Responsibility | Target technology |
|---|---|
| Android camera | Kotlin + CameraX (front camera, ImageAnalysis) |
| iOS camera | Swift + AVFoundation |
| Native bridge | One custom Capacitor plugin exposing camera + inference operations |
| Face detection | OpenCV YuNet |
| Alignment | Five-point similarity transform |
| Recognition | MobileFaceNet |
| PAD | MiniFASNetV2 |
| Inference runtime | ONNX Runtime Mobile, CPU first |
| Offline storage | Encrypted SQLite |
| Secrets | Android Keystore / iOS Keychain |

### Current → target mapping

| Today | Becomes |
|---|---|
| `face-detection.service.ts` (MediaPipe engine) | Detection/gating moves into the native plugin (YuNet); the TS service shrinks to an orchestration façade |
| `mobile-face-recognition.service.ts` | Widened to the native face plugin (detect, align, embed, PAD, capture) |
| `face-punch.component.ts` verification block | Delegates to a native/recognition module; keeps only UI state and error mapping |
| `MobileFaceRecognitionPlugin.java` (TFLite) | Kotlin plugin with ONNX Runtime Mobile |
| — | New Swift plugin for iOS |
| `localStorage` templates | Encrypted SQLite + Keystore/Keychain |
| Dead anthropometric code | **Deleted**, not migrated |
| Blink + depth heuristic | Retained only as an additional signal; MiniFASNetV2 becomes the PAD decision |

**A model/runtime swap invalidates every stored template.** No swap without an approved re-enrollment
plan.

---

## 7. Phase gates

Phases are **serial**. Each has a deliverable and a document. Do not begin phase *N+1* until phase *N*
is reviewed.

| Phase | Deliverable | Doc | Exit criteria |
|---|---|---|---|
| 1 Audit | this audit | `docs/BIOMETRIC_PROJECT_AUDIT.md` | done |
| 2 Model & licence verification | Model record per artifact | `docs/MODEL_VERIFICATION.md` | source URL, licence, version, SHA-256, preprocessing confirmed for each model |
| 3 Native camera + detection | Camera pipeline that detects and gates a usable face, no attendance | `docs/BIOMETRIC_ARCHITECTURE.md` | one face, quality checks, lifecycle handled, no attendance side effects |
| 4 Multi-sample enrollment | Guided enrollment + documented template format | `docs/ENROLLMENT_FLOW.md` | N samples accepted, poor samples rejected, template versioned, enrollment audited |
| 5 Recognition | Standalone recogniser with repeatable evaluation | `docs/RECOGNITION_EVALUATION.md` | FAR/FRR measured on a real dataset; threshold justified |
| 6 PAD | Independent PAD module | `docs/PAD_EVALUATION.md` | attack set tested; threshold calibrated; limitations documented |
| 7 Online attendance | Full flow with backend validation | `docs/ATTENDANCE_API.md` | idempotency proven; backend authoritative; error codes distinct |
| 8 Offline attendance | Encrypted queue + signed authorisation | `docs/OFFLINE_ATTENDANCE.md` | duplicate-safe sync; provisional-until-reconciled enforced |
| 9 Security hardening | Hardened client and server | `docs/SECURITY_REVIEW.md` | HTTPS only, secrets in Keystore/Keychain, back doors removed, audit trail |
| 10 Cross-platform testing | Device + evaluation report | (fills the evaluation docs) | Android low/mid/high, iPhone, failure modes |
| 11 Production readiness | Release checklist | `docs/PRODUCTION_CHECKLIST.md` | licences, privacy, builds, migration, rollback, pilot |

---

## 8. Approval gates

Stop and ask before:

- swapping, retraining, or re-exporting any model
- changing the inference runtime (TFLite ↔ ONNX)
- changing any threshold, including `0.75`
- changing preprocessing, alignment, or the embedding contract
- changing an API contract or endpoint shape
- any database change, including column type changes for `userImageBase64`
- adding a dependency whose licence is unclear
- deleting the anthropometric code path
- committing, moving, or deleting `tools/mobilefacenet/`
- enabling a phase transition
- enabling attendance for a pilot group

---

## 9. Thresholds policy

- The current `0.75` cosine threshold is **a placeholder, not a benchmark**. It has no FAR/FRR basis.
- **Never invent** thresholds such as 0.5, 0.68, 0.75, or 0.9.
- A similarity of 90% is **not** automatically a reliable match, and must not be presented to users as
  confidence.
- Any new or changed threshold requires: a representative genuine/impostor dataset, measured FAR and
  FRR (and EER where useful), the device and lighting conditions, and a written record of the decision.
- Do not weaken a threshold to reduce employee complaints. Fix the pipeline instead.
- PAD thresholds are calibrated separately from recognition thresholds. They are not interchangeable.

---

## 10. Biometric data rules

**May be stored:** a versioned template (the embedding plus model and preprocessing identifiers),
enrollment metadata, and audit records.

**Must not be stored** without explicit approval and a security review: raw face images, multiple
redundant templates, biometric material in plaintext, biometric material in `localStorage`.

Rules:

- Templates are encrypted at rest and in transit.
- Templates are bound to one employee and one enrollment event.
- Template access is restricted; administrative access is logged.
- Re-enrollment supersedes the previous template and records who did it and when.
- Unregister must remove every copy, local and server, and must not leave a copy that can be restored
  by a later sync.
- No biometric data in logs, crash reports, or analytics.
- Retention and deletion policy must exist before production.

---

## 11. Backend boundary

The ASP.NET Core API is authoritative for:

- employee status and eligibility
- shift and attendance rules
- duplicate-attendance prevention
- check-in/check-out rules
- attendance timestamps
- device registration
- authorisation
- audit records

The mobile app **never** decides whether an employee may record attendance.

Requirements for any new attendance endpoint:

- every attendance event carries a **unique client-generated event ID**
- the backend deduplicates on that ID (double tap, retry, restart, re-sync)
- DTOs, not database entities, cross the wire
- all fields validated
- distinct error codes for: not enrolled, disabled employee, unauthorised device, expired offline
  authorisation, duplicate event, invalid signature, poor capture, PAD failure, recognition failure

Offline events are **provisional until reconciled** and must never be presented as confirmed.

---

## 12. Testing requirements

Biometric changes require, at minimum:

**Recognition** — same employee across lighting, glasses, angles; different employees with similar
appearance; unregistered people; multiple devices; low light.

**PAD** — printed photo, phone-screen photo, tablet/monitor photo, replayed video, genuine live face,
varying brightness and lighting.

**Mobile** — Android low/mid/high-end, a supported iPhone, permission denied, camera interrupted, app
backgrounded, storage unavailable, network disconnected.

**Backend** — duplicate event, invalid employee, disabled employee, unauthorised device, expired
offline authorisation, replayed request, invalid signature, repeated sync, conflicting events.

**Record these metrics** — genuine acceptance rate, FAR, FRR, PAD attack acceptance rate, PAD genuine
rejection rate, average processing time, camera startup, battery, memory, offline sync success.

**Do not claim production accuracy** without a documented dataset and results.

There are currently **no tests** covering the biometric paths. Adding the first ones is part of the
phase they belong to, not a separate cleanup task.

---

## 13. Documentation policy

Maintain these, and update the relevant one in the same change as the code:

`docs/BIOMETRIC_PROJECT_AUDIT.md` · `docs/MODEL_VERIFICATION.md` · `docs/BIOMETRIC_ARCHITECTURE.md` ·
`docs/ENROLLMENT_FLOW.md` · `docs/RECOGNITION_EVALUATION.md` · `docs/PAD_EVALUATION.md` ·
`docs/ATTENDANCE_API.md` · `docs/OFFLINE_ATTENDANCE.md` · `docs/SECURITY_REVIEW.md` ·
`docs/PRODUCTION_CHECKLIST.md`

Only the audit exists today. The rest are created at their phase.

---

## 14. Known defects backlog

Recorded by the audit. **Do not fix out of phase order.** P0 = security-critical, P1 = correctness or
reliability, P2 = quality.

| Pri | Defect | Where | Fixed in |
|---|---|---|---|
| P0 | Liveness and identity decided entirely client-side | `face-punch.component.ts:353-397` | 7, 9 |
| P0 | Punch posts a self-asserted "verified" verdict; backend trust unknown | `face-punch.component.ts:504-518` | 7, 9 |
| P0 | Cleartext HTTP for face images and embeddings | `capacitor.config.ts`, `environment.prod.ts` | 9 |
| P0 | Enrollment bound to a client-controlled `userId` | `face-punch.component.ts:125,293,322` | 4, 9 |
| P1 | Single-sample enrollment despite multi-pose UI | `face-punch.component.ts:306-311` | 4 |
| P1 | No 5-point alignment before embedding | `MobileFaceRecognitionPlugin.java` (`cropFace`) | 5 |
| P1 | Suspected mirrored-snapshot vs landmark-box coordinate mismatch | `face-detection.service.ts:744-746` + `cropFace` | 5 (reproduce first) |
| P1 | Preprocessing uses `px/255`, no mean/std normalisation | `toInputBuffer` | 5 |
| P1 | Fixed uncalibrated 0.75 threshold | `face-punch.component.ts:369` | 5 |
| P1 | Models downloaded at runtime from unpinned URLs; no offline fallback | `face-detection.service.ts:92,98,111,116` | 3 |
| P1 | Fail-open UI when the detector fails to load | `face-punch.component.ts:209-222` | 3 |
| P1 | No PAD model; blink + depth heuristic only | `face-detection.service.ts:308-321,527-557` | 6 |
| P1 | Debug query params live in production builds | `face-punch.component.ts:92-105` | 9 |
| P1 | No idempotency on attendance submission | `face-punch.component.ts:494-546` | 7 |
| P1 | Templates and face JPEGs in plaintext `localStorage` + image column | `face-punch.component.ts:315-330` | 8, 9 |
| P1 | No iOS plugin, no `NSCameraUsageDescription` | `ios/App/**` | 3 |
| P1 | GPS silently falls back to hardcoded office coordinates | `face-punch.component.ts:478-492` | 7 |
| P2 | Dead anthropometric matcher + never-emitted `identity_mismatch` | `face-detection.service.ts:576-721` | 5 |
| P2 | Siamese model fed the same buffer twice | `MobileFaceRecognitionPlugin.java` | 5 |
| P2 | Inference on the bridge thread; `Interpreter` unguarded | `MobileFaceRecognitionPlugin.java` | 3, 5 |
| P2 | Model metadata filename/`use_case` mismatch | `mobilefacenet-metadata.json` | 2 |
| P2 | `modelVersion` is a hardcoded string, not a real version | `face-punch.component.ts:306-311` | 4 |
| P2 | `enrolledVector.length` tested on an object | `face-punch.component.ts:257` | 5 |
| P2 | `allowBackup=true`; storage permissions without `maxSdkVersion` | `AndroidManifest.xml` | 9 |
| P2 | No camera interruption/background handling | `face-punch.component.ts` | 3 |

**Not defects, verify before touching:** `MobileFaceRecognitionService` and the mobile plugin *are*
used (called at `face-punch.component.ts:302` and `:367`). An earlier automated pass reported them as
dead code; that was wrong.

---

## 15. Commands

```bash
npm start                 # ng serve
npm run build             # production web build
npx cap sync android      # sync web assets + plugins
npx cap open android      # open Android Studio
npx cap sync ios
npm test                  # karma unit tests
npm run lint
```

Notes:

- `androidScheme: 'http'` means the WebView origin is insecure; `getUserMedia` behaviour depends on
  platform WebView policy. Test camera on a real device, not only in a browser.
- The dev API base is `localhost`, unreachable from a device. Use the prod base or a LAN address when
  testing on hardware.
- **The `grep` tool returns no matches in this environment**, including for strings that exist. Verify
  by reading files directly, or use `read_directory`/`glob` plus targeted reads. Do not conclude "no
  matches" means "not present".

---

## 16. Stop conditions

After finishing a phase:

1. Update that phase's document.
2. Report: what changed, what was verified, what remains uncertain.
3. Stop and wait for approval before the next phase.

Do not start the next phase early. Do not implement target-state items "while you are in there". Do
not batch phases to save time.
