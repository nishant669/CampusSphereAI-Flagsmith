# Flagsmith setup for CampusSphere AI (do this once, about 20 minutes)

The code is finished. These steps create the flags, metrics and experiments in YOUR Flagsmith account,
which nobody else can do for you. Names must match exactly (they are case-sensitive).

## 1. Prerequisites
1. Flagsmith Cloud project **CampusSphereAI**, environment **Development**.
2. Environment Settings -> **Warehouse** -> Flagsmith -> Enable -> "Send your first event".
   Wait until it shows **Connected** (the first event can take up to a few hours, so start early).
3. Copy keys into `backend/.env` and `frontend/.env` (see the `.env.example` files).
4. Install the CLI (v2+): `curl -fsSL https://get.flagsmith.com | sh`, then `flagsmith login`,
   `flagsmith project list`, and in the repo root:
   `flagsmith init --project <project> --environment <environment key>`

## 2. Create the three flags (every variation MUST have a key)
```bash
# EXP-1  where the AI assistant lives
flagsmith feature create ai_assistant_entry --value control --enabled
flagsmith feature variant add ai_assistant_entry --value floating_button --key floating_button --weight 0
flagsmith feature variant add ai_assistant_entry --value dashboard_card  --key dashboard_card  --weight 0

# EXP-2  plain warning vs AI recovery plan
flagsmith feature create attendance_warning_style --value control --enabled
flagsmith feature variant add attendance_warning_style --value ai_recovery_plan --key ai_recovery_plan --weight 0

# EXP-3  AI answer style (server-side)
flagsmith feature create ai_answer_style --value control --enabled
flagsmith feature variant add ai_answer_style --value stepwise_examples --key stepwise_examples --weight 0
flagsmith feature variant add ai_answer_style --value concise_followups --key concise_followups --weight 0

flagsmith feature get ai_assistant_entry --json   # verify variations and keys
```

## 3. Create metrics and experiments
Easiest: run Flagsmith's official "set up an experiment" prompt in Claude Code
(https://docs.flagsmith.com/experimentation/set-up-with-a-coding-agent) and give it this table.
Choose "this code is already instrumented, only create the flag/metric/experiment and start it".

| Experiment | Flag | Variations (key = value) | Split | Metric event (occurrence, direction up) |
|---|---|---|---|---|
| EXP-1 | `ai_assistant_entry` | control / floating_button / dashboard_card | 34 / 33 / 33 | `ai_message_sent` |
| EXP-2 | `attendance_warning_style` | control / ai_recovery_plan | 50 / 50 | `recovery_plan_clicked` |
| EXP-3 | `ai_answer_style` | control / stepwise_examples / concise_followups | 34 / 33 / 33 | `ai_feedback_up` |

Hypotheses are in `backend/config/experiments.js`. API body shapes (from Flagsmith's prompt):
- Metric: `POST api/v1/environments/<env key>/experiment-metrics/`
  `{"name":"AI messages sent","aggregation":"occurrence","direction":"up","definition":{"version":1,"event":"ai_message_sent"}}`
- Experiment: `POST api/v1/environments/<env key>/experiments/` with the flag id, hypothesis, metric and
  `experiment_rollout` (rollout 100%, each variation's `percentage_allocation`, control gets the rest).
- Start (only after the code is deployed): `POST .../experiments/<id>/start/` and check status is `running`.

## 4. Send simulated traffic and read results
```bash
cd backend && npm run simulate -- --users 300
```
Wait about a minute, then click **Refresh results** in Flagsmith or in the app's **Admin -> Experiment Lab**
(allowed once every 5 minutes). Identities start with `sim_`: say clearly in your demo that these numbers are simulated.
Real traffic: deploy the app, give classmates student logins and ask them to use the dashboard.

## 5. Troubleshooting
- No exposures: a variation has no key, user not identified, experiment not started, or warehouse not connected.
- No conversions: event name differs (case-sensitive) or a different identity was used.
- Server-side events (EXP-3) missing: `FLAGSMITH_SERVER_KEY` not set, or the server was killed before flush.
- Experiment Lab says "not configured": set `FLAGSMITH_ADMIN_API_KEY` and `FLAGSMITH_ENVIRONMENT_KEY`.
  Experiments still run in the student app without it.
