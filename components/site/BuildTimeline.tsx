'use client'

import { Timeline } from '@/ui/litefy/skins'
import { BUILD_STEPS } from '@/content/shelf'

export default function BuildTimeline() {
  return <Timeline items={BUILD_STEPS} />
}
