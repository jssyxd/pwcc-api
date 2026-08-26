import { NextRequest, NextResponse } from 'next/server'
import { getScheduleWindow, isWeatherEngineEnabled, runPolling } from '@/lib/weather-engine'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

function requestIsAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return true
  const provided = request.headers.get('authorization')
  return provided === `Bearer ${secret}`
}

/**
 * Manual or future-external-scheduler entry point. The handler validates the
 * intended base and +2 minute Asia/Shanghai slots. The current Vercel Hobby
 * deployment intentionally does not register a high-frequency Cron.
 */
export async function GET(request: NextRequest) {
  if (!isWeatherEngineEnabled()) {
    return NextResponse.json({ error: 'WEATHER_ENGINE_ENABLED=1 is required before polling is enabled' }, { status: 503 })
  }
  if (!requestIsAuthorized(request)) return NextResponse.json({ error: 'unauthorized cron request' }, { status: 401 })

  const force = request.nextUrl.searchParams.get('force') === '1'
  const window = getScheduleWindow()
  if (!force && !window.eligible) {
    return NextResponse.json({
      skipped: true,
      reason: 'invocation arrived more than 5 minutes after its Asia/Shanghai schedule slot',
      schedule: window,
    })
  }

  const summary = await runPolling({ trigger: 'cron', scheduledSlot: window.slot ?? undefined })
  return NextResponse.json({ skipped: false, schedule: window, summary })
}
