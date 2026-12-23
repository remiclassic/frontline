import { expect, test, vi } from 'vitest'
import { loadEnv } from 'vite'

for (const mode of ['development', 'production']) {
  test(`ordinary ${mode} Warcamp includes the timber perimeter and social Frontier together`, async () => {
    const env = loadEnv(mode, process.cwd(), 'VITE_')
    try {
      for (const key of ['VITE_IRONWILD_RC', 'VITE_LIVING_WORLD', 'VITE_LIVING_FRONTIER', 'VITE_SOCIAL_FRONTIER']) {
        expect(env[key], key).toBe('1')
        vi.stubEnv(key, env[key])
      }
      vi.stubEnv('PROD', mode === 'production')
      vi.resetModules()
      const { integrated } = await import('../src/warcamp/WorldStandard')
      const { regional } = await import('../src/living/Trails')
      const { traversalEnabled } = await import('../src/living/TraversalFlags')
      const { frontierFeature } = await import('../src/living/FrontierFlags')
      expect(integrated()).toBe(true)
      expect(regional()).toBe(true)
      expect(traversalEnabled()).toBe(true)
      for (const feature of ['mount', 'hunt', 'angling', 'habitat', 'journal'] as const)
        expect(frontierFeature(feature, ''), feature).toBe(true)
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
}
