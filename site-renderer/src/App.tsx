import React from 'react'
import { getTemplateEntry } from '../templates/registry'
import { SiteRuntimePayload } from '../templates/shared/types'

declare global {
  interface Window {
    __SITE_RUNTIME__?: SiteRuntimePayload
  }
}

export default function App() {
  const runtime = window.__SITE_RUNTIME__
  if (!runtime) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-black text-neutral-300 p-6 text-center'>
        <div className='max-w-md space-y-2'>
          <h1 className='text-xl font-semibold text-white'>Site Not Configured</h1>
          <p className='text-sm text-neutral-400'>
            This domain is not yet linked to a published site.
          </p>
        </div>
      </div>
    )
  }

  const { Component } = getTemplateEntry(runtime.templateId)
  return <Component runtime={runtime} />
}
