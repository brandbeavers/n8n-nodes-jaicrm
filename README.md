# n8n-nodes-jaicrm (work in progress, 3 Dec 2026)

JAI CRM for n8n: plan part 2 in `specs/automation-apps/PLAN.md`.

Built so far:
- `credentials/JaiCrmApi.credentials.ts`: the address and the key from Settings › Integrations › Automation apps › Connect n8n. Its test calls `GET /api/automation/me`.
- `nodes/JaiCrmTrigger`: starts a flow from any event the key may hear. Turning the flow on calls `POST /api/automation/hooks`, turning it off calls `DELETE`. Every delivery's `X-BB-Signature-256` is checked, and one older than 5 minutes is refused.

Still to do before publishing:
- The action node: add a lead or customer, add or change any record, find records, add a task, follow-up or note, make a draft document, move a deal, attach a file.
- Move to its own public GitHub repository (MIT), scaffolded with n8n's `n8n-node` tool, and pass its linter with no run-time dependencies.
- Publish to npm from GitHub Actions with provenance (n8n requires this for verification from 1 May 2026).
- Test against a throwaway n8n in Docker on the Hostinger test server.
- Submit for verification on the n8n Creator Portal. Until n8n verifies it, it works only on self-hosted n8n.

The GitHub repository, the npm account and the Creator Portal are Govind's to open; nothing is published.
