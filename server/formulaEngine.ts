import { FormulaDefinition, KpiDirection } from '../src/types/ebos';

/**
 * Sandboxed recursive-descent arithmetic expression parser & evaluator.
 * Strictly forbids eval(), Function(), or arbitrary code execution.
 * Supports +, -, *, /, parentheses, numeric literals, and alphanumeric variable names.
 */

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' }
  | { type: 'paren'; value: '(' | ')' };

export function tokenizeFormula(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = expr.trim();

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i];
        i++;
      }
      const val = Number(numStr);
      if (Number.isNaN(val)) {
        throw new Error(`Invalid numeric literal "${numStr}"`);
      }
      tokens.push({ type: 'number', value: val });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        ident += s[i];
        i++;
      }
      tokens.push({ type: 'ident', value: ident });
      continue;
    }
    throw new Error(`Unsupported character "${ch}" in formula expression`);
  }

  return tokens;
}

export function extractVariables(expr: string): string[] {
  const tokens = tokenizeFormula(expr);
  const vars = new Set<string>();
  for (const t of tokens) {
    if (t.type === 'ident') {
      vars.add(t.value);
    }
  }
  return Array.from(vars);
}

export function evaluateFormulaExpression(
  expr: string,
  variables: Record<string, number>,
  roundingDecimals = 2
): number {
  const tokens = tokenizeFormula(expr);
  let pos = 0;

  function peek(): Token | undefined {
    return tokens[pos];
  }

  function consume(): Token {
    return tokens[pos++];
  }

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      const t = peek();
      if (t && t.type === 'op' && (t.value === '+' || t.value === '-')) {
        consume();
        const right = parseTerm();
        left = t.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseFactor();
    while (true) {
      const t = peek();
      if (t && t.type === 'op' && (t.value === '*' || t.value === '/')) {
        consume();
        const right = parseFactor();
        if (t.value === '/') {
          if (right === 0) {
            throw new Error('Division by zero in formula calculation');
          }
          left = left / right;
        } else {
          left = left * right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parseFactor(): number {
    const t = peek();
    if (!t) {
      throw new Error('Unexpected end of formula expression');
    }
    if (t.type === 'op' && t.value === '-') {
      consume();
      return -parseFactor();
    }
    if (t.type === 'op' && t.value === '+') {
      consume();
      return parseFactor();
    }
    if (t.type === 'number') {
      consume();
      return t.value;
    }
    if (t.type === 'ident') {
      consume();
      if (!(t.value in variables)) {
        throw new Error(`Missing required variable "${t.value}"`);
      }
      const val = Number(variables[t.value]);
      if (!Number.isFinite(val)) {
        throw new Error(`Invalid numeric value for "${t.value}"`);
      }
      return val;
    }
    if (t.type === 'paren' && t.value === '(') {
      consume();
      const val = parseExpression();
      const close = consume();
      if (!close || close.type !== 'paren' || close.value !== ')') {
        throw new Error('Mismatched parentheses in formula expression');
      }
      return val;
    }
    throw new Error(`Unexpected token in formula expression`);
  }

  const raw = parseExpression();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens in formula expression');
  }
  const factor = Math.pow(10, roundingDecimals);
  return Math.round((raw + Number.EPSILON) * factor) / factor;
}

export function detectCircularDependency(formulas: FormulaDefinition[]): string[] {
  const map = new Map<string, string[]>();
  for (const f of formulas) {
    map.set(f.code, f.variables);
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const cycles: string[] = [];

  function dfs(code: string) {
    if (visiting.has(code)) {
      cycles.push(code);
      return;
    }
    if (visited.has(code)) return;
    visiting.add(code);
    const deps = map.get(code) ?? [];
    for (const dep of deps) {
      if (map.has(dep)) {
        dfs(dep);
      }
    }
    visiting.delete(code);
    visited.add(code);
  }

  for (const f of formulas) {
    dfs(f.code);
  }
  return cycles;
}

/**
 * Computes KPI Achievement % respecting KPI direction (Bagian VI §6.3 & Domain 14).
 * Never uses actual/target blindly for lower_is_better or within_range KPIs.
 */
export function computeKpiAchievement(params: {
  direction: KpiDirection;
  baseline: number;
  target: number;
  targetMax?: number;
  actual: number;
  thresholdWarning: number;
  thresholdCritical: number;
}): { achievementPct: number; status: 'On Track' | 'Warning' | 'Critical' } {
  const { direction, target, targetMax, actual, thresholdWarning, thresholdCritical } = params;
  let achievementPct = 0;

  if (direction === 'higher_is_better') {
    achievementPct = target === 0 ? 100 : Math.min(150, Math.max(0, (actual / target) * 100));
    const status =
      actual >= target
        ? 'On Track'
        : actual >= thresholdWarning
        ? 'Warning'
        : 'Critical';
    return { achievementPct: Math.round(achievementPct * 10) / 10, status };
  }

  if (direction === 'lower_is_better') {
    if (actual <= target) {
      achievementPct = 100;
    } else if (actual <= 0 || target <= 0) {
      achievementPct = Math.max(0, 100 - Math.abs(actual - target) * 10);
    } else {
      achievementPct = Math.max(0, Math.min(100, (target / actual) * 100));
    }
    const status =
      actual <= target
        ? 'On Track'
        : actual <= thresholdWarning
        ? 'Warning'
        : 'Critical';
    return { achievementPct: Math.round(achievementPct * 10) / 10, status };
  }

  if (direction === 'within_range') {
    const upper = targetMax ?? target * 1.1;
    if (actual >= target && actual <= upper) {
      return { achievementPct: 100, status: 'On Track' };
    }
    const mid = (target + upper) / 2;
    const dist = actual < target ? target - actual : actual - upper;
    const pct = Math.max(0, 100 - (dist / Math.max(1, mid)) * 100);
    const status = dist <= Math.abs(thresholdWarning - target) ? 'Warning' : 'Critical';
    return { achievementPct: Math.round(pct * 10) / 10, status };
  }

  // binary_milestone or qualitative
  achievementPct = target === 0 ? (actual > 0 ? 100 : 0) : Math.min(100, Math.max(0, (actual / target) * 100));
  const status =
    actual >= target ? 'On Track' : actual >= thresholdCritical ? 'Warning' : 'Critical';
  return { achievementPct: Math.round(achievementPct * 10) / 10, status };
}
