import { FormulaDefinition, KpiDirection } from '../src/types/ebos';

/**
 * Sandboxed recursive-descent arithmetic, conditional, aggregation & time-lookup expression parser & evaluator.
 * Strictly forbids eval(), Function(), or arbitrary code execution.
 * Supports +, -, *, /, >, <, >=, <=, ==, !=, parentheses, commas, numeric literals,
 * alphanumeric variable names, and whitelisted functions:
 * IF(cond, a, b), MIN(...), MAX(...), SUM(...), AVG(...), ABS(x), ROUND(x, d), CLAMP(x, lo, hi),
 * LAG(code, offset), PREV(code), LOOKUP(code).
 */

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '>' | '<' | '>=' | '<=' | '==' | '!=' }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma' };

const ALLOWED_FUNCTIONS = new Set([
  'IF',
  'MIN',
  'MAX',
  'SUM',
  'AVG',
  'ABS',
  'ROUND',
  'CLAMP',
  'LAG',
  'PREV',
  'LOOKUP',
]);

export interface FormulaEvalOptions {
  timeSeriesLookup?: (driverCode: string, offset: number) => number;
  scalarLookup?: (driverCode: string) => number;
}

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
    const twoChar = s.slice(i, i + 2);
    if (twoChar === '>=' || twoChar === '<=' || twoChar === '==' || twoChar === '!=') {
      tokens.push({ type: 'op', value: twoChar });
      i += 2;
      continue;
    }
    if (ch === '>' || ch === '<' || ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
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
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'ident') {
      const next = tokens[i + 1];
      const upper = t.value.toUpperCase();
      if (next && next.type === 'paren' && next.value === '(' && ALLOWED_FUNCTIONS.has(upper)) {
        continue;
      }
      vars.add(t.value);
    }
  }
  return Array.from(vars);
}

export function evaluateFormulaExpression(
  expr: string,
  variables: Record<string, number>,
  roundingDecimals = 2,
  options?: FormulaEvalOptions
): number {
  const tokens = tokenizeFormula(expr);
  if (tokens.length === 0) {
    throw new Error('Formula expression cannot be empty');
  }
  let pos = 0;

  function peek(): Token | undefined {
    return tokens[pos];
  }

  function consume(): Token {
    return tokens[pos++];
  }

  function parseComparison(): number {
    let left = parseExpression();
    while (true) {
      const t = peek();
      if (
        t &&
        t.type === 'op' &&
        (t.value === '>' || t.value === '<' || t.value === '>=' || t.value === '<=' || t.value === '==' || t.value === '!=')
      ) {
        consume();
        const right = parseExpression();
        if (t.value === '>') left = left > right ? 1 : 0;
        else if (t.value === '<') left = left < right ? 1 : 0;
        else if (t.value === '>=') left = left >= right ? 1 : 0;
        else if (t.value === '<=') left = left <= right ? 1 : 0;
        else if (t.value === '==') left = Math.abs(left - right) < 1e-9 ? 1 : 0;
        else left = Math.abs(left - right) >= 1e-9 ? 1 : 0;
      } else {
        break;
      }
    }
    return left;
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

  function parseCallArgsRaw(): { startIdx: number; values: number[]; firstIdent?: string } {
    const open = consume();
    if (!open || open.type !== 'paren' || open.value !== '(') {
      throw new Error('Expected "(" after function name');
    }
    const startIdx = pos;
    const values: number[] = [];
    let firstIdent: string | undefined;

    if (peek()?.type === 'paren' && (peek() as { type: 'paren'; value: string }).value === ')') {
      consume();
      return { startIdx, values };
    }

    while (true) {
      const argTok = peek();
      if (values.length === 0 && argTok?.type === 'ident') {
        firstIdent = argTok.value;
      }
      values.push(parseComparison());
      const next = peek();
      if (next && next.type === 'comma') {
        consume();
        continue;
      }
      if (next && next.type === 'paren' && next.value === ')') {
        consume();
        break;
      }
      throw new Error('Expected "," or ")" in function arguments');
    }
    return { startIdx, values, firstIdent };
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
      const next = tokens[pos + 1];
      const upper = t.value.toUpperCase();
      if (next && next.type === 'paren' && next.value === '(') {
        if (!ALLOWED_FUNCTIONS.has(upper)) {
          throw new Error(`Unsupported or restricted function "${t.value}"`);
        }
        consume(); // consume function ident
        // Special handling for time-lookup functions (LAG, PREV, LOOKUP) so first arg refers to driver code safely
        if (upper === 'LAG' || upper === 'PREV' || upper === 'LOOKUP') {
          const open = consume();
          if (!open || open.type !== 'paren' || open.value !== '(') {
            throw new Error(`Expected "(" for ${upper}`);
          }
          const targetTok = consume();
          if (!targetTok || targetTok.type !== 'ident') {
            throw new Error(`${upper}() expects a driver identifier as its first argument`);
          }
          let offset = upper === 'PREV' ? 1 : 0;
          if (peek()?.type === 'comma') {
            consume();
            offset = Math.round(parseComparison());
          }
          const close = consume();
          if (!close || close.type !== 'paren' || close.value !== ')') {
            throw new Error(`Expected ")" after ${upper}() arguments`);
          }
          if (upper === 'LOOKUP') {
            if (options?.scalarLookup) return options.scalarLookup(targetTok.value);
            if (targetTok.value in variables) return Number(variables[targetTok.value]);
            throw new Error(`LOOKUP target "${targetTok.value}" not found`);
          }
          if (options?.timeSeriesLookup) {
            return options.timeSeriesLookup(targetTok.value, Math.max(1, offset || 1));
          }
          if (targetTok.value in variables) {
            return Number(variables[targetTok.value]);
          }
          throw new Error(`Time-series reference "${targetTok.value}" missing`);
        }

        const { values } = parseCallArgsRaw();
        if (upper === 'IF') {
          if (values.length !== 3) throw new Error('IF(condition, trueValue, falseValue) requires 3 arguments');
          return values[0] !== 0 ? values[1] : values[2];
        }
        if (upper === 'MIN') {
          if (values.length === 0) throw new Error('MIN() requires at least 1 argument');
          return Math.min(...values);
        }
        if (upper === 'MAX') {
          if (values.length === 0) throw new Error('MAX() requires at least 1 argument');
          return Math.max(...values);
        }
        if (upper === 'SUM') {
          return values.reduce((a, b) => a + b, 0);
        }
        if (upper === 'AVG') {
          if (values.length === 0) throw new Error('AVG() requires at least 1 argument');
          return values.reduce((a, b) => a + b, 0) / values.length;
        }
        if (upper === 'ABS') {
          if (values.length !== 1) throw new Error('ABS(x) requires 1 argument');
          return Math.abs(values[0]);
        }
        if (upper === 'ROUND') {
          if (values.length < 1 || values.length > 2) throw new Error('ROUND(x, decimals?) expects 1 or 2 arguments');
          const d = Math.max(0, Math.min(6, Math.round(values[1] ?? 0)));
          const f = Math.pow(10, d);
          return Math.round((values[0] + Number.EPSILON) * f) / f;
        }
        if (upper === 'CLAMP') {
          if (values.length !== 3) throw new Error('CLAMP(x, min, max) requires 3 arguments');
          return Math.max(values[1], Math.min(values[2], values[0]));
        }
      }

      consume();
      if (!(t.value in variables)) {
        if (options?.scalarLookup) {
          return options.scalarLookup(t.value);
        }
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
      const val = parseComparison();
      const close = consume();
      if (!close || close.type !== 'paren' || close.value !== ')') {
        throw new Error('Mismatched parentheses in formula expression');
      }
      return val;
    }
    throw new Error(`Unexpected token in formula expression`);
  }

  const raw = parseComparison();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens in formula expression');
  }
  const factor = Math.pow(10, roundingDecimals);
  return Math.round((raw + Number.EPSILON) * factor) / factor;
}

export function detectDriverCircularDependency(edges: Record<string, string[]>): string[] {
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const cycles: string[] = [];

  function dfs(code: string) {
    if (visiting.has(code)) {
      if (!cycles.includes(code)) cycles.push(code);
      return;
    }
    if (visited.has(code)) return;
    visiting.add(code);
    for (const dep of edges[code] || []) {
      if (dep in edges) {
        dfs(dep);
      }
    }
    visiting.delete(code);
    visited.add(code);
  }

  for (const key of Object.keys(edges)) {
    dfs(key);
  }
  return cycles;
}

export function detectCircularDependency(formulas: FormulaDefinition[]): string[] {
  const map: Record<string, string[]> = {};
  for (const f of formulas) {
    map[f.code] = f.variables;
  }
  return detectDriverCircularDependency(map);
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
