// Recursive-descent parser: .arch source -> ArchDocument.
//
// Structure and the lenient skip strategy are ported from the prototype
// `parseArch`; this version targets the full v2 grammar
// (service-architecture-parametric.langium) and builds the spec's typed model
// (catalog/blueprint/dimensions/envelope/requirement/selection/components).
//
// Tolerance contract (spec 5.2): unknown keywords and blocks are skipped safely
// (brace matching for blocks, stop-set scanning for statements). The parser
// never throws on well-formed input; recoverable problems are collected into
// ArchDocument.errors with a message and the offending token.
import { tokenize } from './lexer'
import type {
  ApiExposure,
  ArchDocument,
  Blueprint,
  Catalog,
  Channel,
  ComponentDef,
  ComponentInstance,
  Coverage,
  DeploymentUnit,
  Dimension,
  EventDecl,
  Fit,
  Knob,
  NeedValue,
  ParseError,
  Persistence,
  Policy,
  PolicyRule,
  Requirement,
  Selection,
  Service,
  ServiceKind,
  Step,
  SyncCall,
  VarValue,
} from './types'

const SERVICE_KINDS = new Set(['entity', 'workflow', 'integration', 'experience'])

// Statement starters used as stop-sets when skipping an unknown construct.
const SVC_KW = new Set([
  'enabled', 'aggregate', 'persistence', 'api', 'emits', 'subscribes', 'calls',
  'uses', 'coordination', 'process', 'external', 'protocol', 'client',
  'capability', 'provider', 'resilience', 'steps', 'formulas',
])
const CTX_KW = new Set(['entity', 'workflow', 'integration', 'experience', 'use', 'description'])
const BODY_KW = new Set([
  'description', 'describes', 'defaults', 'variables', 'configurator', 'component',
  'channel', 'context', 'platform', 'deployment', 'policy', 'envelope',
])
const CATALOG_KW = new Set([
  'description', 'dimensions', 'blueprint', 'requirement', 'select',
])

const POLICY_RULES = new Set<string>([
  'no-sync-between-entities', 'db-per-service', 'no-shared-db-without-justification',
  'events-globally-unique', 'integration-isolates-externals', 'platform-no-business-deps',
  'every-service-classified', 'async-by-default', 'external-api-needs-contract',
  'workflow-owns-no-entity-data', 'experience-reads-only', 'no-cyclic-context-dependencies',
  'variable-within-declared-bounds', 'requirement-within-envelope', 'calls-must-flow-down',
])

export function parseArch(src: string): ArchDocument {
  const T = tokenize(src)
  let i = 0
  const errors: ParseError[] = []

  // ---- cursor primitives ----
  const peek = (): string | undefined => T[i]
  const next = (): string | undefined => T[i++]
  const isStr = (t: string | undefined): boolean => !!t && t[0] === '"'
  const unq = (t: string): string => t.slice(1, -1)
  const isNum = (t: string | undefined): boolean => !!t && /^[0-9]/.test(t)
  const isBool = (t: string | undefined): boolean => t === 'yes' || t === 'no'

  const err = (message: string): void => {
    errors.push({ message, token: peek(), index: i })
  }
  // Consume `t` if present; otherwise record an error but do not advance.
  const expect = (t: string): void => {
    if (peek() === t) i++
    else err(`expected '${t}' but got '${peek() ?? 'end'}'`)
  }
  const eat = (t: string): boolean => {
    if (peek() === t) {
      i++
      return true
    }
    return false
  }
  // Skip a brace-delimited block by matching braces. Assumes the next token
  // should be '{' (records an error if not, then bails without looping).
  const skipBlock = (): void => {
    if (!eat('{')) {
      err(`expected '{' to open block`)
      return
    }
    let d = 1
    while (peek() !== undefined && d > 0) {
      const t = next()
      if (t === '{') d++
      else if (t === '}') d--
    }
  }
  // Skip a simple statement: consume tokens until a stop-set keyword or a '}'.
  const skipStmt = (stop: Set<string>): void => {
    while (peek() !== undefined && peek() !== '}' && !stop.has(peek()!)) next()
  }

  // ---- value readers ----
  const readString = (): string | undefined => {
    if (isStr(peek())) return unq(next()!)
    return undefined
  }
  // Read an INT '..' INT range (tokenized as INT '.' '.' INT).
  const readRange = (): { min: number; max: number } => {
    const min = isNum(peek()) ? parseFloat(next()!) : 0
    eat('.')
    eat('.')
    const max = isNum(peek()) ? parseFloat(next()!) : 0
    return { min, max }
  }
  const readNames = (): string[] => {
    const a: string[] = []
    if (peek() === undefined || peek() === '}') return a
    a.push(next()!)
    while (eat(',')) {
      if (peek() !== undefined) a.push(next()!)
    }
    return a
  }
  // A ValueExpr: number literal | "=..." formula string | $ref.
  const readValueExpr = (): VarValue => {
    const t = peek()
    if (isNum(t)) return { lit: parseFloat(next()!) }
    if (isStr(t)) {
      const s = unq(next()!)
      const trimmed = s.trim()
      if (trimmed[0] === '=') return { formula: trimmed.slice(1).trim() }
      return { formula: trimmed }
    }
    if (t === '$') {
      next()
      return { ref: next() ?? '' }
    }
    // fallback: a bare identifier treated as a ref
    return { ref: next() ?? '' }
  }
  // Enabled clause value: keep the raw form (string incl '=' or number literal)
  // so isActive can evaluate it via evalFormula (which strips '=').
  const readEnabled = (): string | number => {
    const t = peek()
    if (isNum(t)) return parseFloat(next()!)
    if (isStr(t)) return unq(next()!)
    return next() ?? ''
  }

  // ---- service body ----
  const blankSvc = (name: string, kind: ServiceKind, ctx: string): Service => ({
    name,
    kind,
    context: ctx,
    emits: [],
    subscribes: [],
    calls: [],
    uses: [],
    steps: [],
  })

  const readCalls = (svc: Service): void => {
    while (true) {
      const to = next()
      if (to === undefined) break
      const call: SyncCall = { to }
      while (peek() === 'via' || peek() === 'for') {
        const q = next()
        const val = next()
        if (q === 'via') call.via = val
        else if (q === 'for' && (val === 'query' || val === 'command')) call.purpose = val
      }
      svc.calls.push(call)
      if (eat(',')) continue
      break
    }
  }

  const parsePersistence = (): Persistence => {
    const ownership = (next() as Persistence['ownership']) ?? 'embedded'
    const p: Persistence = { ownership }
    // optional store kind (a bare identifier that is not a known follow keyword)
    if (peek() !== undefined && !SVC_KW.has(peek()!) && peek() !== '}' && !isStr(peek()) && peek() !== 'named' && peek() !== 'because') {
      p.store = next()
    }
    if (eat('named')) p.named = next()
    if (eat('because')) p.because = readString()
    return p
  }

  const parseApi = (): ApiExposure => {
    const style = next() ?? 'none'
    const a: ApiExposure = { style }
    if (peek() === 'external' || peek() === 'internal') a.scope = next()
    if (eat('contract')) a.contract = readString()
    return a
  }

  const parseSteps = (svc: Service): void => {
    expect('{')
    let d = 1
    while (peek() !== undefined && d > 0) {
      if (peek() === '{') {
        d++
        next()
        continue
      }
      if (peek() === '}') {
        d--
        next()
        continue
      }
      if (peek() === 'step') {
        next()
        const step: Step = { name: next() ?? '' }
        while (peek() !== undefined && peek() !== 'step' && peek() !== '}') {
          const k = peek()
          if (k === 'invokes') {
            next()
            step.invokes = next()
          } else if (k === 'onEvent') {
            next()
            step.onEvent = next()
          } else if (k === 'compensation') {
            next()
            step.compensation = readString()
          } else if (k === 'enabled') {
            next()
            readEnabled()
          } else {
            next()
          }
        }
        svc.steps.push(step)
      } else {
        next()
      }
    }
  }

  const parseServiceBody = (svc: Service): void => {
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      const k = next()!
      switch (k) {
        case 'enabled':
          svc.enabled = readEnabled()
          break
        case 'aggregate':
          svc.aggregate = next()
          break
        case 'persistence':
          svc.persistence = parsePersistence()
          break
        case 'api':
          svc.api = parseApi()
          break
        case 'emits':
          svc.emits.push(...readNames())
          break
        case 'subscribes':
          svc.subscribes.push(...readNames())
          break
        case 'calls':
          readCalls(svc)
          break
        case 'uses':
          svc.uses.push(...readNames())
          break
        case 'capability':
          svc.capability = next()
          break
        case 'external':
          svc.external = readString()
          break
        case 'protocol':
          svc.protocol = next()
          break
        case 'client':
          svc.client = next()
          break
        case 'coordination':
          svc.coordination = next()
          break
        case 'provider':
          next() // recorded in grammar but not on the Service type
          break
        case 'process':
          readString()
          break
        case 'steps':
          parseSteps(svc)
          break
        case 'resilience':
        case 'formulas':
          skipBlock()
          break
        default:
          if (peek() === '{') skipBlock()
          else skipStmt(SVC_KW)
      }
    }
    eat('}')
  }

  // ---- component instance ----
  const parseComponentInstance = (ctx: string): ComponentInstance => {
    // 'use' already consumed by caller; expect 'component'
    eat('component')
    const ref = next() ?? ''
    const inst: ComponentInstance = { ref, context: ctx, args: {} }
    if (eat('as')) inst.alias = next()
    if (eat('with')) {
      expect('{')
      while (peek() !== undefined && peek() !== '}') {
        const param = next()!
        expect('=')
        inst.args[param] = readValueExpr()
      }
      eat('}')
    }
    if (eat('enabled')) inst.enabled = readEnabled()
    return inst
  }

  // ---- context ----
  const parseContext = (bp: Blueprint): void => {
    const ctx = next() ?? ''
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      const k = peek()!
      if (SERVICE_KINDS.has(k)) {
        const kind = next() as ServiceKind
        expect('service')
        const nm = next() ?? ''
        const svc = blankSvc(nm, kind, ctx)
        parseServiceBody(svc)
        bp.services.push(svc)
      } else if (k === 'use') {
        next()
        bp.componentInstances.push(parseComponentInstance(ctx))
      } else if (k === 'description') {
        next()
        readString()
      } else if (k === 'enabled') {
        next()
        readEnabled()
      } else {
        next()
        if (peek() === '{') skipBlock()
        else skipStmt(CTX_KW)
      }
    }
    eat('}')
  }

  // ---- variables ----
  const parseVariables = (into: Record<string, VarValue>): void => {
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      const nm = next()!
      expect('=')
      into[nm] = readValueExpr()
      if (eat('label')) readString()
    }
    eat('}')
  }

  // ---- configurator ----
  const parseConfigurator = (bp: Blueprint): void => {
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      if (peek() === 'knob') {
        next()
        const target = next() ?? ''
        const control = (next() as Knob['control']) ?? 'toggle'
        const kn: Knob = { target, control, label: target, options: [] }
        while (peek() !== undefined && peek() !== 'knob' && peek() !== '}') {
          const t = peek()!
          if (t === 'label') {
            next()
            kn.label = readString() ?? target
          } else if (t === 'min' || t === 'max' || t === 'step') {
            next()
            kn[t] = isNum(peek()) ? parseFloat(next()!) : undefined
          } else if (t === 'options') {
            next()
            expect('{')
            while (peek() !== undefined && peek() !== '}') {
              if (peek() === 'option') {
                next()
                const value = isNum(peek()) ? parseFloat(next()!) : 0
                expect('as')
                const label = readString() ?? String(value)
                kn.options!.push({ value, label })
              } else {
                next()
              }
            }
            eat('}')
          } else {
            next()
          }
        }
        bp.configurator.push(kn)
      } else {
        next()
      }
    }
    eat('}')
  }

  // ---- component definition ----
  const parseComponentDef = (): ComponentDef => {
    const name = next() ?? ''
    const def: ComponentDef = { name, params: [], variables: {}, services: [] }
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      const k = peek()!
      if (k === 'params') {
        next()
        expect('{')
        while (peek() !== undefined && peek() !== '}') {
          if (peek() === 'param') {
            next()
            const pname = next() ?? ''
            const param: ComponentDef['params'][number] = { name: pname }
            if (eat('default')) param.default = isNum(peek()) ? parseFloat(next()!) : undefined
            if (eat('label')) param.label = readString()
            def.params.push(param)
          } else {
            next()
          }
        }
        eat('}')
      } else if (k === 'variables') {
        next()
        parseVariables(def.variables)
      } else if (k === 'services') {
        next()
        expect('{')
        while (peek() !== undefined && peek() !== '}') {
          if (SERVICE_KINDS.has(peek()!)) {
            const kind = next() as ServiceKind
            expect('service')
            const nm = next() ?? ''
            const svc = blankSvc(nm, kind, def.name)
            parseServiceBody(svc)
            def.services.push(svc)
          } else {
            next()
          }
        }
        eat('}')
      } else if (SERVICE_KINDS.has(k)) {
        // services declared directly, without a wrapping `services { }`
        const kind = next() as ServiceKind
        expect('service')
        const nm = next() ?? ''
        const svc = blankSvc(nm, kind, def.name)
        parseServiceBody(svc)
        def.services.push(svc)
      } else {
        next()
        if (peek() === '{') skipBlock()
      }
    }
    eat('}')
    return def
  }

  // ---- channel ----
  const parseChannel = (bp: Blueprint): void => {
    const name = next() ?? ''
    const channel: Channel = { name, events: [] }
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      const t = peek()!
      if (t === 'domain' || t === 'integration' || t === 'command') {
        const category = next() as EventDecl['category']
        expect('event')
        const evName = next() ?? ''
        const ev: EventDecl = { name: evName, category }
        if (eat('schema')) ev.schema = readString()
        if (eat('enabled')) ev.enabled = String(readEnabled())
        channel.events.push(ev)
      } else if (t === 'transport') {
        next()
        channel.transport = next()
      } else if (t === 'delivery') {
        next()
        channel.delivery = next()
      } else {
        next()
      }
    }
    eat('}')
    bp.channels.push(channel)
  }

  // ---- deployment ----
  const parseDeployment = (bp: Blueprint): void => {
    const units: DeploymentUnit[] = []
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      const t = peek()!
      if (t === 'unit') {
        next()
        const service = next() ?? ''
        const unit: DeploymentUnit = { service }
        expect('{')
        while (peek() !== undefined && peek() !== '}') {
          const k = next()!
          if (k === 'replicas') {
            if (isNum(peek())) unit.replicas = parseFloat(next()!)
            else if (isStr(peek())) unit.replicas = unq(next()!)
            else unit.replicas = next()
          } else if (k === 'scaling') {
            unit.scaling = next()
          } else if (k === 'namespace') {
            unit.namespace = next()
          } else if (k === 'enabled') {
            readEnabled()
          }
        }
        eat('}')
        units.push(unit)
      } else if (t === 'target' || t === 'registry') {
        next()
        next()
      } else {
        next()
      }
    }
    eat('}')
    if (units.length > 0) bp.deployment = units
  }

  // ---- policy ----
  const parsePolicy = (bp: Blueprint): void => {
    const rule = next() ?? ''
    const severity = next()
    if (!POLICY_RULES.has(rule)) {
      err(`unknown policy rule '${rule}'`)
    }
    const policy: Policy = {
      rule: rule as PolicyRule,
      severity: (severity === 'warn' || severity === 'off' ? severity : 'error') as Policy['severity'],
    }
    if (eat('note')) policy.note = readString()
    bp.policies.push(policy)
  }

  // ---- envelope ----
  const parseEnvelope = (bp: Blueprint): void => {
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      if (peek() === 'covers') {
        next()
        const dimension = next() ?? ''
        let coverage: Coverage
        const op = next()
        if (op === 'in') {
          const { min, max } = readRange()
          coverage = { type: 'count', min, max }
        } else if (op === 'is') {
          coverage = { type: 'options', options: readNames() }
        } else if (op === 'flag') {
          coverage = { type: 'flag', value: next() === 'yes' }
        } else {
          coverage = { type: 'options', options: [] }
        }
        bp.envelope.push({ dimension, coverage } as Fit)
      } else {
        next()
      }
    }
    eat('}')
  }

  // ---- system / blueprint body (shared grammar) ----
  const parseBody = (bp: Blueprint): void => {
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      const k = next()!
      switch (k) {
        case 'description':
        case 'describes':
          bp.description = readString() ?? bp.description
          break
        case 'envelope':
          parseEnvelope(bp)
          break
        case 'variables':
          parseVariables(bp.variables)
          break
        case 'configurator':
          parseConfigurator(bp)
          break
        case 'component':
          bp.components.push(parseComponentDef())
          break
        case 'channel':
          parseChannel(bp)
          break
        case 'context':
          parseContext(bp)
          break
        case 'platform': {
          expect('service')
          const nm = next() ?? ''
          const svc = blankSvc(nm, 'platform', 'Platform')
          parseServiceBody(svc)
          bp.services.push(svc)
          break
        }
        case 'deployment':
          parseDeployment(bp)
          break
        case 'defaults':
          skipBlock()
          break
        case 'policy':
          parsePolicy(bp)
          break
        default:
          if (peek() === '{') skipBlock()
          else skipStmt(BODY_KW)
      }
    }
    eat('}')
  }

  const newBlueprint = (name: string): Blueprint => ({
    name,
    envelope: [],
    variables: {},
    configurator: [],
    components: [],
    channels: [],
    services: [],
    componentInstances: [],
    policies: [],
  })

  // ---- dimensions ----
  const parseDimensions = (cat: Catalog): void => {
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      if (peek() === 'dimension') {
        next()
        const name = next() ?? ''
        expect(':')
        const kind = (next() as Dimension['kind']) ?? 'flag'
        const dim: Dimension = { name, kind }
        if (eat('domain')) {
          if (eat('range')) {
            const { min, max } = readRange()
            dim.min = min
            dim.max = max
          } else if (peek() === '[') {
            next()
            const values: string[] = []
            while (peek() !== undefined && peek() !== ']') {
              if (peek() === ',') next()
              else values.push(next()!)
            }
            eat(']')
            dim.values = values
          }
        }
        if (eat('meaning')) dim.meaning = readString()
        cat.dimensions.push(dim)
      } else {
        next()
      }
    }
    eat('}')
  }

  // ---- requirement ----
  const parseRequirement = (cat: Catalog): void => {
    const name = next() ?? ''
    const req: Requirement = { name, needs: [] }
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      const k = peek()!
      if (k === 'description') {
        next()
        req.description = readString()
      } else if (k === 'needs') {
        next()
        const dimension = next() ?? ''
        const op = next()
        let value: NeedValue
        if (op === '=') {
          value = { count: isNum(peek()) ? parseFloat(next()!) : 0 }
        } else if (op === 'is') {
          value = { choice: next() ?? '' }
        } else if (op === 'includes') {
          value = { members: readNames() }
        } else if (op === 'flag') {
          value = { flag: next() === 'yes' }
        } else {
          value = { count: 0 }
        }
        req.needs.push({ dimension, value })
      } else {
        next()
      }
    }
    eat('}')
    cat.requirements.push(req)
  }

  // ---- selection ----
  const parseSelection = (cat: Catalog): void => {
    // 'select' already consumed
    eat('bestFit')
    expect('for')
    const requirement = next() ?? ''
    const sel: Selection = { requirement, candidates: [], overrides: [] }
    if (eat('from')) {
      sel.candidates.push(next()!)
      while (eat(',')) sel.candidates.push(next()!)
    }
    if (eat('customize')) {
      expect('{')
      while (peek() !== undefined && peek() !== '}') {
        if (peek() === 'set') {
          next()
          const variable = next() ?? ''
          expect('=')
          const t = peek()
          let value: number | string | boolean
          if (isNum(t)) value = parseFloat(next()!)
          else if (isBool(t)) value = next() === 'yes'
          else value = next() ?? ''
          sel.overrides.push({ variable, value })
        } else {
          next()
        }
      }
      eat('}')
    }
    cat.selections.push(sel)
  }

  // ---- catalog ----
  const parseCatalog = (): Catalog => {
    const name = next() ?? ''
    const cat: Catalog = { name, dimensions: [], blueprints: [], requirements: [], selections: [] }
    expect('{')
    while (peek() !== undefined && peek() !== '}') {
      const k = peek()!
      if (k === 'description') {
        next()
        readString()
      } else if (k === 'dimensions') {
        next()
        parseDimensions(cat)
      } else if (k === 'blueprint') {
        next()
        const bpName = next() ?? ''
        const bp = newBlueprint(bpName)
        parseBody(bp)
        cat.blueprints.push(bp)
      } else if (k === 'requirement') {
        next()
        parseRequirement(cat)
      } else if (k === 'select') {
        next()
        parseSelection(cat)
      } else {
        next()
        if (peek() === '{') skipBlock()
        else skipStmt(CATALOG_KW)
      }
    }
    eat('}')
    return cat
  }

  // ---- top-level dispatch ----
  // Scan to the first structural keyword.
  while (i < T.length && T[i] !== 'catalog' && T[i] !== 'system' && T[i] !== 'blueprint') i++
  if (i >= T.length) {
    return { root: 'system', name: '', blueprints: [], errors: [{ message: 'no system, blueprint, or catalog block found' }] }
  }

  const rootKw = next()! // catalog | system | blueprint

  if (rootKw === 'catalog') {
    const cat = parseCatalog()
    return { root: 'catalog', name: cat.name, catalog: cat, blueprints: cat.blueprints, errors }
  }

  // system | blueprint: a single body
  const name = next() ?? ''
  if (peek() === 'version') {
    next()
    next()
  }
  const bp = newBlueprint(name)
  parseBody(bp)
  return {
    root: rootKw === 'blueprint' ? 'blueprint' : 'system',
    name,
    blueprints: [bp],
    errors,
  }
}
