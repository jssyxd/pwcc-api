import { NextResponse } from 'next/server'
import { getWeatherRuntimeHealth } from '@/lib/weather-engine'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(getWeatherRuntimeHealth(), {
    headers: { 'cache-control': 'no-store' },
  })
}
