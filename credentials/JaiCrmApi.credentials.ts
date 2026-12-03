/* The JAI CRM credential for n8n (3 Dec 2026): the business's JAI CRM address and the key made for n8n in
   Settings › Integrations › Automation apps › Connect n8n. The test calls GET /api/automation/me, which also marks
   the moment n8n "signed in" on Connect's last step. */
import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, INodeProperties } from 'n8n-workflow';

export class JaiCrmApi implements ICredentialType {
  name = 'jaiCrmApi';
  displayName = 'JAI CRM API';
  documentationUrl = 'https://www.jaicrm.ai/documentation/integrations/n8n/';
  properties: INodeProperties[] = [
    {
      displayName: 'Your JAI CRM Address',
      name: 'address',
      type: 'string',
      default: 'https://app.jaicrm.ai',
      placeholder: 'https://app.jaicrm.ai',
      description: 'Shown next to the key when you connected n8n in JAI CRM',
    },
    {
      displayName: 'Key',
      name: 'key',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      placeholder: 'bb_xxxxxxxx.…',
      description: 'The key JAI CRM showed once, when you connected n8n',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: { headers: { Authorization: '=Bearer {{$credentials.key}}' } },
  };

  test: ICredentialTestRequest = {
    request: { baseURL: '={{$credentials.address.replace(/\\/+$/, "")}}/api', url: '/automation/me' },
  };
}
