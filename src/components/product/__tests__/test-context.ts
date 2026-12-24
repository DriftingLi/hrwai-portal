import { createPortalContext, type PortalContext } from '../../../snapshot/runtime'

export function fixtureContext(): Promise<PortalContext> {
  return createPortalContext({ PORTAL_SITE_URL: 'https://www.hrwai.cn', PORTAL_SNAPSHOT_MODE: 'fixture' })
}
