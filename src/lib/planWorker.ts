import { plan, type Case } from './ffr'

// Runs the stent search off the main thread so the page stays responsive.
self.onmessage = (e: MessageEvent<{ c: Case; target: number }>) => {
  self.postMessage(plan(e.data.c, e.data.target))
}
