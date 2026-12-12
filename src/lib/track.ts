/**
 * GA4 events from the page. Pushes onto dataLayer the way gtag() does, so an event sent before gtag.js has loaded
 * (it loads lazily, components/Analytics.tsx) waits in the queue instead of getting lost. Without GA (previews, local)
 * the queue is just never read.
 */
export type LeadMethod = 'whatsapp' | 'phone' | 'email' | 'form'

export function track(event: string, params: Record<string, unknown>) {
  if (typeof window === 'undefined') return
  const w = window as unknown as { dataLayer?: unknown[] }
  w.dataLayer = w.dataLayer || []
  // gtag() pushes its `arguments` object, not an array; GA reads only that shape
  ;(function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments)
  })('event', event, params)
}

/** A visitor reached out: WhatsApp, phone, email or the brief form. Marked as a Key event in GA (not in code). */
export const trackLead = (method: LeadMethod) => track('generate_lead', { method })
