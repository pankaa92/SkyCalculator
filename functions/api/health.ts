import { handleHealthRequest } from '../../cloudflare/aiHandler';

export function onRequest(): Response {
  return handleHealthRequest();
}
