import { NextRequest, NextResponse } from 'next/server'

const VERTEX_API_URL = process.env.VERTEX_API_URL || ''

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params

  if (!VERTEX_API_URL) {
    return NextResponse.json({ message: 'Panel not configured.' }, { status: 503 })
  }

  try {
    const res = await fetch(`${VERTEX_API_URL}/api/client/mini-panel/${encodeURIComponent(token)}`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: 0 },
    })

    const body = await res.json()
    return NextResponse.json(body, { status: res.status })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error'
    return NextResponse.json({ message }, { status: 502 })
  }
}
