import { useEffect, useRef } from 'react'
import Editor, { loader, type Monaco } from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import type { editor } from 'monaco-editor'
import type { ParseError } from '../../core/types'

// Bundle Monaco from the local package instead of a CDN (works offline).
loader.config({ monaco })

const KEYWORDS = [
  'system', 'blueprint', 'catalog', 'version', 'description', 'describes',
  'defaults', 'variables', 'configurator', 'component', 'channel', 'context',
  'platform', 'service', 'deployment', 'policy', 'envelope', 'dimensions',
  'dimension', 'requirement', 'needs', 'select', 'bestFit', 'for', 'from',
  'customize', 'set', 'covers', 'in', 'is', 'flag', 'range', 'domain',
  'meaning', 'knob', 'label', 'min', 'max', 'step', 'options', 'option', 'as',
  'param', 'params', 'use', 'with', 'enabled', 'transport', 'delivery', 'event',
  'schema', 'emits', 'subscribes', 'calls', 'via', 'uses', 'capability',
  'provider', 'api', 'persistence', 'aggregate', 'coordination', 'process',
  'steps', 'step', 'invokes', 'onEvent', 'compensation', 'external', 'protocol',
  'client', 'resilience', 'unit', 'replicas', 'scaling', 'namespace', 'target',
  'registry', 'because', 'named', 'contract', 'note', 'yes', 'no',
]
const KINDS = ['entity', 'workflow', 'integration', 'experience']

// Functional (.func) language vocabulary.
const FUNC_KEYWORDS = [
  'functional', 'for', 'description', 'cite', 'realizedBy', 'service', 'event',
  'context', 'capability',
]
const FUNC_LEVELS = ['persona', 'outcome', 'scenario', 'step', 'action']

let registered = false
function registerArchLanguage(m: Monaco): void {
  if (registered) return
  registered = true

  // ---- .func language ----
  m.languages.register({ id: 'func' })
  m.languages.setMonarchTokensProvider('func', {
    keywords: FUNC_KEYWORDS,
    levels: FUNC_LEVELS,
    tokenizer: {
      root: [
        [/\/\/.*$/, 'comment'],
        [/\/\*/, 'comment', '@comment'],
        [/"[^"]*"/, 'string'],
        [
          /[a-zA-Z_][\w-]*/,
          { cases: { '@levels': 'type', '@keywords': 'keyword', '@default': 'identifier' } },
        ],
        [/[{}[\]]/, '@brackets'],
        [/[=.,:$]/, 'delimiter'],
      ],
      comment: [
        [/[^/*]+/, 'comment'],
        [/\*\//, 'comment', '@pop'],
        [/[/*]/, 'comment'],
      ],
    },
  })

  // ---- .arch language ----
  m.languages.register({ id: 'arch' })
  m.languages.setMonarchTokensProvider('arch', {
    keywords: KEYWORDS,
    kinds: KINDS,
    tokenizer: {
      root: [
        [/\/\/.*$/, 'comment'],
        [/\/\*/, 'comment', '@comment'],
        [/"[^"]*"/, 'string'],
        [/\b\d+(?:\.\d+)?\b/, 'number'],
        [
          /[a-zA-Z_][\w-]*/,
          {
            cases: {
              '@kinds': 'type',
              '@keywords': 'keyword',
              '@default': 'identifier',
            },
          },
        ],
        [/[{}[\]]/, '@brackets'],
        [/[=.,:$]/, 'delimiter'],
      ],
      comment: [
        [/[^/*]+/, 'comment'],
        [/\*\//, 'comment', '@pop'],
        [/[/*]/, 'comment'],
      ],
    },
  })
  m.editor.defineTheme('stratum-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: '5ad1c4' },
      { token: 'type', foreground: '4c8dff', fontStyle: 'bold' },
      { token: 'string', foreground: 'f0a15a' },
      { token: 'number', foreground: 'b98cff' },
      { token: 'comment', foreground: '5b657a', fontStyle: 'italic' },
    ],
    colors: {
      'editor.background': '#12161d',
      'editor.foreground': '#e7ecf3',
    },
  })
}

// Best-effort marker placement: the lexer drops positions, so locate each
// offending token in the source text to anchor a squiggle.
function toMarkers(source: string, errors: ParseError[]): editor.IMarkerData[] {
  const markers: editor.IMarkerData[] = []
  let searchFrom = 0
  for (const e of errors) {
    let line = 1
    let col = 1
    let endCol = 2
    if (e.token) {
      const at = source.indexOf(e.token, searchFrom)
      const idx = at >= 0 ? at : source.indexOf(e.token)
      if (idx >= 0) {
        searchFrom = idx + e.token.length
        const before = source.slice(0, idx)
        line = before.split('\n').length
        col = idx - before.lastIndexOf('\n')
        endCol = col + e.token.length
      }
    }
    markers.push({
      severity: monaco.MarkerSeverity.Error,
      message: e.message,
      startLineNumber: line,
      startColumn: col,
      endLineNumber: line,
      endColumn: endCol,
    })
  }
  return markers
}

interface Props {
  value: string
  onChange: (value: string) => void
  errors: ParseError[]
  language?: 'arch' | 'func'
}

export function MonacoArch({ value, onChange, errors, language = 'arch' }: Props) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const monacoRef = useRef<Monaco | null>(null)

  useEffect(() => {
    const ed = editorRef.current
    const m = monacoRef.current
    if (!ed || !m) return
    const model = ed.getModel()
    if (!model) return
    m.editor.setModelMarkers(model, language, toMarkers(value, errors))
  }, [value, errors, language])

  return (
    <Editor
      language={language}
      theme="stratum-dark"
      value={value}
      onChange={(v) => onChange(v ?? '')}
      beforeMount={registerArchLanguage}
      onMount={(ed, m) => {
        editorRef.current = ed
        monacoRef.current = m
        m.editor.setModelMarkers(ed.getModel()!, language, toMarkers(value, errors))
      }}
      options={{
        fontSize: 13,
        fontFamily: "ui-monospace, 'Cascadia Code', Consolas, monospace",
        minimap: { enabled: false },
        automaticLayout: true,
        wordWrap: 'off',
        scrollBeyondLastLine: false,
        tabSize: 4,
        renderWhitespace: 'none',
      }}
    />
  )
}
