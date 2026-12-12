'use client'

import { useEffect } from 'react'
import { trackLead, type LeadMethod } from '@/lib/track'

/**
 * One listener for the whole site: a click on a WhatsApp, phone or email link sends generate_lead with its method
 * (GA4). Covers every such link, now and later (contact section, footer, text pages), without touching each one.
 * The brief form sends its own event when the brief is really sent (BriefAssistant).
 */
export function LeadTracking() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]')
      const href = a?.getAttribute('href') || ''
      let method: LeadMethod | null = null
      if (/^mailto:/i.test(href)) method = 'email'
      else if (/^tel:/i.test(href)) method = 'phone'
      else if (/^(https?:)?\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(href) || /^whatsapp:/i.test(href)) method = 'whatsapp'
      if (method) trackLead(method)
    }
    document.addEventListener('click', onClick, { capture: true })
    return () => document.removeEventListener('click', onClick, { capture: true })
  }, [])
  return null
}
