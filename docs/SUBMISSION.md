# Submission text (copy into the hackathon form; edit the [brackets])

**Project:** CampusSphere AI x Flagsmith
**Track:** Track 01 - Test Something Real (optionally also Track 02)
**Team:** bit_brain (E5DH2N): Deepak Adlak, Prathmesh Wani, Nishant Chourasiya
**Repo:** [public GitHub URL]   **Demo video:** [URL]   **Live app:** [URL]

**One-liner:** A college portal that keeps improving itself: every student-facing change ships behind a Flagsmith flag, is tested with an A/B experiment, and a human approves the winner.

**Problem:** Colleges ship portal features by guesswork and never learn whether students use them, while low attendance and scattered study help hurt students.

**What we built:** Three Flagsmith experiments: (1) where the AI assistant lives (hidden / floating button / dashboard card), measured by messages sent; (2) plain attendance warning vs an AI recovery plan, measured by plan clicks, enrolling only students below 75%; (3) a server-side experiment on the AI's answer style, measured by thumbs-up. An admin Experiment Lab shows win probability, explains results in plain English, records human-approved rollouts in an audit log, and includes an AI Experiment Designer that proposes experiments but never changes Flagsmith itself.

**How Flagsmith is core:** multivariate flags with keyed variations, exposures via getExperimentFlag and conversions via trackEvent with the same identity (JS and Node SDKs), warehouse-backed Bayesian results, control fallback if Flagsmith is down.

**AI:** Adaption, Gemini and Groq behind one provider chain. The chatbot is personalised with the student's own data; attendance numbers are computed in code, not by the LLM.

**Data honesty:** [N] simulated users (ids start with sim_) plus [N] real users from our college; results screenshots in docs/screenshots.

**Built during the hackathon:** the Flagsmith layer, experiments, AI upgrades, Experiment Lab, simulator, tests. The base portal pre-existed (rule 4 allows a head start).
