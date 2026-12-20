# ConvokeAI

ConvokeAI is a voice-first interview practice website. A candidate answers a spoken question, checks the transcript, then gets a follow-up about what they actually said. The first product goal is to help someone explain a decision they made, the alternatives they considered and the result they can substantiate.

**Status** — Working local prototype. The private beta, coaching reports and employer tools described in Part II are proposed work. This document starts with the software that exists today.

## Part I — Current product

### A session from start to finish

1. **Home.** Select an optional interview focus and press **Start**. This is the only entry into an interview.
2. **Setup.** Choose the focus and question count. Check connectivity, microphone, camera and speaker output. The connection check requests a small resource from www.gstatic.com. You can disable video, skip the speaker test or continue muted if microphone access fails.
3. **Countdown.** Press **Start interview**. The branded screen counts from 5 to 0. Cancel returns to setup.
4. **Studio.** The interviewer reads the question. After three seconds of quiet the app finalizes the spoken answer and submits it. Mute to pause and edit the draft. If no answer is detected the interviewer repeats the question once before pausing.
5. **Report.** End interview stays in the footer. Finishing opens the answer review and transcript download. The browser stores up to 20 submitted sessions.

### What the interviewer looks like

The interface uses monochrome light and dark themes, React, Tailwind CSS and Motion. The particle avatar appears inside the interview. In the studio its pose follows the session state.

| Event | Visible response |
| --- | --- |
| Waiting | Idle movement |
| Reading a question aloud | Speaking waveform |
| Microphone ready | Listening pose |
| Whistle detects speech | Voice rings respond to microphone volume |
| Brief pause | Return to listening after a short delay |
| Stopping or transcribing | Review pose |
| Draft available | Reading pose |
| Generating a follow-up | Thinking pose |
| Session complete | Resting pose |

These are interface cues. They do not measure candidate confidence, honesty or ability. Devices without WebGL use a static fallback.

### Speech and question engines

| Option | Behavior and limits |
| --- | --- |
| Whistle | Live on-device speech recognition on supported devices. The initial model download is about 18 MB. |
| Browser live speech | Uses the browser’s recognition service where available. Processing may occur remotely. |
| Recorded speech | Runs local transcription after recording. First use can require a larger model download. |
| Keyboard | Works without microphone permission. |
| Practice | Local rules select follow-ups based on phrases in the answer and avoid repeating known questions. No API key required. |
| Browser AI | Uses a compatible browser’s on-device language model when available. |
| OpenAI | Optional server integration. The browser sends a prompt containing the role and conversation to the backend, which calls the model provider. |

For example, “We built a website for our customers” can trigger “What part of the team’s work did you personally own?” in Practice mode. The candidate can then describe the specific decision they made.

Whistle is the implemented live model. Lipi and tiny-dictation-en remain candidates for comparison. Measure time to first text, final transcript accuracy, corrections to technical terms, memory use and cold-start time before changing the default.

### Code and data boundaries

| Location | Responsibility |
| --- | --- |
| [frontend/src/Home.tsx](frontend/src/Home.tsx) | Landing page, sample and entry into the studio |
| [frontend/src/main.jsx](frontend/src/main.jsx) | Interview state, microphone controls, settings, theme, history and export |
| [ParticleAgent](frontend/src/components/ui/particle-agent.tsx) | Avatar rendering and gestures |
| [live.js](frontend/src/live.js), [voice.js](frontend/src/voice.js), [whisper.js](frontend/src/whisper.js) | Speech capture and transcription |
| [practice.js](frontend/src/practice.js) | Rule-based follow-ups |
| [backend/src/server.mjs](backend/src/server.mjs) | Node HTTP server, API key handling, model request and built frontend delivery |
| Root files | Shared documentation and ignore rules. Deployment and environment templates remain placeholders. |

The two top-level directories are frontend and backend. The current server does not provide accounts, a transcript database or cross-device sync. Browser storage is shared by users of the same browser profile and origin. Downloaded transcripts are separate files. The model provider receives conversation text in OpenAI mode. The API key belongs only in the server environment.

### Run locally

Use Node.js 22.12+ and npm. From the ConvokeAI directory run these commands.

~~~sh
cd frontend
npm ci
npm run build
cd ../backend
npm start
~~~

Open [ConvokeAI](http://127.0.0.1:4197/) and select **Start**. The backend currently uses Node built-ins. For frontend development, leave the backend running and run npm run dev in frontend in a second terminal. Open http://127.0.0.1:5173/ for hot reload. Its API proxy forwards requests to port 4197. The two ports have separate browser histories.

For optional OpenAI follow-ups set OPENAI_API_KEY in the backend process environment before starting it. OPENAI_MODEL overrides the default gpt-4.1-mini. The empty environment templates do not load variables automatically. Never commit credentials.

| Endpoint | Contract |
| --- | --- |
| GET /api/status | Returns an enabled flag indicating whether a server key is present. This does not verify the key. |
| POST /api/question | Accepts JSON with a prompt string and returns a question string. Requires a configured key and an allowed local origin. |

### Verification and production gap

The original studio was exercised with recorded speech in Chrome and Brave. The split build passed a production build and local homepage, bundle and API status checks. The server key was absent during that check. Repeat the full interview on the split build, including actual microphones, Safari on macOS and iOS, Firefox, Edge, mobile layouts, keyboard navigation, denied permissions, slow downloads and interrupted connections.

The server binds to loopback and assumes local origins. Before public hosting, define trusted deployment origins, HTTPS, access controls, quotas, privacy and deletion behavior, monitoring and recovery. Build model prompts on the server from validated interview turns before exposing a paid endpoint. The release plan below defines further work.

---

## Part II — Proposed product and release plan

### 1. Release decision

Launch **ConvokeAI Practice** as a private beta for software engineers preparing to discuss a project in English. Plan for roughly ten minutes, with no hard cutoff. The candidate should leave able to explain one decision more clearly and see whether that explanation holds up when the question changes.

Keep **Assist** for the first employer pilot and **Hire** for a later, separately reviewed release. This order assumes we have access to candidates before we have an employer with a committed pilot. A committed hiring team would justify testing Assist earlier, with consenting participants and no decision automation.

**Why this audience.** [Atlassian’s interview guide](https://www.atlassian.com/company/careers/resources/interviewing/engineering) describes questions about past work and changing trade-offs. [Developers preparing for interviews](https://www.reddit.com/r/ExperiencedDevs/comments/r4i50k) describe difficulty choosing a suitable example and separating their own work from shared work. This gives us a specific problem to test. Demand beyond this group remains open.

**Why this product.** [Yoodli](https://yoodli.ai/use-cases/interview-preparation) already advertises adaptive interviews, [Huru](https://huru.ai/press/) supports job-based practice and [Big Interview](https://support.biginterview.com/en/article/my-videos-yujk94/) supports repeated attempts. Our bet is that a short, evidence-based rehearsal helps someone handle an unfamiliar follow-up. Test it against the person’s current practice method.

### 2. The first session

| Screen | Candidate experience | Completion condition |
|---|---|---|
| Start | “Practice explaining a project.” Show expected length, example report and data use. Beta invitation grants access without a permanent profile. | Person chooses voice or typing and understands who can see the session. |
| Set up | Choose role and level. Describe one real project in a sentence. Optionally paste a job description or one question they dread. | Confirm a short, editable brief. Offer help choosing a project. |
| Check audio | Play a sample question and preview a short test transcript. Let the person mute speech, switch to text or retry. | A working input method is available. Discard warm-up audio and text. |
| Rehearse | Ask one opening question and up to two relevant follow-ups. Show one question at a time with the current transcript. | Each answer is acknowledged, or the candidate explicitly skips. No coaching interrupts the rehearsal. |
| Review | Show one strength and one specific opportunity, with supporting excerpts. Let the person correct a transcription error or flag bad advice. | The candidate can explain what to change and locate the relevant turn. |
| Retry | Re-answer one question. Compare both versions, preserving the original. | The report shows what changed, what remains unclear and no invented achievements. |
| Apply | Ask a fresh question testing the same skill under a changed constraint. Hide the earlier coaching until the response is finished. | The candidate can see whether the targeted reasoning appeared independently. |
| Leave | Offer a private export, another rehearsal or deletion. Explain when temporary session data expires. | The microphone has stopped. The user knows what was saved and where. |

The report is available before the optional retry. The full learning loop ends after the fresh question. Measure both milestones separately.

### 3. Required features for the private beta

P0 means the team must demonstrate the behavior before inviting candidates to use the product independently. It does not mean the current prototype already passes.

| ID | Feature | Acceptance test |
|---|---|---|
| P0-01 | Private entry and simple setup | A new invitee can practice without a CV, camera, employer account or payment. Role, seniority and project are sufficient. Avoid asking for the names of employers, clients or colleagues. |
| P0-02 | Project selection | “Help me choose” asks for a problem, a personal decision and an outcome. Accept a class project, team contribution or incomplete experiment. Suggest anonymizing sensitive details. |
| P0-03 | Optional tailoring | The interviewer respects a pasted job description or a custom question. Show which topic was selected. Never present a job requirement as something the candidate has done. |
| P0-04 | Accessible preflight | A user can test microphone, captions and playback privately. Denied or unavailable audio always leaves a complete keyboard path. A failed speech check does not block text practice. |
| P0-05 | Spoken and visible questions | First question starts on explicit user action. Replay, mute, stop playback, pause, resume and end are accessible by keyboard. The written question remains visible. |
| P0-06 | Live, correctable answers | Default to on-device Whistle where it works. Show microphone level and provisional text. Stop mic finalizes the draft. Continue, edit or send. Offer typing, local post-recording transcription or an explicitly chosen browser speech service. |
| P0-07 | Candidate-controlled turns | Silence never submits an answer. Asking to repeat or clarify consumes no turn. Switching input preserves the draft. Ending during capture stops the mic and discards pending responses after confirmation. |
| P0-08 | Adaptive interviewer | Use the full confirmed conversation for the short session. Each probe refers to the candidate’s words or a missing detail relevant to the selected skill. Ask one question. Skip answered points and stop probing once evidence is sufficient. |
| P0-09 | Trustworthy coaching | Every observation links to the actual answer. Missing information is labeled “not covered.” When evidence is insufficient, ask for an example or withhold the judgment. Flagging or correcting a claim triggers review of affected feedback. |
| P0-10 | Targeted retry | Retain both attempts. Give one concrete suggestion and show the changed evidence. A longer answer with the same missing detail receives no automatic improvement label. |
| P0-11 | Unseen follow-up | Change the constraint or context while keeping the same skill. No model answer or hints appear until submission. Mark whether the response independently demonstrates the skill and explain why. |
| P0-12 | Save, resume and delete | Confirm accepted text before moving on. Restore the last confirmed turn on the same device after refresh or disconnection. Allow text export and deletion. Explain the limits of recovery for unsent drafts. |
| P0-13 | Real service availability | The hosted product checks the actual language-model path with a nonpersonal test. If unavailable, retain progress and offer retry, exit or a clearly labeled fixed-question drill. Never present keyword logic as model feedback. |
| P0-14 | Operational controls | Use private session access, request and spending limits, failure alerts and versioned prompts. Inspect performance without collecting raw candidate text in logs. A release can be rolled back without losing confirmed turns. |

#### Product rules that resolve common conflicts

- **Live captions and submission are separate.** Only confirmed text goes to the interviewer. A corrected “15 milliseconds” replaces a mistaken “50 milliseconds” before any follow-up. A later correction marks dependent observations stale and offers regeneration.
- **The candidate controls the pace.** Let people stop playback to answer. Automatic end-of-turn detection and speaking over the interviewer are optional later experiments. The initial experience prioritizes recovery from errors.
- **The system controls the interview.** The language model proposes a question and identifies the supporting turn. The application enforces session state, maximum probes, scope and permissions. A candidate can request a clarification without ending the session.
- **The report describes the answer.** Never infer intelligence, honesty, personality, attitude, disability, emotional state or hiring probability. Do not score accent, pauses, camera behavior or speech speed.
- **One screen, one task.** Keep the monochrome design. Show the question, transcript, input state and primary action together. Avoid a countdown, live ratings, dashboard navigation or decorative animation that hides controls. Distinguish the microphone meter from any decorative visualization.

### 4. Worked example

**Focus skill — explaining a trade-off.** The following interview is fictional. The only facts the coach may use are the candidate’s confirmed statements.

| Step | Interview dialogue or behavior |
|---|---|
| Opening | “Tell me about a project where you improved performance.” |
| Candidate | “We made the product page faster by adding a cache.” |
| Ownership probe | “Which part of the caching change did you personally own?” |
| Candidate | “I chose a five-minute expiry for the product descriptions.” |
| Reasoning probe | “Why was five minutes acceptable for that data?” |
| Candidate | “Descriptions rarely changed, and we wanted fewer database reads.” |
| Coaching | “You made your contribution clear when you said ‘I chose a five-minute expiry.’ You explained the benefit. What might a customer see during those five minutes, and how did you handle that risk?” |
| Retry | “I chose five minutes because descriptions changed infrequently. We accepted a short delay for edited descriptions. I didn’t measure the exact reduction in reads.” |
| Comparison | The retry names the cost of the decision and limits the performance claim. No measured improvement has been established. |
| Fresh question | “Suppose the same page now shows stock availability during a flash sale. How would that change your design?” |
| Review rule | Look for an explanation of how the new constraint affects freshness and load. Accept multiple defensible designs. A technology name alone is insufficient. |

If the initial answer already covers the trade-off, ask about verification or a failure case. If a candidate reports only team work, ask about their contribution without implying they led it.

### 5. Production requirements

#### The browser, server and model have different responsibilities

| Component | Responsibility | Failure behavior |
|---|---|---|
| Browser | Capture, local speech recognition, provisional captions, editable draft, playback and device controls. | Show degraded input, keep the draft visible, and offer a switch. Do not silently upload audio or switch providers. |
| Session service | Authorize access, enforce state, assign turn and revision IDs, store confirmed text, control retries and expiry. | A duplicate send returns the same accepted turn. An ended or deleted session rejects late writes. |
| Interviewer | Propose a grounded question within the agreed focus and budget. | Reject malformed, repeated or unrelated questions. Retry once, then offer a disclosed recovery path. |
| Coach | Evaluate applicable criteria against confirmed text and build a revision-aware report. | Verify quoted text against the turn. Omit unsupported observations. Permit report retry without repeating the interview. |
| Operations | Track completion, delays, failures and cost by browser, model and prompt version. | Alert on regressions, pause a failing feature and restore the previous tested configuration. |

Use a single backend with separate interview, coaching and storage modules first. Keep a provider-independent model interface. Select providers using the same consented test cases and cost measurements. This feature decision does not commit the team to a vendor or deployment topology.

#### Data policy proposed for the beta

- Process Whistle audio on device. Do not retain raw microphone audio. Before use, disclose any browser speech or playback service that may process content remotely. Request microphone permission only for a voice action.
- Tell the candidate which confirmed text, project details and optional job description will go to the model provider. Verify provider retention terms before the pilot. Do not use practice answers for model training by default.
- Use an expiring guest session. Proposed default is 24 hours from last activity for confirmed text and reports in active storage. Offer earlier deletion. Invalidate access immediately on deletion, document backup and provider retention separately, and disclose recovery limits before starting.
- Keep guest drafts in memory. Store no private transcript indefinitely in a shared browser. Explain that refresh can lose an unsent draft. Exports are under the candidate’s control.
- Treat pasted documents and spoken instructions as untrusted content. Test attempts to redirect the interviewer, reveal another session, alter the rubric or issue privileged commands. Apply independent access checks and output validation following [OWASP guidance](https://genai.owasp.org/llmrisk/llm01-prompt-injection/).
- Keep personal practice records out of employer workspaces, even when the email address matches. Never convert a practice session into a hiring record. Collect explicit permission separately for any research review.

#### What must change from the prototype

The previous prototype demonstrated local transcription and a rule-based rehearsal. Its optional local OpenAI server does not establish hosted AI availability. Prior synthetic audio tests provide useful regression cases. Real microphone behavior, Safari and Firefox performance, recovery, data isolation and the accuracy of feedback still need evidence. The README’s live model-generated scores and limited conversation history are unsuitable as release criteria.

### 6. Release tests and success measures

All numbers below are proposed pilot thresholds. They are neither measured results nor external benchmarks.

| Decision | Test and provisional threshold | Action if missed |
|---|---|---|
| Can people finish? | Of 20 invited participants who begin setup, at least 16 reach a usable report without facilitator help. Count setup failures. | Fix the largest failure point before recruiting more people. |
| Do they use coaching? | At least 12 of the 20 finish a retry and a new question. At least 8 start another practice session voluntarily within seven days. Record whether the real interview already happened. | Interview non-returners. Revisit usefulness and duration before adding dashboards. |
| Are probes relevant? | Two reviewers audit at least 100 probes. At least 90% address a specific prior detail or a relevant unresolved point without repeating the question. | Review failures by prompt, topic and model version. |
| Can feedback be trusted? | Audit at least 100 observations. All quotes resolve to the right turn. At least 95% of observations have adequate support on human review. Zero invented achievements or numbers. | Suppress unsupported feedback and rerun the evaluation before release. |
| Does voice work? | On each advertised voice configuration, test real microphones and long answers. Target 95% of first partial captions within 2 seconds of speech onset after warm-up, and 95% of first spoken replies within 3 seconds of answer confirmation. Measure cold start separately. | Label the supported input modes accurately. Offer a typed or recorded route where live speech fails. |
| Can recovery be trusted? | Zero lost acknowledged turns, duplicate turns, post-end capture or cross-session reads in the disconnect, replay, timeout, refresh, deletion and authorization test suite. | Block release on any failure. |
| Is access practical? | Complete the flow by keyboard, with speech off, with zoom and reduced motion, and with screen readers. Use [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) as the review target. | Correct blocking barriers before inviting the affected users. |

**Device matrix.** Test Windows Chrome, Edge, Brave and Firefox, macOS Safari, iPhone Safari and Android Chrome. Include Bluetooth, a noisy room, quiet speech, technical names, numbers, long pauses, permission refusal, interrupted downloads and slow connections. Record word errors, meaning-changing errors, corrections and latency separately. Report sample sizes per configuration. A successful typed session cannot certify voice support.

**Primary usage measure.** Count the share of people starting setup who complete the full cycle of interview, evidence review, retry and fresh answer. Track failures, skips and optional exits separately. Avoid using time spent talking as a quality measure.

**Learning measure.** A blinded reviewer should be able to identify stronger reasoning on a delayed, unseen question. Use the [pilot protocol](ConvokeAI-Research.md) before making an effectiveness claim. Twenty usability sessions alone cannot establish one.

**Commercial measure.** Record provider, speech, storage and support costs including abandoned attempts and retries, divided by completed reports. Test purchases of a clearly priced pack after the first useful session. Do not set a list price from competitors alone.

### 7. What follows the beta

| Release | Include | Condition for starting |
|---|---|---|
| P1 — Personal practice | Optional accounts, saved project stories, reminders, progress by skill, additional rounds, a clear save/delete policy and interview packs. | People return and request continuity. Test one paid offer before committing to subscription billing. |
| P1 — More automation | Opt-in hands-free turns with “I’m still speaking,” a visible grace period and immediate undo. Optional resume import with extraction preview and deletion. | Validate against pauses, varied speech and document errors. Ship each independently. Keep manual and typed input. |
| P2 — Assist | One employer workspace, explicit consent and decline path, human-led questions, private bookmarks, suggested probes, source-linked draft notes and approval before sharing. | A pilot partner provides a real review workflow. Verify access controls, retention and a route without recording. Measure note-editing time and factual corrections. |
| P3 — Hire | Versioned interview plans, consistent core questions, approved probes, invite links, practice round, accessible alternative, technical retry, candidate questions, human review and status updates. | Validate role relevance and consistency. Complete jurisdiction-specific review. Require a named reviewer and response date for every invitation. |

**Outside the roadmap for now.** Photorealistic avatars, default video capture, peer matching, full coding environments, multilingual claims, broad applicant-tracking integrations and elaborate analytics. Reconsider only when evidence shows they solve a priority problem.

**Excluded by design.** Covert live answer assistance, facial or voice-based personality judgments, cross-workspace reuse of practice material, automated rejection and unsupported employability scores.

### 8. Recommended order of work

1. Run a facilitated rehearsal with the proposed questions and report. Confirm the target audience and the value of the fresh question.
2. Establish the hosted text interview, verified quotes, retry, session recovery, deletion and budget limits. A text-only test makes conversation defects easier to isolate.
3. Integrate voice controls and run device and accessibility checks. Compare speech and typed results using identical prompts.
4. Conduct the private beta, review failures and decide whether to expand Practice, pursue an Assist pilot or revise the target market.

This specification defines proposed behavior. It does not authorize implementation, publication, collecting recordings or contacting candidates.



#   m y c o n c a v e  
 