// Branch-free arithmetic evaluator for the Wadi/Stratum formula language.
// Ported verbatim from the prototype (`evalExpr`/`evalFormula`).
//
// Supports + - * /, unary minus, parentheses, numeric literals, identifiers
// resolved from `scope`, and the pure functions min, max, clamp, round, floor,
// ceil, abs. A leading '=' is stripped. Unknown identifiers resolve to 0.
// The evaluator is total: it never throws. There is no control flow.

const EXPR_RE = /[0-9]+(?:\.[0-9]+)?|[A-Za-z_][A-Za-z0-9_]*|[()+\-*/,]/g

export function evalExpr(src: string, scope: Record<string, number>): number {
  const ts = String(src).match(EXPR_RE) ?? []
  let p = 0
  const pk = (): string | undefined => ts[p]
  const nx = (): string | undefined => ts[p++]

  // E := T (('+'|'-') T)*
  function E(): number {
    let v = T()
    while (pk() === '+' || pk() === '-') {
      const o = nx()
      const r = T()
      v = o === '+' ? v + r : v - r
    }
    return v
  }
  // T := F (('*'|'/') F)*
  function T(): number {
    let v = F()
    while (pk() === '*' || pk() === '/') {
      const o = nx()
      const r = F()
      v = o === '*' ? v * r : v / r
    }
    return v
  }
  // F := '-' F | '(' E ')' | number | ident ['(' args ')']
  function F(): number {
    const t = pk()
    if (t === '-') {
      nx()
      return -F()
    }
    if (t === '(') {
      nx()
      const v = E()
      if (pk() === ')') nx()
      return v
    }
    if (t !== undefined && /^[0-9]/.test(t)) {
      nx()
      return parseFloat(t)
    }
    if (t !== undefined && /^[A-Za-z_]/.test(t)) {
      nx()
      if (pk() === '(') {
        nx()
        const a: number[] = []
        if (pk() !== ')') {
          a.push(E())
          while (pk() === ',') {
            nx()
            a.push(E())
          }
        }
        if (pk() === ')') nx()
        return fn(t, a)
      }
      return t in scope ? scope[t] : 0
    }
    nx()
    return 0
  }
  function fn(f: string, a: number[]): number {
    switch (f) {
      case 'min':
        return Math.min(...a)
      case 'max':
        return Math.max(...a)
      case 'clamp':
        return Math.min(a[2], Math.max(a[1], a[0]))
      case 'round':
        return Math.round(a[0])
      case 'floor':
        return Math.floor(a[0])
      case 'ceil':
        return Math.ceil(a[0])
      case 'abs':
        return Math.abs(a[0])
      default:
        return 0
    }
  }
  return E()
}

// Strip a leading '=' and evaluate. Accepts number | string inputs.
export function evalFormula(
  v: string | number,
  scope: Record<string, number>,
): number {
  let s = String(v).trim()
  if (s[0] === '=') s = s.slice(1)
  return evalExpr(s, scope)
}
