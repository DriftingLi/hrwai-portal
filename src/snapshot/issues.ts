import type { ZodError } from 'zod'

export function formatZodIssues(error: ZodError): string {
  const issues = error.issues
  const shown = issues.slice(0, 12).map(issue => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`)
  return shown.join('; ') + (issues.length > shown.length ? ` (+${issues.length - shown.length} more)` : '')
}
