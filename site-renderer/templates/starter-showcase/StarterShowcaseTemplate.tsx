import React, { useState } from 'react'
import { SiteRuntimePayload, sanitizeHexColor, sanitizeSafeUrl } from '../shared/types'

interface Props {
  runtime: SiteRuntimePayload
}

export const StarterShowcaseTemplate: React.FC<Props> = ({ runtime }) => {
  const cfg = runtime.config || {}
  const brand = cfg.brand || {}
  const theme = cfg.theme || {}
  const hero = cfg.hero || {}
  const productsSection = cfg.productsSection || {}
  const products: any[] = Array.isArray(cfg.products) ? cfg.products : []
  const faqs: any[] = Array.isArray(cfg.faqs) ? cfg.faqs : []
  const contact = cfg.contact || {}
  const footer = cfg.footer || {}

  const isDark = theme.mode !== 'light'
  const accent = sanitizeHexColor(theme.accentColor, '#3b82f6')

  const [formState, setFormState] = useState({ name: '', email: '', message: '' })
  const [submitting, setSubmitting] = useState(false)
  const [submitNotice, setSubmitNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (runtime.previewMode) {
      setSubmitNotice({ ok: true, text: 'Preview mode: live visitors will submit directly via Cloudflare Worker + Turnstile.' })
      return
    }
    setSubmitting(true)
    setSubmitNotice(null)
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formState.name,
          email: formState.email,
          message: formState.message,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string }
      if (!res.ok) {
        setSubmitNotice({ ok: false, text: data.error || 'Submission failed. Please try again.' })
      } else {
        setSubmitNotice({ ok: true, text: data.message || 'Message sent successfully.' })
        setFormState({ name: '', email: '', message: '' })
      }
    } catch {
      setSubmitNotice({ ok: false, text: 'Network error while sending your message.' })
    } finally {
      setSubmitting(false)
    }
  }

  const surface = isDark ? 'bg-black text-neutral-100' : 'bg-slate-50 text-slate-900'
  const cardBg = isDark ? 'bg-neutral-950/80 border-white/10' : 'bg-white border-slate-200 shadow-sm'
  const mutedText = isDark ? 'text-neutral-400' : 'text-slate-600'
  const subtleBorder = isDark ? 'border-white/10' : 'border-slate-200'
  const inputBg = isDark
    ? 'bg-neutral-900 border-white/10 text-white placeholder:text-neutral-500'
    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'

  return (
    <div className={`min-h-screen w-full font-sans antialiased ${surface}`}>
      <header className={`sticky top-0 z-30 border-b backdrop-blur-xl ${isDark ? 'bg-black/80 border-white/10' : 'bg-white/85 border-slate-200'}`}>
        <div className='mx-auto flex max-w-6xl items-center justify-between px-6 py-4'>
          <div className='flex items-center gap-3'>
            {brand.logoUrl ? (
              <img
                src={sanitizeSafeUrl(brand.logoUrl, false)}
                alt={brand.name || 'Logo'}
                className='h-8 w-8 rounded-lg object-cover border border-white/10'
              />
            ) : (
              <div
                className='flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white'
                style={{ backgroundColor: accent }}
              >
                {(brand.name || 'S').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <div className='text-sm font-semibold tracking-tight'>{brand.name || 'Brand Name'}</div>
              {brand.tagline && <div className={`text-xs ${mutedText}`}>{brand.tagline}</div>}
            </div>
          </div>

          <nav className='hidden sm:flex items-center gap-6 text-sm'>
            <a href='#products' className={`${mutedText} hover:opacity-80 transition`}>Products</a>
            {faqs.length > 0 && <a href='#faq' className={`${mutedText} hover:opacity-80 transition`}>FAQ</a>}
            {contact.enabled !== false && <a href='#contact' className={`${mutedText} hover:opacity-80 transition`}>Contact</a>}
            <a
              href={sanitizeSafeUrl(hero.ctaUrl || '#products')}
              className='rounded-lg px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90'
              style={{ backgroundColor: accent }}
            >
              {hero.ctaLabel || 'Get Started'}
            </a>
          </nav>
        </div>
      </header>

      <section className='relative overflow-hidden px-6 py-20 sm:py-28'>
        <div
          className='pointer-events-none absolute left-1/2 top-0 h-72 w-[42rem] -translate-x-1/2 rounded-full blur-3xl opacity-20'
          style={{ backgroundColor: accent }}
        />
        <div className='relative mx-auto max-w-4xl text-center'>
          {hero.badge && (
            <span
              className='mb-5 inline-flex items-center rounded-full border px-3.5 py-1 text-xs font-medium'
              style={{ borderColor: `${accent}55`, color: accent, backgroundColor: `${accent}15` }}
            >
              {hero.badge}
            </span>
          )}
          <h1 className='text-3xl font-bold tracking-tight sm:text-5xl leading-tight'>
            {hero.headline || 'Launch faster with clean infrastructure.'}
          </h1>
          {hero.subheadline && (
            <p className={`mx-auto mt-5 max-w-2xl text-base sm:text-lg ${mutedText}`}>
              {hero.subheadline}
            </p>
          )}
          <div className='mt-8 flex flex-wrap items-center justify-center gap-3'>
            <a
              href={sanitizeSafeUrl(hero.ctaUrl || '#products')}
              className='rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-90'
              style={{ backgroundColor: accent }}
            >
              {hero.ctaLabel || 'Browse Catalog'}
            </a>
            {hero.secondaryCtaLabel && (
              <a
                href={sanitizeSafeUrl(hero.secondaryCtaUrl || '#contact')}
                className={`rounded-xl border px-6 py-3 text-sm font-semibold transition hover:opacity-80 ${cardBg}`}
              >
                {hero.secondaryCtaLabel}
              </a>
            )}
          </div>
        </div>
      </section>

      <section id='products' className={`border-t px-6 py-16 sm:py-20 ${subtleBorder}`}>
        <div className='mx-auto max-w-6xl'>
          <div className='mb-12 text-center'>
            <h2 className='text-2xl font-bold tracking-tight sm:text-3xl'>
              {productsSection.title || 'Packages'}
            </h2>
            {productsSection.subtitle && (
              <p className={`mx-auto mt-2 max-w-xl text-sm sm:text-base ${mutedText}`}>
                {productsSection.subtitle}
              </p>
            )}
          </div>

          <div className='grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
            {products.map((item, idx) => (
              <div
                key={idx}
                className={`flex flex-col justify-between rounded-2xl border p-6 transition ${cardBg}`}
                style={item.badge ? { borderColor: `${accent}88` } : undefined}
              >
                <div>
                  {item.imageUrl && (
                    <img
                      src={sanitizeSafeUrl(item.imageUrl, false)}
                      alt={item.name || 'Product'}
                      className='mb-4 h-40 w-full rounded-xl object-cover border border-white/10'
                    />
                  )}
                  <div className='flex items-start justify-between gap-2'>
                    <h3 className='text-lg font-semibold'>{item.name || 'Package'}</h3>
                    {item.badge && (
                      <span
                        className='rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white'
                        style={{ backgroundColor: accent }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <div className='mt-2 text-3xl font-bold tracking-tight'>{item.price || '$0'}</div>
                  {item.description && <p className={`mt-2 text-sm ${mutedText}`}>{item.description}</p>}

                  {Array.isArray(item.specs) && item.specs.length > 0 && (
                    <ul className={`mt-5 space-y-2 border-t pt-4 text-sm ${subtleBorder}`}>
                      {item.specs.map((spec: string, sIdx: number) => (
                        <li key={sIdx} className='flex items-center gap-2'>
                          <span className='h-1.5 w-1.5 rounded-full shrink-0' style={{ backgroundColor: accent }} />
                          <span>{spec}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <a
                  href={sanitizeSafeUrl(item.ctaUrl || '#contact')}
                  className='mt-6 block w-full rounded-xl py-2.5 text-center text-sm font-semibold text-white transition hover:opacity-90'
                  style={{ backgroundColor: accent }}
                >
                  {item.ctaLabel || 'Order Now'}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {faqs.length > 0 && (
        <section id='faq' className={`border-t px-6 py-16 ${subtleBorder}`}>
          <div className='mx-auto max-w-3xl'>
            <h2 className='mb-8 text-center text-2xl font-bold tracking-tight'>Frequently Asked Questions</h2>
            <div className='space-y-3'>
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx
                return (
                  <div key={idx} className={`rounded-xl border ${cardBg}`}>
                    <button
                      type='button'
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className='flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold'
                    >
                      <span>{faq.question}</span>
                      <span className={mutedText}>{isOpen ? '−' : '+'}</span>
                    </button>
                    {isOpen && (
                      <div className={`border-t px-5 py-3 text-sm ${subtleBorder} ${mutedText}`}>
                        {faq.answer}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {contact.enabled !== false && (
        <section id='contact' className={`border-t px-6 py-16 ${subtleBorder}`}>
          <div className='mx-auto max-w-xl'>
            <div className={`rounded-2xl border p-6 sm:p-8 ${cardBg}`}>
              <h2 className='text-xl font-bold'>{contact.title || 'Contact Us'}</h2>
              {contact.subtitle && <p className={`mt-1 text-sm ${mutedText}`}>{contact.subtitle}</p>}

              <form onSubmit={handleSubmit} className='mt-6 space-y-4'>
                <div>
                  <label className='mb-1 block text-xs font-medium'>Name</label>
                  <input
                    required
                    type='text'
                    value={formState.name}
                    onChange={e => setFormState(prev => ({ ...prev, name: e.target.value }))}
                    placeholder='Your name'
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputBg}`}
                  />
                </div>
                <div>
                  <label className='mb-1 block text-xs font-medium'>Email</label>
                  <input
                    required
                    type='email'
                    value={formState.email}
                    onChange={e => setFormState(prev => ({ ...prev, email: e.target.value }))}
                    placeholder='you@example.com'
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputBg}`}
                  />
                </div>
                <div>
                  <label className='mb-1 block text-xs font-medium'>Message</label>
                  <textarea
                    required
                    rows={4}
                    value={formState.message}
                    onChange={e => setFormState(prev => ({ ...prev, message: e.target.value }))}
                    placeholder='Tell us what you need...'
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputBg}`}
                  />
                </div>

                {submitNotice && (
                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-xs ${
                      submitNotice.ok
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    {submitNotice.text}
                  </div>
                )}

                <button
                  type='submit'
                  disabled={submitting}
                  className='w-full rounded-xl py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50'
                  style={{ backgroundColor: accent }}
                >
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        </section>
      )}

      <footer className={`border-t px-6 py-8 text-center text-xs ${subtleBorder} ${mutedText}`}>
        {footer.note || `${brand.name || 'Vertex Site'}`}
      </footer>
    </div>
  )
}
