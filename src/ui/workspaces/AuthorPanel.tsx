import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../state/store'
import { parseArch } from '../../core/parser'
import { parseFunctional } from '../../core/functional/parser'
import { validateFunctional } from '../../core/functional/validate'
import { parseConfiguration } from '../../app/application'
import type { ParseError } from '../../core/types'
import type { FuncFinding } from '../../core/functional/types'
import { MonacoArch } from '../components/MonacoArch'
import { FileBar } from '../components/FileBar'

export type AuthorLayer = 'architecture' | 'functional' | 'config'

interface ParseOutcome {
  found: boolean
  errors: ParseError[]
  status: { name: string; count: number; unit: string } | null
  findings: FuncFinding[]
}

function parseArchSource(src: string): ParseOutcome {
  const doc = parseArch(src)
  const found = doc.blueprints.length > 0
  return {
    found,
    errors: doc.errors,
    status: found ? { name: doc.name, count: doc.blueprints[0].services.length, unit: 'services' } : null,
    findings: [],
  }
}

function parseFuncSource(src: string): ParseOutcome {
  const doc = parseFunctional(src)
  const found = doc.personas.length > 0 || doc.name !== ''
  return {
    found,
    errors: doc.errors,
    status: found ? { name: doc.name, count: doc.personas.length, unit: 'personas' } : null,
    findings: validateFunctional(doc),
  }
}

function parseConfigSource(src: string): ParseOutcome {
  const cfg = parseConfiguration(src)
  const found = cfg.configurator.length > 0 || Object.keys(cfg.variables).length > 0 || src.trim() === ''
  return {
    found,
    errors: [],
    status: {
      name: 'configuration',
      count: cfg.configurator.length,
      unit: cfg.configurator.length === 1 ? 'knob' : 'knobs',
    },
    findings: [],
  }
}

interface LayerConfig {
  source: string
  commit: (src: string) => void
  language: 'arch' | 'func'
  fileName: string
  parse: (src: string) => ParseOutcome
  fatalMessage: string
}

// A DSL editor for one layer of the application. The shell's layer tabs choose
// which layer; this component edits that layer's source and re-flows the
// downstream views on a debounce, keeping the last good model on a fatal parse.
export function AuthorPanel({ layer }: { layer: AuthorLayer }) {
  const archSource = useStore((s) => s.source)
  const setArchSource = useStore((s) => s.setSource)
  const funcSource = useStore((s) => s.funcSource)
  const setFuncSource = useStore((s) => s.setFuncSource)
  const configSource = useStore((s) => s.configSource)
  const setConfigSource = useStore((s) => s.setConfigSource)

  const cfg: LayerConfig =
    layer === 'architecture'
      ? {
          source: archSource,
          commit: setArchSource,
          language: 'arch',
          fileName: 'model.arch',
          parse: parseArchSource,
          fatalMessage: 'Cannot parse: no system, blueprint, or catalog found',
        }
      : layer === 'functional'
        ? {
            source: funcSource,
            commit: setFuncSource,
            language: 'func',
            fileName: 'model.func',
            parse: parseFuncSource,
            fatalMessage: 'Cannot parse: no functional block found',
          }
        : {
            source: configSource,
            commit: setConfigSource,
            language: 'arch',
            fileName: 'app.config',
            parse: parseConfigSource,
            fatalMessage: 'Cannot parse configuration',
          }

  const { source, commit } = cfg

  const [draft, setDraft] = useState(source)
  const [errors, setErrors] = useState<ParseError[]>([])
  const [findings, setFindings] = useState<FuncFinding[]>([])
  const [status, setStatus] = useState<ParseOutcome['status']>(null)
  const committedRef = useRef(source)

  useEffect(() => {
    if (source !== committedRef.current) {
      committedRef.current = source
      setDraft(source)
    }
  }, [source])

  useEffect(() => {
    const t = setTimeout(() => {
      const out = cfg.parse(draft)
      setErrors(out.errors)
      setFindings(out.findings)
      setStatus(out.status)
      if (out.found) {
        committedRef.current = draft
        if (draft !== source) commit(draft)
      }
    }, 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, layer, source, commit])

  const fatal = status === null
  const errorFindings = findings.filter((f) => f.severity === 'error')
  const warnFindings = findings.filter((f) => f.severity === 'warn')

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-3 border-b border-studio-border bg-studio-panel px-3">
        <FileBar getText={() => draft} onLoad={setDraft} fileName={cfg.fileName} />
        <div className="ml-auto text-xs">
          {status && (
            <span className="text-studio-good" data-testid="parse-status">
              Parsed {status.name}: {status.count} {status.unit}
            </span>
          )}
          {fatal && (
            <span className="text-studio-bad" data-testid="parse-status">
              {cfg.fatalMessage}
            </span>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <MonacoArch value={draft} onChange={setDraft} errors={errors} language={cfg.language} />
      </div>

      {(errors.length > 0 || findings.length > 0) && (
        <div className="max-h-44 shrink-0 overflow-auto border-t border-studio-border bg-studio-panel p-2">
          {errors.length > 0 && (
            <>
              <div className="mb-1 text-[11px] font-semibold text-studio-bad">
                {errors.length} parse issue(s)
              </div>
              <ul className="mb-2 flex flex-col gap-0.5 text-[11px] text-studio-muted">
                {errors.map((e, i) => (
                  <li key={i}>
                    {e.message}
                    {e.token && <span className="text-studio-warn"> · near “{e.token}”</span>}
                  </li>
                ))}
              </ul>
            </>
          )}
          {findings.length > 0 && (
            <>
              <div className="mb-1 text-[11px] font-semibold text-studio-ink">
                {errorFindings.length} error(s), {warnFindings.length} warning(s)
              </div>
              <ul className="flex flex-col gap-0.5 text-[11px]">
                {findings.map((f, i) => (
                  <li key={i} className={f.severity === 'error' ? 'text-studio-bad' : 'text-studio-warn'}>
                    {f.rule}: {f.message}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
