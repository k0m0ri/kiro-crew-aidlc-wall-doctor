# Product

**kiro-crew-aidlc-wall-doctor** is a Kiroween 2026 hackathon entry (category: **Resurrection**). Submission is to Devpost Kiroween; the deadline is **Dec 5, 2026**.

## What it is

A Kiro Crew App (App Kit: `app.json` + agents + skills + React dashboard UI) that diagnoses why a stalled or dead Kiro-based project died, and revives it after human approval.

## Workflow

1. **Diagnose** – run a structured diagnosis of a target repository along several axes:
   - Steering / spec drift
   - Harness decay that auto-conversion cannot fix
   - Unfinished work
2. **Present** – show one diagnosis card per axis in the dashboard.
3. **Approve** – a human approves or rejects each proposed treatment individually. Nothing is applied without approval.
4. **Treat** – apply only the approved treatments.
5. **Verify** – confirm the revival (build and tests are green).

## Target users

Developers whose Kiro / AI-DLC projects have stalled and who want to know why, and how to get moving again.

## Principles

- Human-in-the-loop: diagnosis is automatic, treatment is approved.
- Per-axis, explainable findings rather than a single opaque score.
- Revival is only claimed when verified (build/tests green).
