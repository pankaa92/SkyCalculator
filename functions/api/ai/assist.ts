import { CloudflareEnv, handleAssistRequest } from '../../../cloudflare/aiHandler';

interface PagesContext {
  request: Request;
  env: CloudflareEnv;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  return handleAssistRequest(context.request, context.env);
}
