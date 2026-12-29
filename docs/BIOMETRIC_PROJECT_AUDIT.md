# Biometric Project Audit — Face Attendance

**Phase:** 1 (existing project audit)
**Repository:** `d:\Inspire Systems\Attendence_App_V.1.0.0`
**Branch / commit:** `main` @ `f6a313e` (`new`), with an uncommitted working tree
**Audit date:** 2026-11-09
**Source changes made:** none — this document is the only artifact

---

## 0. Executive summary

The app already performs face attendance end to end, but it uses a **different architecture than the
target design**, and several of its security properties are weaker than its UI implies.

Two independent engines are in play:

1. **MediaPipe FaceLandmarker** running in the WebView does detection, landmarks, head-yaw gating,
   blink detection, and a "depth" anti-spoof check.
2. **MobileFaceNet (TFLite)** running in a custom Capacitor plugin on Android produces the 128-D
   identity embedding.

The Angular component joins them and owns the accept/reject decision. There is **no PAD model**, no
face alignment suitable for MobileFaceNet, no threshold calibration, and **no iOS implementation at
all**.

The single most important architectural fact for planning: **the backend is not in this repository**.
There is no `*.csproj`, `*.sln`, `Program.cs`, or controller anywhere outside `node_modules`. All
findings about server-side validation are therefore *assumptions about an external system* that must
be confirmed against the API source. Where this document says "the backend may trust X", that is an
open question, not a verified claim.

The second most important fact: **enrollment stores a single frontal embedding**, despite a four-pose
UI that tells the employee a "3D Profile" was created. The multi-angle capture is computed and then
discarded.

---

## 1. Current architecture

### 1.1 Runtime topology

```
┌──────────────────────────── Android app (single process) ────────────────────────────┐
│                                                                                      │
│  WebView (Angular 19 / Ionic 8)                                                      │
│  ┌──────────────────────────────────────────────────────────────────────────────┐    │
│  │ FacePunchComponent                                                            │    │
│  │   ├── FaceDetectionService ──► MediaPipe FaceLandmarker (WASM, WebGL/CPU)     │    │
│  │   │        • face detection + 468 landmarks                                   │    │
│  │   │        • centering / yaw / blink gating                                   │    │
│  │   │        • depth-curvature "anti-spoof"                                     │    │
│  │   │        • models downloaded from Google + jsDelivr at runtime              │    │
│  │   ├── MobileFaceRecognitionService ──► Capacitor bridge                       │    │
│  │   └── DataService ──► HTTP (cleartext) ──► ASP.NET Core API (external)        │    │
│  └──────────────────────────────────────────────────────────────────────────────┘    │
│                                        │                                             │
│  Native (Java)                         ▼                                             │
│  ┌──────────────────────────────────────────────────────────────────────────────┐    │
│  │ MobileFaceRecognitionPlugin                                                   │    │
│  │   • TFLite Interpreter, model from assets/mobilefacenet.tflite                │    │
│  │   • base64 JPEG → BMP crop (10% pad) → 112×112 CHW float → embedding[128]      │    │
│  └──────────────────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────────────────┘
                                        │
                                        ▼
                    ASP.NET Core Web API (source not auditable here)
                                        │
                                        ▼
                              Existing attendance database
```

**iOS has none of the native half.** `ios/App/App/` contains only the stock `AppDelegate.swift`, and
`ios/App/Podfile` lists no face plugin. Face attendance cannot work on iOS today.

### 1.2 Responsibility mapping — and why the separation matters

| Stage | Implementation | Runs where | Evidence |
|---|---|---|---|
| Camera capture | `navigator.mediaDevices.getUserMedia` in the WebView, front camera, 640×480 ideal | WebView | `face-detection.service.ts:132-139` |
| Face **detection** | MediaPipe `FaceLandmarker`, `numFaces: 2` | WebView | `face-detection.service.ts:95-107` |
| Face **quality gating** | Custom rules on landmark geometry (size, centering, yaw) | WebView | `face-detection.service.ts:323-377` |
| Face **liveness / PAD** | EAR blink window + landmark-Z depth check. **No PAD model.** | WebView | `face-detection.service.ts:308-321`, `527-557` |
| Face **recognition** | MobileFaceNet TFLite → 128-D embedding → cosine | Native + WebView | `MobileFaceRecognitionPlugin.java`, `face-punch.component.ts:353-397` |
| Identity **decision** | `similarity >= 0.75` | WebView | `face-punch.component.ts:369` |
| Attendance **submission** | `POST Hr_AttendanceSheet/InsertHr_AttendanceSheet` | WebView → API | `face-punch.component.ts:504-545` |
| Attendance **authorisation** | Not visible in this repo; assumed to be backend | — | unknown |

The three concerns are *implemented* separately, which is good, but they are *combined into one
decision* in the component with no way to distinguish failure causes. The app cannot currently tell
the difference between "not live", "wrong person", "bad lighting", and "model error" at the API
boundary — it collapses all of them into either a mismatch dialog or a punch.

---

## 2. Existing implementation details

### 2.1 Camera

- Front camera via `getUserMedia`, `facingMode: 'user'`, ideal 640×480, audio off
  (`face-detection.service.ts:132-139`).
- The `<video>` element is CSS-mirrored (`transform: scaleX(-1)`) for user comfort.
- `captureSnapshot()` draws the video onto a canvas **with a horizontal flip applied**
  (`ctx.translate(width,0); ctx.scale(-1,1)`) and returns JPEG at quality **0.88**
  (`face-detection.service.ts:744-748`).
- No CameraX, no `camera2`, no `PreviewView`, no permission API on the plugin, no lifecycle hooks for
  interruption/backgrounding.

### 2.2 Detection and gating rules

From `face-detection.service.ts`:

| Rule | Value | Line |
|---|---|---|
| MediaPipe detection/presence/tracking confidence | 0.5 / 0.5 / 0.5 | 103-105 |
| Max faces tracked | 2 | 102 |
| Face lost → state reset | after >20 consecutive lost frames | 261-279 |
| Multiple faces | rejected, "Only 1 Face Allowed" | 283-289 |
| "Depth" anti-spoof | `abs(mean(cheekZ) - noseZ) < 0.010` → reject | 312-321 |
| Face height (session start / once centred) | 0.27–0.80 / 0.22–0.86 | 324-325 |
| Centre X (start / centred) | 0.30–0.70 / 0.22–0.78 | 326-327 |
| Centre Y (start / centred) | 0.27–0.73 / 0.20–0.80 | 328-329 |
| Head yaw proxy | `(noseX − leftX) / (rightX − leftX)`, landmarks 1/234/454 | 373-377 |
| Message debounce | 650 ms | 81 |

### 2.3 Enrollment (as implemented)

Declared flow (`face-detection.service.ts:382-510`):

1. **Frontal** — requires steady ≥380 ms **and** ≥8 consecutive centred frames → `extractBiometricProfile()`.
2. **Left** — captures when `noseRatio < 0.38`.
3. **Right** — captures when `noseRatio > 0.62`.
4. **Straight + blink** — `noseRatio` 0.40–0.60, then EAR blink closed `<0.18`, reopened `>0.25`,
   duration 80–600 ms. Emits `status: 'verified'` with a `MultiAngleProfile`.

Then, in the component (`face-punch.component.ts:287-351`):

5. `captureSnapshot()` → JPEG data URL.
6. `MobileFaceRecognition.generateEmbedding(snapshot, profile.box)` → 128 floats.
7. **The `MultiAngleProfile` is overwritten** by a single-embedding object
   (`face-punch.component.ts:306-311`):

```ts
profile = {
  model: 'mobilefacenet',
  modelVersion: 'qualcomm-v0.65.0',
  embeddingVersion: '128d-v1',
  embedding
};
```

8. Persisted to three places:
   - `localStorage['enrolled_face_<userId>']` (embedding JSON)
   - `localStorage['enrolled_photo_<userId>']` (full face JPEG)
   - `userDetails.faceImage` **and** `userDetails.userImageBase64` (the embedding JSON), then
     `localStorage['userDetails']`
9. Sent to the API: `UpdateUserFull` (`userImageBase64 = <embedding JSON>`) and
   `HrStaffMaster/UpdateStaffPhoto` (`staffPhoto = <JPEG>`).

**Net result: one frontal sample per employee. There is no multi-sample template, no per-sample
quality rejection, no aggregation, and no model-version integrity beyond a hardcoded string.**

### 2.4 Recognition (as implemented)

`face-punch.component.ts:353-397`:

1. `captureSnapshot()`.
2. Read `enrolledVector.embedding`, require length exactly 128.
3. `generateEmbedding(snapshot, feedback.box)`.
4. `cosineSimilarity(live, enrolled)`.
5. `const threshold = 0.75;` — accept if `>= 0.75`, else `isMismatch = true`.
6. On accept → `handlePunchVerified()` → `captureSnapshot()` again → `submitPunch()`.

### 2.5 Native preprocessing contract

`MobileFaceRecognitionPlugin.java`:

| Aspect | Implementation |
|---|---|
| Model asset | `mobilefacenet.tflite` (3,988,392 bytes) |
| Runtime | `org.tensorflow:tensorflow-lite:2.17.0`, CPU, `setNumThreads(2)` |
| Inputs | 2 tensors, each `1×3×112×112` float32, range 0–1 |
| Output | `[2,128]` float32; only `output[0]` used |
| Invocation | `runForMultipleInputsOutputs([input, input.duplicate()], {0: out})` |
| Crop | normalised bbox expanded 10% per side, clamped to image |
| Resize | `Bitmap.createScaledBitmap(..., 112, 112, true)` |
| Layout | CHW, `value = channel / 255.0f` |
| Normalisation | L2 on the 128-D output in Java, then again implicitly via cosine in TS |
| Threading | synchronous on the Capacitor bridge thread; no executor; `Interpreter` not guarded |
| Image decode | base64 (data-URL prefix stripped) → `BitmapFactory.decodeByteArray` |

There is **no 5-point alignment**. The model receives an axis-aligned padded crop.

### 2.6 Threshold inventory — every magic number in the biometric path

| Constant | Value | Location | Live? |
|---|---|---|---|
| Identity cosine threshold | **0.75** | `face-punch.component.ts:369` | **yes** |
| Anthropometric "match" similarity | 0.75 | `face-detection.service.ts:719` | no (dead) |
| Anthropometric similarity curve divisor | 0.20 | `face-detection.service.ts:714` | no (dead) |
| Anthropometric ratio/shape weights | 0.45 / 0.55 | `face-detection.service.ts:708` | no (dead) |
| Depth-curvature rejection | 0.010 | `face-detection.service.ts:314` | yes |
| EAR eye-closed | 0.18 | `:533`, `:466` | yes |
| EAR eye-open | 0.25 | `:538`, `:471` | yes |
| Blink duration (punch) | 80–550 ms | `:541` | yes |
| Blink duration (enrollment) | 80–600 ms | `:473` | yes |
| Hold-steady (enrollment) | ≥380 ms, ≥8 frames | `:385` | yes |
| Yaw gates | 0.38 / 0.62 / 0.40–0.60 | `:407`, `:429`, `:451` | yes |
| MediaPipe confidences | 0.5 | `:103-105` | yes |
| JPEG quality | 0.88 | `:748` | yes |

None of these values is derived from a measurement in this repository. There is no evaluation
dataset, no ROC, no FAR/FRR table, and no record of the conditions under which 0.75 was chosen.

---

## 3. Problems identified

Ordered by likely impact on the stated goal ("genuine employees rejected, other people/photos
accepted").

### 3.1 Accuracy / functional

1. **Enrollment is single-sample, contradicting the UI.** `face-punch.component.ts:306-311` discards
   the multi-angle profiles; only one frontal embedding is stored. There is no template aggregation
   and no per-sample quality rejection beyond the pose gates. This is the primary reason the promise
   of a "3D biometric profile" is not delivered.
2. **No face alignment.** `cropFace()` applies a fixed 10% bbox padding. MobileFaceNet is trained on
   5-point similarity-aligned crops; feeding an unaligned bbox degrades embeddings and inflates
   both false accepts and false rejects. `tools/mobilefacenet/source/align_faces.py` already contains
   an alignment implementation that is **not** used by the app.
3. **Coordinate-space mismatch between landmarks and the snapshot (suspected defect).** MediaPipe
   landmarks are computed on the *unmirrored* video frame, but `captureSnapshot()` writes a
   *horizontally mirrored* canvas (`face-detection.service.ts:744-746`). The normalised `box` is then
   passed to `cropFace()` and applied to the mirrored image, so the crop is horizontally offset by
   `2 × (0.5 − centerX)` of the frame width. Combined with only 10% padding this can crop off part of
   the face or include background. **Must be reproduced on-device before being treated as
   confirmed**, but it is consistent with the reported "sometimes rejects genuine employees".
4. **Mirrored input to an unmirrored-trained model.** Even if the crop were correct, the snapshot is
   flipped relative to training distribution. Enrollment and verification are consistently flipped,
   so 1:1 comparison survives, but embedding quality does not.
5. **Uncalibrated fixed threshold.** `0.75` cosine is applied to every employee on every device with
   no FAR/FRR basis. Some employees will fail systematically, others will pass too easily.
6. **Preprocessing deviation.** `px/255` with no mean/std normalisation; standard MobileFaceNet
   preprocessing is `(px − 127.5) / 128`. Combined with (2) and (4), the shipped embeddings are
   significantly out of the model's expected distribution.
7. **Blink detection is a timing heuristic dependent on frame rate.** EAR thresholds and the 80–550 ms
   window assume a stable frame rate; on a thermally throttled or slow device the window can be
   missed even for a genuine blink. There is no compensation and no retry budget.
8. **Fail-open UI on model load failure.** `face-punch.component.ts:209-222` sets `cameraReady = true`
   and shows a normal alignment prompt when `initialize()` throws, so the user sees a camera that will
   never verify and gets no diagnostic.
9. **Runtime model download.** WASM from `cdn.jsdelivr.net` **with an unpinned `@latest` tag**, and the
   landmark model from `storage.googleapis.com` (`:92`, `:98`, `:111`, `:116`). No local fallback.
   Offline first run, blocked CDN, or a hostile network all break the feature. `@latest` also means
   the deployed runtime version can drift without a code change.
10. **iOS is entirely absent.** No Swift plugin, no Podfile entry, no model asset, and
    `Info.plist` has **no `NSCameraUsageDescription`** (verified — only location strings). Camera
    capture will fail or be denied on iOS.
11. **Dead anthropometric engine.** `extractBiometricProfile()`, `compareBiometricProfiles()`, and the
    `identity_mismatch` status are unreachable from the punch path. This is confusing for
    maintenance and creates a second, contradictory notion of "match" at 0.75.
12. **Pointless guard.** `face-punch.component.ts:257` tests `this.enrolledVector.length === 0` on an
    object, not an array — always false. Harmless, but shows the guard was never exercised.
13. **Double inference cost.** The Siamese 2-input export is fed the same buffer twice; `output[1]` is
    discarded. Roughly 2× the inference work for the same result.
14. **Main-thread inference.** Base64 decode + JPEG decode + crop + 37,632 `getPixel` calls + TFLite
    run all happen synchronously on the Capacitor bridge thread. Expect visible jank and possible ANRs
    on low-end devices.
15. **Model metadata inconsistency.** `mobilefacenet-metadata.json` names `mobile_facenet.tflite` and
    labels `use_case: "Object Detection"`; the packaged file is `mobilefacenet.tflite`. Cosmetic today,
    a trap for future automation.
16. **No re-enrollment versioning.** `modelVersion: 'qualcomm-v0.65.0'` is a hardcoded string, not a
    real version. If the model changes, existing templates cannot be identified and invalidated.
17. **No camera interruption handling.** No listeners for app background/foreground, no recovery path
    for camera revocation mid-flow.

### 3.2 Diagnosis of the two reported symptoms

**"Genuine employees are sometimes rejected"** — consistent with: unaligned crops (2), the mirrored
snapshot/box mismatch (3), out-of-distribution preprocessing (6), a fixed uncalibrated threshold (5),
and blink timing on slow devices (7).

**"Different people or photographs sometimes pass"** — consistent with: a 0.75 cosine threshold
without FAR data (5); no PAD model, only a blink that a replayed video satisfies and a
landmark-Z heuristic that a flat photo of a face at an angle can satisfy (2.6); and the fact that the
entire decision is made client-side.

---

## 4. Security weaknesses

Severity reflects exploitability to falsify attendance, not code quality.

| # | Weakness | Severity | Evidence |
|---|---|---|---|
| S1 | **Liveness and identity are decided entirely on the client.** A modified client can skip both and post attendance directly. | Critical | `face-punch.component.ts:353-397` |
| S2 | **Attendance is submitted with a self-asserted verdict.** `Remarks: '...Liveness & 1:1 Identity Verified'`, `PunchMode: true`, plus a base64 face image — with no signature, no device attestation, no server-side re-check visible in this repo. If the backend trusts these fields, the biometric check is decorative. | Critical | `face-punch.component.ts:504-518` |
| S3 | **Cleartext transport for biometric data.** `androidScheme: 'http'`, `cleartext: true`; production API is `http://…:8032`; iOS sets `NSAllowsArbitraryLoads = true`. Face images and embedding JSON travel unencrypted. | Critical | `capacitor.config.ts`, `environment.prod.ts:4`, `ios/App/App/Info.plist:81-85` |
| S4 | **Enrollment is not bound to an authenticated employee identity.** `userId` comes from `localStorage.userDetails` (client-controlled) and is used for both the storage key and the `UpdateUserFull` payload. One employee can enroll a face against another employee's record. | Critical | `face-punch.component.ts:125`, `293`, `322` |
| S5 | **Biometric templates stored in plaintext on device and server.** Embedding JSON and the full face JPEG in `localStorage`; embedding JSON written into the `UpdateUserFull.userImageBase64` column (an *image* field); JPEG in `HrStaffMaster.UpdateStaffPhoto`. No Keystore/Keychain, no encryption at rest. | High | `face-punch.component.ts:315-330`; `data.service.ts:53-69` |
| S6 | **Debug back doors in production builds.** `?test_mismatch`, `?test_enroll_success`, `?test_punch_success` drive UI state from a URL. They do not currently POST attendance, but they let anyone fake the success/enrollment screens and are trivially discoverable. | High | `face-punch.component.ts:92-105` |
| S7 | **No idempotency.** No client event ID, no dedupe key. Double taps, retries, and re-entry can create duplicate records; `switchPunchTypeAndResubmit()` allows flipping CheckIn→CheckOut after verification without re-verifying. | High | `face-punch.component.ts:494-546`, `559+` |
| S8 | **Silent GPS fallback to a hardcoded office point** (`31.4933, 74.3080` / `31.4933, 74.3080`) when geolocation fails, submitted as if it were a real fix. | High | `face-punch.component.ts:478-492`, `511-513` |
| S9 | **No device registration or binding.** No device ID in the payload, no attestation, no per-device authorisation. Any device with the app and a template can punch. | High | `face-punch.component.ts:504-518` |
| S10 | **iOS camera permission string missing** while `NSAllowsArbitraryLoads` is enabled. Either the feature fails at runtime or the app is rejected; the ATS exception also weakens every other request. | High | `ios/App/App/Info.plist` |
| S11 | **No enrollment audit trail.** Body/actor of an enrollment or re-enrollment is not recorded anywhere in this repo; `unregister` is a local wipe plus two API calls with no actor. | High | `face-punch.component.ts:409-464` |
| S12 | **Unregister is incomplete on failure.** Local keys are removed first; if the API calls fail the server copy survives and `syncUserProfileFromBackend()` will restore it on next visit. | Medium | `face-punch.component.ts:124-142`, `409-464` |
| S13 | `android:allowBackup="true"` lets the OS back up the app data directory, which includes the WebView `localStorage` holding templates. | Medium | `AndroidManifest.xml` |
| S14 | `READ/WRITE_EXTERNAL_STORAGE` requested with no `maxSdkVersion` and no visible use. | Medium | `AndroidManifest.xml` |
| S15 | No retention or deletion policy; no consent record; no access restriction on the two biometric endpoints beyond whatever the backend enforces (unknown). | Medium | `data.service.ts:53-69` |
| S16 | Biometric material is logged. `console.log('MobileFaceNet verification:', { similarity, threshold, ... })` and enrollment/photo-save logging. Not template material, but identity-linked scores. | Low | `face-punch.component.ts:323`, `370-374` |

---

## 5. Relevant files and classes

### 5.1 Web / Angular

| Path | Role | Notes |
|---|---|---|
| `src/app/services/face-detection.service.ts` (750 lines) | Detection, landmarks, gating, blink, "depth" anti-spoof, enrollment state machine, dead anthropometric matcher, snapshot capture | The whole WebView biometric engine |
| `src/app/services/mobile-face-recognition.service.ts` (52 lines) | Bridge to the native plugin + cosine similarity | `generateEmbedding`, `cosineSimilarity` |
| `src/app/pages/face-punch/face-punch.component.ts` (~620 lines) | Orchestrator: enrollment, verification decision, punch submission, unregister, debug params | Owns threshold 0.75 and the API payload |
| `src/app/pages/face-punch/face-punch.component.html` | Camera UI, 4-step stepper, overlays | Promises "3D profile" |
| `src/app/pages/face-punch/face-punch.component.scss` | Oval guide, scanner beam, state tints | |
| `src/app/services/data.service.ts` (80 lines) | All API calls | 12 methods, 11 distinct routes |
| `src/app/home/home.page.ts` | Entry points `onFaceAttendance()` / `onRegisterFace()` | Navigation only |
| `src/app/pages/page-routing.module.ts:37-40` | `/page/face-punch` route | |
| `src/app/app-routing.module.ts` | `/face-punch` alias redirect | |
| `src/environments/environment.ts` / `.prod.ts` | API base URL | `http://`, no keys present |
| `capacitor.config.ts` | `androidScheme:'http'`, `cleartext:true` | |
| `package.json:39` | `@mediapipe/tasks-vision ^1.2.0` | Only web ML dependency |

### 5.2 Android native

| Path | Role |
|---|---|
| `android/app/src/main/java/com/attendance/app/MobileFaceRecognitionPlugin.java` | Sole plugin method `generateEmbedding`; TFLite load, crop, preprocessing, L2 normalise |
| `android/app/src/main/java/com/attendance/app/MainActivity.java` | `registerPlugin(MobileFaceRecognitionPlugin.class)` before `super.onCreate` |
| `android/app/build.gradle` | `org.tensorflow:tensorflow-lite:2.17.0`; no camera/OpenCV/ONNX deps |
| `android/variables.gradle` | minSdk 23 / targetSdk 35 / compileSdk 35 |
| `android/app/src/main/AndroidManifest.xml` | CAMERA, location, storage, INTERNET; `allowBackup=true` |
| `android/app/src/main/assets/mobilefacenet.tflite` | **The shipped model** — 3,988,392 bytes |
| `android/app/src/main/assets/mobilefacenet-metadata.json` | Declares the tensor contract |
| `android/app/src/main/assets/mobilefacenet-LICENSE.txt` | Apache-2.0 text (11,357 bytes) |

### 5.3 iOS

| Path | Role |
|---|---|
| `ios/App/App/AppDelegate.swift` | Stock Capacitor template |
| `ios/App/App/Info.plist` | Location strings, ATS exception; **no camera string** |
| `ios/App/Podfile` | 6 Capacitor plugins, none biometric |

### 5.4 Research / tooling (untracked)

| Path | Role |
|---|---|
| `tools/mobilefacenet/` | Full training/export tree: PyTorch source, YOLOv5-face + RetinaFace detectors, fine-tuning scripts (`custom_*`), ONNX + TFLite exports |
| `tools/mobilefacenet/source/custom_config.py` | Fine-tuning config: **21 classes / 1119 samples** |
| `tools/mobilefacenet/source/weights/convert2onnx.py` | Torch → ONNX, opset 18 |
| `tools/mobilefacenet/tflite-export/mobile_facenet-tflite-float/` | The TFLite export that was copied into assets |

---

## 6. Existing API and database dependencies

Base URL: `environment.apiRootURL` — dev `http://localhost:53447/api/`, prod
`http://194.233.95.37:8032/api/`.

| Method | Endpoint | Biometric-bearing | Notes |
|---|---|---|---|
| GET | `Hr_AttendanceSheet/GetAllHr_AttendanceSheet` | no | Attendance list |
| POST | `Hr_AttendanceSheet/InsertHr_AttendanceSheet` | **yes** — `ImageFile` (base64 JPEG), `Remarks` | The punch write path |
| POST | `Hr_AttendanceSheet/Report_AttendanceSheet` | no | Reports |
| GET | `LeaveData/GetAlLeaveRequest` | no | Leave |
| POST | `LeaveData/InsertLeaveRequest` | no | Leave |
| GET | `HrLeaveType/GetAllHrLeaveType` | no | Leave types |
| POST | `LeaveData/DeleteLeaveDataReqById/{id}` | no | Leave |
| GET | `GetUserById/{userId}` | **yes** — returns `userImageBase64` / `faceImage` | Template pull; **server copy overwrites local** |
| POST | `HrStaffMaster/RemoveStaffPhoto?staffId=` | **yes** | Unregister |
| POST | `UpdateUserFull` | **yes** — `userImageBase64` = embedding JSON (or `'UNREGISTERED'`) | Template write |
| POST | `HrStaffMaster/UpdateStaffPhoto` | **yes** — `staffPhoto` = base64 JPEG | Raw face image write |

### Database observations

- The template is stored in a field named `userImageBase64` on the user record — an image column
  repurposed to hold embedding JSON. Storage type, length limits, and indexing are unknown.
- The raw face JPEG is stored twice (user record, staff master) in addition to `localStorage`.
- **The schema is not in this repository.** Column types, constraints, whether templates are ever
  read by the server for verification, and whether duplicate-attendance rules exist server-side are
  all **unverified**.
- There is no visible device-registration table or endpoint.

### Authentication

No auth headers, interceptors, tokens, or API keys are added anywhere in `DataService` or
`HttpClientModule` usage. If the API requires authentication it is not implemented on the client
side in this repo — this needs confirmation, because it would change the threat model substantially.

---

## 7. Recommended integration plan

The target design in the engineering guide is treated as **approved direction, not current state**.
Nothing is implemented until each phase is individually approved.

| Phase | Target outcome | Repo starting point | Work required |
|---|---|---|---|
| 1 | Audit | **this document** | done |
| 2 | Model verification | MobileFaceNet TFLite in assets; no YuNet, no MiniFASNet; `tools/` has the export pipeline | Verify licence/hash/preprocessing of the shipped model; source and verify YuNet + MiniFASNet artifacts; pin all runtime versions |
| 3 | Native camera + detection | WebView `getUserMedia` + MediaPipe from CDN | New Kotlin/CameraX + Swift/AVFoundation plugin; bundle models locally; quality gating on native frames |
| 4 | Multi-sample enrollment | Single frontal embedding, multi-angle capture discarded | Capture N aligned samples, reject poor ones, build a versioned template, bind to authenticated employee, audit the enrollment |
| 5 | Recognition | Cosine @ 0.75, unaligned crop | 5-point alignment, verified preprocessing, calibrated threshold, explicit outcome codes |
| 6 | PAD | No PAD model; blink + depth heuristic only | Integrate MiniFASNetV2, aggregate over frames, calibrate, document limitations |
| 7 | Online attendance | Client POSTs a self-asserted verdict | Idempotent event ID, device ID, server-side validation, DTOs, clear error codes |
| 8 | Offline attendance | None | Encrypted SQLite queue, signed offline authorisation, reconciliation |
| 9 | Security hardening | Cleartext, plaintext templates, debug params, no device binding | HTTPS only, Keystore/Keychain, remove back doors, attestation, audit trail |
| 10 | Testing | No evaluation dataset, no tests for biometric paths | Device matrix, FAR/FRR/PAD evaluation, backend negative tests |
| 11 | Production readiness | — | Licence review, privacy review, pilot, rollback path |

### Sequencing constraints discovered

- **Phase 3 must precede 4–6**, because alignment and PAD need native frame access; doing them in the
  WebView keeps the current accuracy ceiling.
- **Phase 2 must precede 3**, because bundling a model means committing to a licence.
- **Phase 9's cleartext fix is cheap and independent** and should not wait for the model work — but it
  is out of scope for a Phase 1 audit and is listed here only as a dependency note.
- The existing anthropometric code should be **deleted, not migrated**, once the embedding path is
  formalised. It is unreachable and creates a second "match" definition.

### What should not change

- The Ionic/Angular UI shell, routing, and the existing attendance list/leave screens.
- The existing non-face GPS check-in/out flow in `home.page.ts`.
- The `InsertHr_AttendanceSheet` contract, until a structured endpoint is approved.

---

## 8. Model compatibility and licensing concerns

### 8.1 Artifacts present in the repository

Measured on the audit machine:

| Artifact | Size | SHA-256 |
|---|---|---|
| `android/app/src/main/assets/mobilefacenet.tflite` | 3,988,392 | `2046ab776fba2ec7e420767ffe7eb74a7402a8412d3d7ea8b9f4ca8420e5f3d7` |
| `android/app/src/main/assets/mobilefacenet-metadata.json` | 1,471 | `6a06c4079a060096ee20cd8c50a4490c3c799f8efd48add77d3c20c6e93825e4` |
| `tools/mobilefacenet/tflite-export/mobile_facenet-tflite-float/mobile_facenet.tflite` | 3,988,392 | `2046ab776fba2ec7e420767ffe7eb74a7402a8412d3d7ea8b9f4ca8420e5f3d7` (identical) |
| `tools/mobilefacenet/source/weights/MobileFaceNet.onnx` | 3,998,070 | `b7120c095d60094f28a4a54ba6a8bf51b297a6273fb40ef6350dfec1f63d9507` |
| `tools/mobilefacenet/mobilefacenet.pt` | 4,135,271 | `90a00ba1d8b0b688af3deb731ed53dca582e6106805d1bc3cfdef55f570493f4` |

The asset and the `tools/` TFLite export are **byte-identical**, which establishes that the shipped
model is the fine-tuned export and not a freshly downloaded upstream model.

The 3.99 MB size is roughly **2×** a typical single-branch MobileFaceNet float export, consistent
with the Siamese 2-input graph (`img1`/`img2` → `[2,128]`) duplicating the backbone. This is a
plausible performance and APK-size win but must not be changed without re-verifying embeddings.

### 8.2 Contract

| Property | Declared value |
|---|---|
| Inputs | `img1`, `img2` — `[1,3,112,112]`, float32, 0–1 |
| Output | `embeddings` — `[2,128]`, float32 |
| Converter | Qualcomm QAIRT `2.50.0.260828221209` |
| Runtime | TensorFlow Lite 2.17.0 (CPU) |

**Unverified:** whether the declared metadata matches the actual GraphDef; whether the channel order is
RGB (the plugin writes R, G, B — assumed); whether the fine-tuned model's normalisation expectation
matches `px/255`.

### 8.3 Licensing status

| Component | Current status | Action required |
|---|---|---|
| MobileFaceNet **source code** | Apache-2.0 — `tools/mobilefacenet/LICENSE`, and `mobilefacenet-LICENSE.txt` ships in the APK | confirm notice retention in the distributed app |
| MobileFaceNet **weights (shipped TFLite)** | **UNVERIFIED.** Fine-tuned on 21 identities / 1119 samples (`custom_config.py`); upstream provenance for the base weights is a download link in `tools/mobilefacenet/source/README.md`, not a licence grant | obtain an explicit commercial-use statement for the exact weights; record source URL + hash |
| **Training-data provenance** | **UNVERIFIED.** The fine-tuning dataset is not in the repo; the class count suggests employee photographs | privacy review: consent, retention, deletion, whether employee biometric data was used to train a redistributed model |
| **Qualcomm QAIRT conversion toolchain** | **UNVERIFIED** | confirm whether the toolchain licence imposes redistribution obligations on converted models |
| **MediaPipe `face_landmarker.task`** | **UNVERIFIED** (model card not in repo) | record model URL, version, licence, hash; currently fetched from an unpinned URL with no local copy |
| **YuNet (OpenCV Zoo)** | **UNVERIFIED** — OpenCV Zoo licence varies per model | verify the specific artifact, not the repository |
| **MiniFASNetV2** | **UNVERIFIED** — architecture is public, but weights terms are separate | verify the exact ONNX/TFLite artifact before any integration |
| **ONNX Runtime Mobile** | believed MIT/Apache-style; **verify** bundled NOTICE files | confirm before shipping |
| **TensorFlow Lite 2.17.0** | Apache-2.0 | retain notices |

**No model in this project should be treated as commercially cleared until the above is documented
with source URL, licence, version, and SHA-256.** The presence of an Apache-2.0 `LICENSE` file for the
source code is not evidence about the weights.

### 8.4 Runtime / compatibility risks

- The TFLite model uses a 2-input graph produced by a vendor toolchain; **it is not portable to
  ONNX Runtime** without re-export, and a re-exported model will produce *different embeddings*. Any
  runtime change invalidates every stored template.
- `@mediapipe/tasks-vision@latest` in the CDN URL can resolve to a version that differs from the
  installed `^1.2.0`, producing a WASM/runtime mismatch that is invisible in testing.
- Android minSdk 23 is below what most current ML runtimes target comfortably; verify any new native
  dependency against 23, or raise the floor deliberately.

---

## 9. Handoff

### 9.1 Summary of existing architecture

An Ionic 8 / Angular 19 / Capacitor 7 app (`Mercury-Att`) performs face attendance by combining
MediaPipe FaceLandmarker (WebView, remote models) for detection/liveness with a custom
Android-only Capacitor plugin running MobileFaceNet TFLite for a 128-D identity embedding. The
Angular component compares the live embedding to a single stored embedding by cosine similarity with a
fixed 0.75 threshold, then POSTs attendance with a base64 face image and a self-declared "verified"
remark. The ASP.NET Core backend and database are external to this repository.

### 9.2 Current biometric problems

Single-sample enrollment; no alignment; suspected mirrored-crop coordinate bug; out-of-distribution
preprocessing; uncalibrated threshold; runtime CDN dependency; fail-open initialisation; no PAD model;
main-thread native inference; dead anthropometric code path; no iOS implementation.

### 9.3 Relevant file paths

- `src/app/services/face-detection.service.ts`
- `src/app/services/mobile-face-recognition.service.ts`
- `src/app/pages/face-punch/face-punch.component.ts` (+ `.html`, `.scss`)
- `src/app/services/data.service.ts`
- `android/app/src/main/java/com/attendance/app/MobileFaceRecognitionPlugin.java`
- `android/app/src/main/java/com/attendance/app/MainActivity.java`
- `android/app/src/main/assets/mobilefacenet.tflite` (+ metadata, licence)
- `capacitor.config.ts`, `src/environments/environment*.ts`
- `ios/App/App/Info.plist`, `ios/App/Podfile`
- `tools/mobilefacenet/`

### 9.4 Recommended implementation sequence

Phase 2 (model/licence verification) → Phase 3 (native camera + detection) → Phase 4 (multi-sample
enrollment) → Phase 5 (recognition) → Phase 6 (PAD) → Phase 7 (online attendance) → Phase 8 (offline)
→ Phase 9 (hardening) → Phase 10 (evaluation) → Phase 11 (production readiness).

Do not start Phase 3 before Phase 2 clears the licence question; do not start Phase 4 before the
alignment decision in Phase 5 is settled, because templates are not portable across preprocessing
changes.

### 9.5 Technical risks

1. Changing the model, runtime, or preprocessing invalidates every enrolled template — a re-enrollment
   plan is mandatory before any swap.
2. The backend's actual validation is unknown; if it trusts `PunchMode`/`Remarks`, the client-side
   biometric work provides no security at all.
3. Native camera work (CameraX/AVFoundation) is a substantial new subsystem with no existing code to
   build on.
4. Android minSdk 23 constrains ML runtime choice.
5. iOS has no foundation here: plugin, permissions, and model delivery all need to be built.
6. The fine-tuned model was trained on ~21 identities; its generalisation to a real employee population
   is unmeasured and may be poor.

### 9.6 Licensing concerns

Weights provenance and commercial rights for the shipped MobileFaceNet TFLite, the training-data
provenance of the fine-tuning set, the Qualcomm converter's redistribution terms, and the licences of
the MediaPipe landmark model, YuNet, and MiniFASNetV2 are **all unverified**. Every one of these must
be documented with source URL, licence, version, and SHA-256 before production use.

### 9.7 Questions requiring developer approval

1. **Backend access.** Is the ASP.NET Core source available for audit, or must the API contract be
   treated as fixed and opaque? This determines whether server-side verification is possible.
2. **Does the backend currently validate anything** — employee status, duplicate attendance, device,
   or the `PunchMode`/`Remarks` fields — or does it accept the payload as-is?
3. **Is authentication implemented** anywhere outside this repo? `DataService` sends no tokens.
4. **Is iOS in scope** for face attendance, or is Android-only acceptable for this release?
5. **Who signs off** on model/runtime changes and on the biometric privacy policy?
6. **What is the required assurance level** — is a device-bound 1:1 check acceptable, or is a
   server-verifiable capture protocol required? This changes the architecture.
7. **Is the shipped TFLite the intended production model** (fine-tuned on 21 identities), or should it
   be replaced with a verified upstream artifact?
8. **May the dead anthropometric code be deleted**, and may the `tools/mobilefacenet` tree be
   committed, moved, or removed? It is currently untracked.
9. **What is the re-enrollment plan** if the model or preprocessing changes?

---

*End of audit. No application source code was modified.*
