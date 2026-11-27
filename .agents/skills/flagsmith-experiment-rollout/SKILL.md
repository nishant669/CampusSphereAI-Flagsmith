---
name: flagsmith-experiment-rollout
description: End-to-end Flagsmith CLI workflow to scaffold a multivariate experiment flag, verify exposure metrics with minimal token output (--json --jq), and safely roll out the winning variant only after explicit human approval.
---

# Flagsmith Experiment & Safe Rollout Skill

## Objective
Execute a complete, low-token Flagsmith experimentation lifecycle using flagsmith CLI piped through --json and jq so coding agents consume minimal context tokens and never mutate production traffic without human sign-off.

## Step 1: Scaffold Multivariate Flag (Token-Minimal)
Create the base feature flag and add experiment variants with 0% initial rollout weight so production users remain unaffected until the experiment starts:
```bash
flagsmith feature create <flag_name> --value control --enabled --json | jq -c '{id, name, default_enabled, initial_value}'
flagsmith feature variant add <flag_name> --value <variant_key> --key <variant_key> --weight 0 --json | jq -c '{id, value, default_percentage_allocation}'
```

## Step 2: Inspect Current Flag & Variant Weights (Compact JSON)
Verify flag state using strict field projection (jq -c) to avoid dumping full environment payloads:
```bash
flagsmith feature get <flag_name> --json | jq -c '{name, enabled: .default_enabled, value: .initial_value, variants: [.feature_state_value, .multivariate_feature_state_values[]? | {key: .multivariate_feature_option.value, weight: .percentage_allocation}]}'
```

## Step 3: Safety Gate -- Human Approval Before Production Rollout
**CRITICAL GUARDRAIL:**
1. Never promote a winning variant automatically.
2. Verify Bayesian win probability is >= 95% in Flagsmith Experimentation (or via POST /api/experiments/:id/approve-rollout).
3. Stop and present the exact diff (control -> <winning_variant>) to a human operator and wait for explicit APPROVE confirmation.

## Step 4: Promote Winner & Clean Up Stale Variants
Only after human confirmation:
```bash
flagsmith feature update <flag_name> --value <winning_variant> --enabled --json | jq -c '{name, initial_value, default_enabled}'
```
