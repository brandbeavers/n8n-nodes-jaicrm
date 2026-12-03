# n8n-nodes-jaicrm

JAI CRM for [n8n](https://n8n.io): start flows when something happens in JAI CRM, and add or change records from any flow.

## What it does

- **JAI CRM Trigger** starts a flow when something happens in JAI CRM, such as a lead added, a deal won or an invoice paid. Only the events your key may hear are offered. Every delivery is signed, and the trigger checks the signature and refuses anything older than five minutes.
- **JAI CRM** adds, changes, gets and finds leads, customers, deals, tasks and companies, and adds notes to them.

## Installing

In n8n, open **Settings › Community nodes**, choose **Install**, and enter `n8n-nodes-jaicrm`.

n8n is still reviewing this add-on. Until it is approved, n8n 3 on your own server installs it only with `N8N_UNVERIFIED_PACKAGES_ENABLED=true` set on the n8n server. On n8n's own cloud, use the HTTP Request step as the [help page](https://www.jaicrm.ai/documentation/integrations/n8n/) shows.

## Connecting

1. In JAI CRM, open **Settings › Integrations › Automation apps** and press **Connect** on n8n.
2. Choose what n8n may do, then copy the address and the key JAI CRM shows (once).
3. In n8n, create a **JAI CRM API** credential with that address and key.

The key works as the person who connected it, never beyond what they chose. It can never delete records, take or refund payments, or change roles, billing or keys.

Help: <https://www.jaicrm.ai/documentation/integrations/n8n/>

## Licence

MIT
