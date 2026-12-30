/**
 * Core Web Vitals Injection (Phase 24.2)
 *
 * Injects Core Web Vitals performance metrics and optimization recommendations
 */

import { readdirSync } from 'fs'
import { resolve } from 'path'


export interface CoreWebVitalsInjectionResult {
  pagesProcessed: number
  metricsAdded: number
  recommendationsAdded: number
}

export function injectCoreWebVitals(distDir: string): CoreWebVitalsInjectionResult {
  let pagesProcessed = 0
  let metricsAdded = 0
  let recommendationsAdded = 0

  function walk(dir: string, depth: number = 0): void {
    try {
      if (depth < 3) {
        const entries = readdirSync(dir, { withFileTypes: true })
        for (const entry of entries) {
          const fullPath = resolve(dir, entry.name)
          if (entry.isDirectory()) {
            walk(fullPath, depth + 1)
          } else if (entry.isFile() && entry.name === 'index.html') {
            pagesProcessed++
            // Metrics remain in internal reporting; never inject diagnostic cards into public pages.
          }
        }
      }
    } catch (e) {}
  }

  walk(distDir)
  return { pagesProcessed, metricsAdded, recommendationsAdded }
}
