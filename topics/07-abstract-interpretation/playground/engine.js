const NEG = 1;
const ZERO = 2;
const POS = 4;
const ANY = 7;

function signFromAtoms(mask) {
  return mask === 0 || mask === NEG || mask === ZERO || mask === POS ? mask : ANY;
}

function signOf(n) {
  return n < 0 ? NEG : n === 0 ? ZERO : POS;
}

function atomsOf(a) {
  return [NEG, ZERO, POS].filter(x => (a & x) !== 0);
}

function flipSign(x) {
  return x === NEG ? POS : x === POS ? NEG : ZERO;
}

function addAtoms(x, y) {
  if (x === ZERO) return y;
  if (y === ZERO || x === y) return x;
  return ANY;
}

function mulAtoms(x, y) {
  if (x === ZERO || y === ZERO) return ZERO;
  return x === y ? POS : NEG;
}

function atomResult(op, x, y) {
  if (op === "+") return addAtoms(x, y);
  if (op === "-") return addAtoms(x, flipSign(y));
  return mulAtoms(x, y);
}

function rank(x) {
  return x === NEG ? -1 : x === ZERO ? 0 : 1;
}

function possible(op, x, y) {
  if (op === "<") return rank(x) < rank(y) || (x === y && x !== ZERO);
  if (op === "<=") return rank(x) <= rank(y);
  if (op === ">") return possible("<", y, x);
  if (op === ">=") return rank(x) >= rank(y);
  if (op === "==") return x === y;
  return !(x === ZERO && y === ZERO);
}

const signs = {
  name: "signs",
  bottom: 0,
  top: ANY,
  constant: signOf,
  operation(op, a, b) {
    let result = 0;
    for (const x of atomsOf(a)) for (const y of atomsOf(b)) result |= atomResult(op, x, y);
    return signFromAtoms(result);
  },
  restrict(op, a, b) {
    let result = 0;
    for (const x of atomsOf(a)) if (atomsOf(b).some(y => possible(op, x, y))) result |= x;
    return signFromAtoms(result);
  },
  lub: (a, b) => signFromAtoms(a | b),
  glb: (a, b) => signFromAtoms(a & b),
  leq: (a, b) => (a & ~b) === 0,
  widen: (a, b) => signFromAtoms(a | b),
  narrow: (a, b) => signFromAtoms(a & b),
  contains: (a, n) => (a & signOf(n)) !== 0,
  equal: (a, b) => a === b,
  fromRange(low, high) {
    if (low > high) return 0;
    let result = 0;
    if (low < 0) result |= NEG;
    if (low <= 0 && high >= 0) result |= ZERO;
    if (high > 0) result |= POS;
    return signFromAtoms(result);
  },
  show: a => ({ 0: "⊥", 1: "−", 2: "0", 4: "+", 7: "⊤" })[a],
};

function makeInterval(low, high) {
  return low <= high ? { low, high } : null;
}

function mulBound(a, b) {
  return a === 0 || b === 0 ? 0 : a * b;
}

function showBound(b) {
  if (b === Infinity) return "+∞";
  if (b === -Infinity) return "−∞";
  return b < 0 ? "−" + -b : String(b);
}

const intervals = {
  name: "intervals",
  bottom: null,
  top: { low: -Infinity, high: Infinity },
  constant: n => ({ low: n, high: n }),
  operation(op, a, b) {
    if (!a || !b) return null;
    if (op === "+") return { low: a.low + b.low, high: a.high + b.high };
    if (op === "-") return { low: a.low - b.high, high: a.high - b.low };
    const products = [mulBound(a.low, b.low), mulBound(a.low, b.high), mulBound(a.high, b.low), mulBound(a.high, b.high)];
    return { low: Math.min(...products), high: Math.max(...products) };
  },
  restrict(op, a, b) {
    if (!a || !b) return null;
    if (op === "<") return intervals.glb(a, { low: -Infinity, high: b.high - 1 });
    if (op === "<=") return intervals.glb(a, { low: -Infinity, high: b.high });
    if (op === ">") return intervals.glb(a, { low: b.low + 1, high: Infinity });
    if (op === ">=") return intervals.glb(a, { low: b.low, high: Infinity });
    if (op === "==") return intervals.glb(a, b);
    if (b.low !== b.high) return a;
    let low = a.low;
    let high = a.high;
    if (low === b.low) low += 1;
    if (high === b.low) high -= 1;
    return makeInterval(low, high);
  },
  lub(a, b) {
    if (!a) return b;
    if (!b) return a;
    return { low: Math.min(a.low, b.low), high: Math.max(a.high, b.high) };
  },
  glb(a, b) {
    if (!a || !b) return null;
    return makeInterval(Math.max(a.low, b.low), Math.min(a.high, b.high));
  },
  leq(a, b) {
    if (!a) return true;
    if (!b) return false;
    return b.low <= a.low && a.high <= b.high;
  },
  widen(a, b) {
    if (!a) return b;
    if (!b) return a;
    return { low: b.low < a.low ? -Infinity : a.low, high: b.high > a.high ? Infinity : a.high };
  },
  narrow(a, b) {
    if (!a || !b) return null;
    return { low: a.low === -Infinity ? b.low : a.low, high: a.high === Infinity ? b.high : a.high };
  },
  contains: (a, n) => a !== null && a.low <= n && n <= a.high,
  equal(a, b) {
    if (!a || !b) return a === b;
    return a.low === b.low && a.high === b.high;
  },
  fromRange: (low, high) => makeInterval(low, high),
  show: a => (a ? "[" + showBound(a.low) + ", " + showBound(a.high) + "]" : "⊥"),
};

const domains = { signs, intervals };

const KEYWORDS = new Set(["if", "then", "else", "while", "do", "skip", "assert", "true", "false", "not", "and"]);
const SYMBOLS = [":=", "<=", ">=", "==", "!=", "<", ">", "+", "-", "*", "(", ")", "{", "}", ";"];

function tokenize(source) {
  const tokens = [];
  let i = 0;
  let line = 1;
  while (i < source.length) {
    const ch = source[i];
    if (ch === "\n") { line += 1; i += 1; continue; }
    if (/\s/.test(ch)) { i += 1; continue; }
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < source.length && /[0-9]/.test(source[j])) j += 1;
      tokens.push({ kind: "num", text: source.slice(i, j), line });
      i = j;
      continue;
    }
    if (/[a-z]/.test(ch)) {
      let j = i;
      while (j < source.length && /[a-z0-9]/.test(source[j])) j += 1;
      const word = source.slice(i, j);
      tokens.push({ kind: KEYWORDS.has(word) ? word : "name", text: word, line });
      i = j;
      continue;
    }
    const symbol = SYMBOLS.find(s => source.startsWith(s, i));
    if (!symbol) throw new Error("Unexpected character '" + ch + "' on line " + line);
    tokens.push({ kind: symbol, text: symbol, line });
    i += symbol.length;
  }
  tokens.push({ kind: "end", text: "end of program", line });
  return tokens;
}

function parse(source) {
  const tokens = tokenize(source);
  let pos = 0;
  let counter = 0;

  const peek = () => tokens[pos];
  const next = () => tokens[pos++];
  const accept = kind => {
    if (peek().kind === kind) { pos += 1; return true; }
    return false;
  };
  const expect = kind => {
    const token = next();
    if (token.kind !== kind) throw new Error("Expected '" + kind + "' but found '" + token.text + "' on line " + token.line);
    return token;
  };
  const newId = () => "s" + (counter += 1);

  function command() {
    const items = [statement()];
    while (accept(";")) {
      if (peek().kind === "}" || peek().kind === "end") break;
      items.push(statement());
    }
    return items.length === 1 ? items[0] : { type: "seq", items };
  }

  function block() {
    expect("{");
    if (accept("}")) return { type: "skip", id: newId() };
    const body = command();
    expect("}");
    return body;
  }

  function statement() {
    const token = peek();
    if (token.kind === "name") {
      next();
      expect(":=");
      return { type: "assign", name: token.text, expr: expression(), id: newId() };
    }
    if (accept("skip")) return { type: "skip", id: newId() };
    if (accept("assert")) return { type: "assert", cond: condition(), id: newId() };
    if (accept("if")) {
      const id = newId();
      const cond = condition();
      expect("then");
      const thenPart = block();
      const elsePart = accept("else") ? block() : { type: "skip", id: newId() };
      return { type: "if", cond, then: thenPart, else: elsePart, id, endId: id + "end" };
    }
    if (accept("while")) {
      const id = newId();
      const cond = condition();
      expect("do");
      return { type: "while", cond, body: block(), id, endId: id + "end" };
    }
    throw new Error("Unexpected statement '" + token.text + "' on line " + token.line);
  }

  function expression() {
    let left = term();
    while (peek().kind === "+" || peek().kind === "-") {
      const op = next().kind;
      left = { type: "bin", op, left, right: term() };
    }
    return left;
  }

  function term() {
    let left = factor();
    while (accept("*")) left = { type: "bin", op: "*", left, right: factor() };
    return left;
  }

  function factor() {
    const token = next();
    if (token.kind === "num") return { type: "num", value: Number(token.text) };
    if (token.kind === "name") return { type: "var", name: token.text };
    if (token.kind === "-") return { type: "bin", op: "-", left: { type: "num", value: 0 }, right: factor() };
    if (token.kind === "(") {
      const inner = expression();
      expect(")");
      return inner;
    }
    throw new Error("Unexpected expression '" + token.text + "' on line " + token.line);
  }

  function condition() {
    let left = simpleCondition();
    while (accept("and")) left = { type: "and", left, right: simpleCondition() };
    return left;
  }

  function simpleCondition() {
    if (accept("true")) return { type: "true" };
    if (accept("false")) return { type: "false" };
    if (accept("not")) return { type: "not", arg: simpleCondition() };
    if (peek().kind === "(") {
      const saved = pos;
      try {
        next();
        const inner = condition();
        expect(")");
        return inner;
      } catch (error) {
        pos = saved;
      }
    }
    const left = expression();
    const token = next();
    if (!["<", "<=", ">", ">=", "==", "!="].includes(token.kind)) {
      throw new Error("Expected a comparison but found '" + token.text + "' on line " + token.line);
    }
    return { type: "cmp", op: token.kind, left, right: expression() };
  }

  const program = command();
  expect("end");
  return program;
}

const PRECEDENCE = { "+": 1, "-": 1, "*": 2 };

function showExpr(e, parent = 0) {
  if (e.type === "num") return String(e.value);
  if (e.type === "var") return e.name;
  const prec = PRECEDENCE[e.op];
  const text = showExpr(e.left, prec) + " " + e.op + " " + showExpr(e.right, prec + 1);
  return prec < parent ? "(" + text + ")" : text;
}

function showCond(b) {
  if (b.type === "true" || b.type === "false") return b.type;
  if (b.type === "not") return "not (" + showCond(b.arg) + ")";
  if (b.type === "and") return showCond(b.left) + " and " + showCond(b.right);
  return showExpr(b.left) + " " + b.op + " " + showExpr(b.right);
}

function layout(program) {
  const lines = [];
  function add(text, depth, id) {
    lines.push({ text: "  ".repeat(depth) + text, id });
  }
  function walk(c, depth, last) {
    const end = last ? "" : ";";
    if (c.type === "seq") {
      c.items.forEach((item, index) => walk(item, depth, last && index === c.items.length - 1));
    } else if (c.type === "assign") {
      add(c.name + " := " + showExpr(c.expr) + end, depth, c.id);
    } else if (c.type === "skip") {
      add("skip" + end, depth, c.id);
    } else if (c.type === "assert") {
      add("assert " + showCond(c.cond) + end, depth, c.id);
    } else if (c.type === "if") {
      add("if " + showCond(c.cond) + " then {", depth, c.id);
      walk(c.then, depth + 1, true);
      add("} else {", depth, c.id + "else");
      walk(c.else, depth + 1, true);
      add("}" + end, depth, c.endId);
    } else {
      add("while " + showCond(c.cond) + " do {", depth, c.id);
      walk(c.body, depth + 1, true);
      add("}" + end, depth, c.endId);
    }
  }
  walk(program, 0, true);
  return lines;
}

const NEGATION = { "<": ">=", "<=": ">", ">": "<=", ">=": "<", "==": "!=", "!=": "==" };
const MIRROR = { "<": ">", "<=": ">=", ">": "<", ">=": "<=", "==": "==", "!=": "!=" };

function lookup(values, x, d) {
  return Object.prototype.hasOwnProperty.call(values, x) ? values[x] : d.top;
}

function update(state, x, a, d) {
  if (state === null || d.equal(a, d.bottom)) return null;
  return { ...state, [x]: a };
}

function lubState(a, b, d) {
  if (a === null) return b;
  if (b === null) return a;
  const result = {};
  for (const x of Object.keys(a)) if (x in b) result[x] = d.lub(a[x], b[x]);
  return result;
}

function widenState(a, b, d) {
  if (a === null) return b;
  if (b === null) return a;
  const result = {};
  for (const x of Object.keys(a)) if (x in b) result[x] = d.widen(a[x], b[x]);
  return result;
}

function narrowState(a, b, d) {
  if (a === null || b === null) return null;
  const result = {};
  for (const x of new Set([...Object.keys(a), ...Object.keys(b)])) result[x] = d.narrow(lookup(a, x, d), lookup(b, x, d));
  return result;
}

function leqState(a, b, d) {
  if (a === null) return true;
  if (b === null) return false;
  return Object.keys(b).every(x => d.leq(lookup(a, x, d), b[x]));
}

function equalState(a, b, d) {
  return leqState(a, b, d) && leqState(b, a, d);
}

function evalAbstract(e, values, d) {
  if (e.type === "num") return d.constant(e.value);
  if (e.type === "var") return lookup(values, e.name, d);
  return d.operation(e.op, evalAbstract(e.left, values, d), evalAbstract(e.right, values, d));
}

function refine(b, truth, state, d) {
  return state === null ? null : assume(b, truth, state, d);
}

function assume(b, truth, values, d) {
  if (b.type === "true") return truth ? values : null;
  if (b.type === "false") return truth ? null : values;
  if (b.type === "not") return refine(b.arg, !truth, values, d);
  if (b.type === "and") {
    return truth
      ? refine(b.right, true, refine(b.left, true, values, d), d)
      : lubState(refine(b.left, false, values, d), refine(b.right, false, values, d), d);
  }
  const op = truth ? b.op : NEGATION[b.op];
  const left = evalAbstract(b.left, values, d);
  const right = evalAbstract(b.right, values, d);
  const newLeft = d.restrict(op, left, right);
  const newRight = d.restrict(MIRROR[op], right, left);
  if (d.equal(newLeft, d.bottom) || d.equal(newRight, d.bottom)) return null;
  let state = values;
  if (b.left.type === "var") state = update(state, b.left.name, newLeft, d);
  if (b.right.type === "var") state = update(state, b.right.name, newRight, d);
  return state;
}

function analyze(program, initial, d, options = {}) {
  const widening = options.widening !== false;
  const narrowing = options.narrowing !== false;
  const limit = options.limit || 60;
  const trace = [];
  const notes = {};

  function record(id, event) {
    event.id = id;
    trace.push(event);
    notes[id] = event;
  }

  function post(c, state) {
    if (c.type === "seq") {
      for (const item of c.items) state = post(item, state);
      return state;
    }
    if (c.type === "skip") {
      record(c.id, { kind: "after", state });
      return state;
    }
    if (c.type === "assign") {
      const result = state === null ? null : update(state, c.name, evalAbstract(c.expr, state, d), d);
      record(c.id, { kind: "after", state: result });
      return result;
    }
    if (c.type === "assert") {
      const alarm = refine(c.cond, false, state, d) !== null;
      const result = refine(c.cond, true, state, d);
      record(c.id, { kind: "assert", state: result, alarm });
      return result;
    }
    if (c.type === "if") {
      const thenState = refine(c.cond, true, state, d);
      record(c.id, { kind: "branch", truth: true, state: thenState });
      const thenResult = post(c.then, thenState);
      const elseState = refine(c.cond, false, state, d);
      record(c.id + "else", { kind: "branch", truth: false, state: elseState });
      const elseResult = post(c.else, elseState);
      const result = lubState(thenResult, elseResult, d);
      record(c.endId, { kind: "join", state: result });
      return result;
    }
    const head = invariant(c, state);
    const exit = refine(c.cond, false, head, d);
    record(c.endId, { kind: "exit", state: exit });
    return exit;
  }

  function loopStep(c, initialState, current) {
    const inside = refine(c.cond, true, current, d);
    record(c.id, { kind: "enter", state: inside, current });
    return lubState(initialState, post(c.body, inside), d);
  }

  function invariant(c, initialState) {
    let current = initialState;
    let round = 0;
    while (true) {
      round += 1;
      const next = loopStep(c, initialState, current);
      if (leqState(next, current, d)) {
        record(c.id, { kind: "iteration", phase: "up", round, current, next, result: current, action: "stable" });
        break;
      }
      const result = widening ? widenState(current, next, d) : lubState(current, next, d);
      record(c.id, { kind: "iteration", phase: "up", round, current, next, result, action: widening ? "widen" : "join" });
      current = result;
      if (round >= limit) {
        const error = new Error("diverged");
        error.diverged = true;
        error.id = c.id;
        throw error;
      }
    }
    if (narrowing) {
      round = 0;
      while (true) {
        round += 1;
        const step = loopStep(c, initialState, current);
        const next = narrowState(current, step, d);
        const stable = equalState(next, current, d);
        record(c.id, { kind: "iteration", phase: "down", round, current, next: step, result: next, action: stable ? "stable" : "narrow" });
        if (stable || round >= limit) break;
        current = next;
      }
    }
    record(c.id, { kind: "invariant", state: current });
    return current;
  }

  try {
    const result = post(program, initial);
    return { result, trace, notes, diverged: false };
  } catch (error) {
    if (!error.diverged) throw error;
    return { result: null, trace, notes, diverged: true, divergedAt: error.id };
  }
}

function assertIds(program) {
  const ids = [];
  (function walk(c) {
    if (c.type === "seq") c.items.forEach(walk);
    else if (c.type === "assert") ids.push(c.id);
    else if (c.type === "if") { walk(c.then); walk(c.else); }
    else if (c.type === "while") walk(c.body);
  })(program);
  return ids;
}

function alarmsOf(program, analysis) {
  return assertIds(program).filter(id => analysis.notes[id] && analysis.notes[id].alarm);
}

function inputVariables(program) {
  const inputs = new Set();
  function reads(e, defined) {
    if (e.type === "var" && !defined.has(e.name)) inputs.add(e.name);
    if (e.type === "bin") { reads(e.left, defined); reads(e.right, defined); }
  }
  function readsCond(b, defined) {
    if (b.type === "cmp") { reads(b.left, defined); reads(b.right, defined); }
    if (b.type === "not") readsCond(b.arg, defined);
    if (b.type === "and") { readsCond(b.left, defined); readsCond(b.right, defined); }
  }
  function walk(c, defined) {
    if (c.type === "seq") { for (const item of c.items) defined = walk(item, defined); return defined; }
    if (c.type === "assign") { reads(c.expr, defined); return new Set([...defined, c.name]); }
    if (c.type === "assert") { readsCond(c.cond, defined); return defined; }
    if (c.type === "if") {
      readsCond(c.cond, defined);
      const a = walk(c.then, new Set(defined));
      const b = walk(c.else, new Set(defined));
      return new Set([...a].filter(x => b.has(x)));
    }
    if (c.type === "while") { readsCond(c.cond, defined); walk(c.body, new Set(defined)); return defined; }
    return defined;
  }
  walk(program, new Set());
  return [...inputs];
}

function evalConcrete(e, store) {
  if (e.type === "num") return e.value;
  if (e.type === "var") return store[e.name] || 0;
  const a = evalConcrete(e.left, store);
  const b = evalConcrete(e.right, store);
  return e.op === "+" ? a + b : e.op === "-" ? a - b : a * b;
}

function compareConcrete(op, a, b) {
  if (op === "<") return a < b;
  if (op === "<=") return a <= b;
  if (op === ">") return a > b;
  if (op === ">=") return a >= b;
  if (op === "==") return a === b;
  return a !== b;
}

function condConcrete(b, store) {
  if (b.type === "true") return true;
  if (b.type === "false") return false;
  if (b.type === "not") return !condConcrete(b.arg, store);
  if (b.type === "and") return condConcrete(b.left, store) && condConcrete(b.right, store);
  return compareConcrete(b.op, evalConcrete(b.left, store), evalConcrete(b.right, store));
}

function runConcrete(program, input, fuel = 20000) {
  const store = { ...input };
  let steps = 0;
  function tick() {
    steps += 1;
    if (steps > fuel) throw { timeout: true };
  }
  function run(c) {
    tick();
    if (c.type === "seq") c.items.forEach(run);
    else if (c.type === "assign") store[c.name] = evalConcrete(c.expr, store);
    else if (c.type === "assert") { if (!condConcrete(c.cond, store)) throw { failed: c.id }; }
    else if (c.type === "if") run(condConcrete(c.cond, store) ? c.then : c.else);
    else if (c.type === "while") while (condConcrete(c.cond, store)) { tick(); run(c.body); }
  }
  try {
    run(program);
    return { store, failed: null, timeout: false };
  } catch (outcome) {
    if (outcome.failed) return { store, failed: outcome.failed, timeout: false };
    if (outcome.timeout) return { store, failed: null, timeout: true };
    throw outcome;
  }
}

function candidateValues(range) {
  const low = range ? range.low : -Infinity;
  const high = range ? range.high : Infinity;
  let start = -10;
  let end = 10;
  if (Number.isFinite(low) && Number.isFinite(high)) { start = low; end = Math.min(high, low + 40); }
  else if (Number.isFinite(low)) { start = low; end = low + 20; }
  else if (Number.isFinite(high)) { start = high - 20; end = high; }
  const values = [];
  for (let v = start; v <= end; v += 1) values.push(v);
  return values;
}

function searchCounterexamples(program, ranges) {
  const names = inputVariables(program);
  const lists = names.map(x => candidateValues(ranges[x]));
  const found = {};
  let runs = 0;
  function combine(index, input) {
    if (runs > 20000) return;
    if (index === names.length) {
      runs += 1;
      const outcome = runConcrete(program, input);
      if (outcome.failed && !found[outcome.failed]) found[outcome.failed] = { ...input };
      return;
    }
    for (const v of lists[index]) combine(index + 1, { ...input, [names[index]]: v });
  }
  combine(0, {});
  return { found, names, runs };
}

function parseRange(text) {
  const t = text.trim().replace(/\s+/g, "").replace(/−/g, "-").replace(/∞/g, "inf").toLowerCase();
  if (t === "+" ) return { low: 1, high: Infinity };
  if (t === "-") return { low: -Infinity, high: -1 };
  if (t === "⊤" || t === "top") return { low: -Infinity, high: Infinity };
  if (t === "⊥" || t === "bottom") return { low: 1, high: 0 };
  if (/^-?\d+$/.test(t)) return { low: Number(t), high: Number(t) };
  const match = t.match(/^\[(-?inf|-?\d+),(\+?inf|-?\d+)\]$/);
  if (!match) throw new Error("Cannot read the value '" + text.trim() + "'");
  const bound = s => (s === "-inf" ? -Infinity : s === "inf" || s === "+inf" ? Infinity : Number(s));
  return { low: bound(match[1]), high: bound(match[2]) };
}

function parseInitial(text) {
  const ranges = {};
  for (const part of text.split(/[;\n]/)) {
    if (!part.trim()) continue;
    const match = part.match(/^\s*([a-z][a-z0-9]*)\s*(=|∈|:)\s*(.+)$/);
    if (!match) throw new Error("Write initial values like x = [0, 7] or n = +");
    ranges[match[1]] = parseRange(match[3]);
  }
  return ranges;
}

function initialState(ranges, d) {
  const state = {};
  for (const x of Object.keys(ranges)) {
    const value = d.fromRange(ranges[x].low, ranges[x].high);
    if (d.equal(value, d.bottom)) return null;
    state[x] = value;
  }
  return state;
}

if (typeof module !== "undefined") {
  module.exports = {
    signs, intervals, domains, parse, layout, analyze, alarmsOf, assertIds, inputVariables,
    runConcrete, searchCounterexamples, parseRange, parseInitial, initialState, showCond, showExpr,
  };
}
