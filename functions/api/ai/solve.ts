import { CloudflareEnv, handleSolveRequest } from '../../../cloudflare/aiHandler';

interface PagesContext {
  request: Request;
  env: CloudflareEnv;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  return handleSolveRequest(context.request, context.env);
}
