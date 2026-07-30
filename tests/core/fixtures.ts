// Shared fixtures: the example .arch models loaded as raw source, plus the
// expected metrics that lock grammar/algorithm behavior. A grammar change
// updates these in one place (spec section 11).
import shopflow from '../../src/fixtures/shopflow.arch?raw'
import ridehailing from '../../src/fixtures/ridehailing.arch?raw'
import streaming from '../../src/fixtures/streaming.arch?raw'
import legacybanking from '../../src/fixtures/legacybanking.arch?raw'
import commerceCatalog from '../../src/fixtures/commerce-catalog.arch?raw'

export const SOURCES = {
  shopflow,
  ridehailing,
  streaming,
  legacybanking,
  commerceCatalog,
}
