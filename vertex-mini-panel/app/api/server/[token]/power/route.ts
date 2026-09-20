import { NextRequest, NextResponse } from 'next/server'

const VERTEX_API_URL = process.env.VERTEX_API_URL || ''

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params

  if (!VERTEX_API_URL) {
    return NextResponse.json({ message: 'Panel not configured.' }, { status: 503 })
  }

  let body: { action?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ message: 'Invalid JSON.' }, { status: 400 })
  }

  const allowed = ['start', 'stop', 'restart', 'reset']
  if (!body.action || !allowed.includes(body.action)) {
    return NextResponse.json({ message: 'Invalid action.' }, { status: 422 })
  }

  try {
    const res = await fetch(
      `${VERTEX_API_URL}/api/client/mini-panel/${encodeURIComponent(token)}/power`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ action: body.action }),
        cache: 'no-store',
      }
    )

    const responseBody = await res.json()
    return NextResponse.json(responseBody, { status: res.status })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error'
    return NextResponse.json({ message }, { status: 502 })
  }
}
