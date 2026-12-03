/* JAI CRM for n8n (3 Dec 2026): add, change, get and find records, and add a note, through the same routes the
   JAI CRM screens use, as the person who connected n8n, never past what they chose on Connect. Deleting, payments,
   roles, billing and keys are never offered, and JAI CRM refuses them for an app's key anyway. */
import type { IDataObject, IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { jaiRequest } from '../shared';

const RESOURCES: Record<string, { name: string; path: string }> = {
  lead: { name: 'Lead', path: '/crm/leads' },
  customer: { name: 'Customer', path: '/crm/customers' },
  deal: { name: 'Deal', path: '/crm/deals' },
  task: { name: 'Task', path: '/crm/tasks' },
  company: { name: 'Company', path: '/crm/companies' },
};

export class JaiCrm implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'JAI CRM',
    name: 'jaiCrm',
    icon: 'file:jaicrm.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: 'Add, change and find records in JAI CRM',
    defaults: { name: 'JAI CRM' },
    inputs: ['main'],
    outputs: ['main'],
    credentials: [{ name: 'jaiCrmApi', required: true }],
    properties: [
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          ...Object.entries(RESOURCES).map(([value, r]) => ({ name: r.name, value })),
          { name: 'Note', value: 'note' },
        ],
        default: 'lead',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { hide: { resource: ['note'] } },
        options: [
          { name: 'Create', value: 'create', action: 'Add a record' },
          { name: 'Update', value: 'update', action: 'Change a record' },
          { name: 'Get', value: 'get', action: 'Get a record' },
          { name: 'Find', value: 'find', action: 'Find records' },
        ],
        default: 'create',
      },
      {
        displayName: 'Record ID',
        name: 'id',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { operation: ['update', 'get'] }, hide: { resource: ['note'] } },
      },
      {
        displayName: 'Fields',
        name: 'fields',
        type: 'json',
        default: '{\n  "name": ""\n}',
        description: 'The fields to set, as JAI CRM names them (for example name, mobile, email, stage). Your own fields go under "custom".',
        displayOptions: { show: { operation: ['create', 'update'] }, hide: { resource: ['note'] } },
      },
      {
        displayName: 'Search For',
        name: 'q',
        type: 'string',
        default: '',
        description: 'A name, number, email or mobile',
        displayOptions: { show: { operation: ['find'] }, hide: { resource: ['note'] } },
      },
      {
        displayName: 'Limit',
        name: 'limit',
        type: 'number',
        typeOptions: { minValue: 1, maxValue: 100 },
        default: 25,
        description: 'Max number of results to return',
        displayOptions: { show: { operation: ['find'] }, hide: { resource: ['note'] } },
      },
      {
        displayName: 'On Record Type',
        name: 'entityType',
        type: 'options',
        options: Object.entries(RESOURCES).map(([value, r]) => ({ name: r.name, value })),
        default: 'lead',
        displayOptions: { show: { resource: ['note'] } },
      },
      {
        displayName: 'On Record ID',
        name: 'entityId',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['note'] } },
      },
      {
        displayName: 'Note',
        name: 'body',
        type: 'string',
        typeOptions: { rows: 4 },
        default: '',
        required: true,
        displayOptions: { show: { resource: ['note'] } },
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const out: INodeExecutionData[] = [];
    for (let i = 0; i < items.length; i++) {
      try {
        const resource = this.getNodeParameter('resource', i) as string;
        let result: unknown;
        if (resource === 'note') {
          result = await jaiRequest.call(this, 'POST', '/crm/activities', {
            kind: 'note',
            entityType: this.getNodeParameter('entityType', i) as string,
            entityId: this.getNodeParameter('entityId', i) as string,
            body: this.getNodeParameter('body', i) as string,
          });
        } else {
          const r = RESOURCES[resource];
          const op = this.getNodeParameter('operation', i) as string;
          if (op === 'find') {
            result = await jaiRequest.call(this, 'GET', r.path, undefined, {
              q: this.getNodeParameter('q', i) as string, pageSize: this.getNodeParameter('limit', i) as number,
            });
          } else if (op === 'get') {
            result = await jaiRequest.call(this, 'GET', `${r.path}/${encodeURIComponent(this.getNodeParameter('id', i) as string)}`);
          } else {
            const raw = this.getNodeParameter('fields', i) as string | IDataObject;
            let fields: IDataObject;
            try { fields = typeof raw === 'string' ? (JSON.parse(raw) as IDataObject) : raw; } catch {
              throw new NodeOperationError(this.getNode(), 'Fields must be JSON, for example {"name": "Rohan"}', { itemIndex: i });
            }
            result = op === 'create'
              ? await jaiRequest.call(this, 'POST', r.path, fields)
              : await jaiRequest.call(this, 'PATCH', `${r.path}/${encodeURIComponent(this.getNodeParameter('id', i) as string)}`, fields);
          }
        }
        const rows = (result as { data?: unknown })?.data;
        const list = Array.isArray(rows) ? rows : [rows ?? result];
        for (const row of list) out.push({ json: (row ?? {}) as IDataObject, pairedItem: { item: i } });
      } catch (err) {
        if (this.continueOnFail()) { out.push({ json: { error: (err as Error).message }, pairedItem: { item: i } }); continue; }
        throw err;
      }
    }
    return [out];
  }
}
