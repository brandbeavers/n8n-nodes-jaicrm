/* One way to call JAI CRM from the nodes: the credential's address + /api, signed with its key. */
import type { IDataObject, IExecuteFunctions, IHookFunctions, IHttpRequestMethods, ILoadOptionsFunctions } from 'n8n-workflow';

export async function jaiRequest(
  this: IExecuteFunctions | IHookFunctions | ILoadOptionsFunctions,
  method: IHttpRequestMethods,
  path: string,
  body?: IDataObject,
  qs?: IDataObject,
): Promise<unknown> {
  const creds = await this.getCredentials('jaiCrmApi');
  const base = String(creds.address ?? 'https://app.jaicrm.ai').replace(/\/+$/, '');
  return this.helpers.httpRequestWithAuthentication.call(this, 'jaiCrmApi', {
    method,
    url: `${base}/api${path}`,
    json: true,
    ...(body ? { body } : {}),
    ...(qs ? { qs } : {}),
  });
}
