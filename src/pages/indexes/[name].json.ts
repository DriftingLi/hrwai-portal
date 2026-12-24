import type { APIRoute } from 'astro'
import { buildStaticIndexes } from '../../snapshot/indexes'
import { loadPortalContext } from '../../snapshot/runtime'

export const prerender = true

export async function getStaticPaths() {
  const context = await loadPortalContext()
  const indexes = buildStaticIndexes(context)
  return Object.entries(indexes).map(([name, body]) => ({ params: { name }, props: { body } }))
}

export const GET: APIRoute = ({ props }) => {
  const body = (props as { body: unknown }).body
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  })
}
