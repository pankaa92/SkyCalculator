import {
  CloudflareEnv,
  handleAssistRequest,
  handleHealthRequest,
  handleSolveRequest,
} from './cloudflare/aiHandler';

export default {
  async fetch(request: Request, env: CloudflareEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return handleHealthRequest();
    }

    if (url.pathname === '/api/ai/solve') {
      return handleSolveRequest(request, env);
    }

    if (url.pathname === '/api/ai/assist') {
      return handleAssistRequest(request, env);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  },
};
