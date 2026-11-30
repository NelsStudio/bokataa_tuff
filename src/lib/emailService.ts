import type { EmailTemplate, TemplateKey } from '../types';

export type EmailVars = Record<string, string | number>;

/**
 * Bokataa transactional email service.
 *
 * Runs fully client-side (static hosting friendly). Emails are always rendered and
 * stored in the in-app Outbox Inspector. If an optional transactional provider
 * hook is configured in the Super Admin Tower (Resend / SendGrid / EmailJS style
 * HTTP webhook), the same payload is POSTed there best-effort without blocking UI.
 */

export function renderVars(text: string, vars: EmailVars): string {
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key: string) => {
    const value = vars[key];
    return value === undefined || value === null ? `{{${key}}}` : String(value);
  });
}

export function emailShell(opts: {
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const { heading, bodyHtml, ctaLabel, ctaUrl, footerNote } = opts;
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://bokataa.com';
  return `<div style="font-family:Inter,Arial,Helvetica,sans-serif;background:#F5F7F5;padding:28px;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
    <div style="background:#123120;padding:20px 28px;color:#FFFFFF;">
      <img src="${origin}/bokataa-logo-light.png" alt="Bokataa" height="28" style="height:28px;width:auto;display:block;border:0;outline:none;" />
      <div style="font-size:12px;color:#D8E6DC;margin-top:6px;">Shop the world, one country at a time</div>
    </div>
    <div style="padding:28px;">
      <h1 style="font-size:20px;line-height:1.3;color:#0F172A;margin:0 0 14px;">${heading}</h1>
      <div style="color:#475569;font-size:14px;line-height:1.75;">${bodyHtml}</div>
      ${
        ctaLabel && ctaUrl
          ? `<div style="margin-top:24px;"><a href="${ctaUrl}" style="display:inline-block;background:#1B432C;color:#FFFFFF;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:14px;font-weight:600;">${ctaLabel}</a></div>`
          : ''
      }
    </div>
    <div style="padding:16px 28px;background:#FAF8F2;border-top:1px solid #E2E8F0;color:#64748B;font-size:11px;line-height:1.6;">
      Bokataa World Market · Origin-verified marketplace<br/>
      ${footerNote ?? 'You are receiving this because you have a Bokataa account or joined a launch waitlist.'}
    </div>
  </div>
</div>`;
}

export function bodyToHtml(body: string): string {
  const blocks = body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  return blocks
    .map((block) => {
      const lines = block.split('\n');
      if (lines.every((l) => l.trim().startsWith('- '))) {
        return `<ul style="margin:8px 0 14px;padding-left:20px;">${lines
          .map((l) => `<li style="margin-bottom:5px;">${escapeHtml(l.trim().slice(2))}</li>`)
          .join('')}</ul>`;
      }
      return `<p style="margin:0 0 14px;">${lines.map(escapeHtml).join('<br/>')}</p>`;
    })
    .join('');
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildEmail(
  template: EmailTemplate,
  vars: EmailVars,
  opts: { ctaUrl?: string; overrideSubject?: string; overrideBody?: string } = {},
): { subject: string; html: string } {
  const subject = renderVars(opts.overrideSubject ?? template.subject, vars);
  const bodyText = renderVars(opts.overrideBody ?? template.body, vars);
  const heading = renderVars(template.heading, vars);
  const ctaLabel = renderVars(template.ctaLabel, vars);
  const html = emailShell({
    heading,
    bodyHtml: bodyToHtml(bodyText),
    ctaLabel,
    ctaUrl: opts.ctaUrl ?? 'https://bokataa.com',
  });
  return { subject, html };
}

export interface DeliveryResult {
  delivered: boolean;
  mode: 'outbox' | 'webhook';
  detail: string;
}

/**
 * Optional provider hook. Configure in Admin → Email & Promo Studio.
 * Accepts any HTTP endpoint that understands `{ to, subject, html, from }`.
 */
export async function deliverEmail(
  payload: { to: string; subject: string; html: string },
  hookUrl: string,
): Promise<DeliveryResult> {
  if (!hookUrl) {
    return {
      delivered: true,
      mode: 'outbox',
      detail: 'Stored in Bokataa Outbox Inspector (no external provider configured).',
    };
  }
  try {
    const res = await fetch(hookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, from: 'orders@bokataa.com' }),
    });
    return {
      delivered: res.ok,
      mode: 'webhook',
      detail: res.ok ? `Delivered to provider (HTTP ${res.status}).` : `Provider responded ${res.status}.`,
    };
  } catch (err) {
    return {
      delivered: false,
      mode: 'webhook',
      detail: `Provider unreachable: ${(err as Error).message}. Email retained in Outbox.`,
    };
  }
}

export const TEMPLATE_CATEGORY: Record<TemplateKey, 'order' | 'vendor' | 'waitlist' | 'finance'> = {
  order_confirmed: 'order',
  shipment_dispatched: 'order',
  order_delivered: 'order',
  vendor_submitted: 'vendor',
  vendor_approved: 'vendor',
  vendor_rejected: 'vendor',
  sa_waitlist: 'waitlist',
  payout_released: 'finance',
};

export const TEMPLATE_SAMPLE_VARS: Record<TemplateKey, EmailVars> = {
  order_confirmed: {
    customerName: 'Ayesha Khan',
    orderId: 'BKT-PK-84920',
    vendorNames: 'Hunza Harvest Collective + 1 more',
    regionList: 'Gilgit-Baltistan, Punjab',
    total: 'Rs 6,260',
    tier: 'Express Next-Day',
    city: 'Lahore',
    trackingId: 'BKT-PK-84920',
  },
  shipment_dispatched: {
    customerName: 'Ayesha Khan',
    trackingId: 'BKT-PK-84920',
    courier: 'TCS Express',
    city: 'Lahore',
    rider: 'Imran Yousaf · +92 321 8890 441',
    itemCount: '3',
    vendorCount: '2',
    eta: 'Tomorrow before 6 pm',
  },
  order_delivered: {
    customerName: 'Ayesha Khan',
    trackingId: 'BKT-PK-84920',
    city: 'Lahore',
  },
  vendor_submitted: {
    ownerName: 'Sana Abbasi',
    brand: 'Bahawalpur Weaves',
    city: 'Bahawalpur',
    countryName: 'Pakistan',
    vendorId: 'v-bahawalpur',
    commission: '10',
  },
  vendor_approved: {
    ownerName: 'Sana Abbasi',
    brand: 'Bahawalpur Weaves',
    countryName: 'Pakistan',
    commission: '10',
    city: 'Bahawalpur',
    region: 'Punjab',
    ibanMasked: 'PK62••••6501',
  },
  vendor_rejected: {
    ownerName: 'Sana Abbasi',
    brand: 'Bahawalpur Weaves',
    status: 'INFO_REQUESTED',
    note: 'Please upload the current NTN certificate and a lab report for the indigo dye lot.',
  },
  sa_waitlist: {
    name: 'Layla Al-Harbi',
    type: 'Customer',
    city: 'Riyadh',
  },
  payout_released: {
    ownerName: 'Noora Begum',
    payoutId: 'PO-2026-0031',
    amount: 'SAR 1,840.00',
    ibanMasked: 'PK36••••6702',
    brand: 'Hunza Harvest Collective',
    gross: 'SAR 2,044.44',
    commissionAmount: 'SAR 204.44',
  },
};
