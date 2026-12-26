interface InquiryBody {
  name: string
  contact: string
  message: string
  country: string
  industry: string
  locale?: string
  buyback?: {
    request_id: string
    ticket: string
    equipment: string
    city: string
    quantity: number
    replacement: string
  }
}

export async function sendInquiry(body: InquiryBody, onExpired?: () => void): Promise<'sent' | 'limited' | 'failed'> {
  try {
    const response = await fetch('/api/portal/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    })
    if (response.status === 429) return 'limited'
    if (response.status === 409) onExpired?.()
    if (!response.ok) return 'failed'
    const payload = await response.json() as { data?: { sent?: boolean } } | null
    return payload?.data?.sent === true ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}
