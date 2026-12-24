// EdgeOne Edge Function: POST /api/featured-content/:id/view
// Runtime env (Makers console / secret): PORTAL_API_BASE, PORTAL_API_ORIGIN_TOKEN.
import { handleViewCount, type EdgeContext } from '../../../_lib/portal-proxy'

export function onRequest(context: EdgeContext): Promise<Response> {
  return handleViewCount(context)
}

export default onRequest
