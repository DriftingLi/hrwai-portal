// EdgeOne Edge Function: POST /api/portal/inquiries
// Runtime env (Makers console / secret): PORTAL_API_BASE, PORTAL_API_ORIGIN_TOKEN.
import { handleInquiry, type EdgeContext } from '../../_lib/portal-proxy'

export function onRequest(context: EdgeContext): Promise<Response> {
  return handleInquiry(context)
}

export default onRequest
