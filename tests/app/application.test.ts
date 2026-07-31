import { describe, it, expect } from 'vitest'
import { EXAMPLE_APPS } from '../../src/examples/apps'
import { parseArch } from '../../src/core/parser'
import { resolveBlueprint } from '../../src/core/resolve'

const shopApp = EXAMPLE_APPS.find((a) => a.id === 'shopflow')!.application

describe('application-level configuration', () => {
  it('loads the shared configuration from the manifest', () => {
    const cfg = shopApp.configuration
    expect(cfg.variables.has_returns).toEqual({ lit: 1 })
    expect(cfg.variables.has_loyalty).toEqual({ lit: 0 })
    expect(cfg.configurator).toHaveLength(4)
    expect(cfg.configurator.map((k) => k.target)).toContain('has_returns')
  })

  it('the architecture model itself declares no variables', () => {
    const bp = parseArch(shopApp.layers.architecture!.source).blueprints[0]
    expect(Object.keys(bp.variables)).toHaveLength(0)
  })

  it('resolves the architecture against the application configuration', () => {
    const bp = parseArch(shopApp.layers.architecture!.source).blueprints[0]
    const cfg = shopApp.configuration.variables

    // with the shared config, the default active set matches (14 services)
    expect(resolveBlueprint(bp, {}, cfg).services).toHaveLength(14)

    // turning the shared knobs off drops the four gated services
    const off = resolveBlueprint(bp, { has_returns: 0, has_loyalty: 0, has_mobile: 0, has_reporting: 0 }, cfg)
    expect(off.services).toHaveLength(11)

    // without the configuration, the gated services have no variable in scope
    // and resolve to inactive - proving the config is what drives them
    expect(resolveBlueprint(bp, {}).services.length).toBeLessThan(14)
  })
})
