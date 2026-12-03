/* JAI CRM Trigger for n8n (3 Dec 2026): starts a flow when something happens in JAI CRM.
   Turning the flow on registers its address with JAI CRM (POST /api/automation/hooks, with the flow's name);
   turning it off or deleting it removes it (DELETE). Each delivery is signed with a secret JAI CRM gave once,
   kept in the flow's static data, and checked here (X-BB-Signature-256: t=<seconds>,v1=<hmac of "t.body">).
   The events offered are only those this key may hear (GET /api/automation/events). */
import { createHmac, timingSafeEqual } from 'crypto';
import type {
  IDataObject, IHookFunctions, ILoadOptionsFunctions, INodePropertyOptions, INodeType, INodeTypeDescription,
  IWebhookFunctions, IWebhookResponseData,
} from 'n8n-workflow';
import { jaiRequest } from '../shared';

/** How old a delivery may be before it is refused as a replay, in seconds. */
const MAX_AGE_S = 300;

export class JaiCrmTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'JAI CRM Trigger',
    name: 'jaiCrmTrigger',
    icon: 'file:jaicrm.svg',
    group: ['trigger'],
    version: 1,
    subtitle: '={{$parameter["event"]}}',
    description: 'Starts the flow when something happens in JAI CRM',
    defaults: { name: 'JAI CRM Trigger' },
    inputs: [],
    outputs: ['main'],
    credentials: [{ name: 'jaiCrmApi', required: true }],
    webhooks: [{ name: 'default', httpMethod: 'POST', responseMode: 'onReceived', path: 'webhook' }],
    properties: [
      {
        displayName: 'When This Happens',
        name: 'event',
        type: 'options',
        typeOptions: { loadOptionsMethod: 'getEvents' },
        default: '',
        required: true,
        description: 'Only the events whose records your JAI CRM key may all see are listed',
      },
    ],
  };

  methods = {
    loadOptions: {
      async getEvents(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
        const res = (await jaiRequest.call(this, 'GET', '/automation/events')) as { data: { key: string; label: string; hint: string; group: string }[] };
        return res.data.map((e) => ({ name: `${e.group}: ${e.label}`, value: e.key, description: e.hint }));
      },
    },
  };

  webhookMethods = {
    default: {
      async checkExists(this: IHookFunctions): Promise<boolean> {
        const data = this.getWorkflowStaticData('node');
        return typeof data.hookId === 'string' && data.event === this.getNodeParameter('event');
      },
      async create(this: IHookFunctions): Promise<boolean> {
        const data = this.getWorkflowStaticData('node');
        const event = this.getNodeParameter('event') as string;
        const made = (await jaiRequest.call(this, 'POST', '/automation/hooks', {
          event, url: this.getNodeWebhookUrl('default'), label: this.getWorkflow().name ?? undefined,
        })) as { id: string; secret: string };
        data.hookId = made.id;
        data.secret = made.secret;
        data.event = event;
        return true;
      },
      async delete(this: IHookFunctions): Promise<boolean> {
        const data = this.getWorkflowStaticData('node');
        if (typeof data.hookId === 'string') {
          try { await jaiRequest.call(this, 'DELETE', `/automation/hooks/${data.hookId}`); } catch { /* already gone in JAI CRM */ }
        }
        delete data.hookId;
        delete data.secret;
        delete data.event;
        return true;
      },
    },
  };

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const req = this.getRequestObject();
    const secret = this.getWorkflowStaticData('node').secret as string | undefined;
    const raw = (req as unknown as { rawBody?: Buffer }).rawBody?.toString('utf8') ?? JSON.stringify(req.body);
    if (!secret || !signedByJaiCrm(String(req.headers['x-bb-signature-256'] ?? ''), raw, secret)) {
      const res = this.getResponseObject();
      res.status(401).send('Not signed by JAI CRM');
      return { noWebhookResponse: true };
    }
    return { workflowData: [this.helpers.returnJsonArray(req.body as IDataObject)] };
  }
}

/** Whether a delivery carries a fresh, correct JAI CRM signature. */
export function signedByJaiCrm(header: string, body: string, secret: string, now = Date.now()): boolean {
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=') as [string, string]));
  const t = Number(parts.t);
  if (!parts.v1 || !Number.isFinite(t) || Math.abs(now / 1000 - t) > MAX_AGE_S) return false;
  const want = createHmac('sha256', secret).update(`${parts.t}.${body}`).digest('hex');
  const got = Buffer.from(parts.v1, 'utf8');
  const exp = Buffer.from(want, 'utf8');
  return got.length === exp.length && timingSafeEqual(got, exp);
}
