const EXAMPLES = [
  {
    name: "Count to 10",
    program: "i := 0;\nwhile i < 10 do {\n  i := i + 1\n}",
    initial: "",
    domain: "intervals",
  },
  {
    name: "Factorial",
    program: "f := 1;\nwhile n > 0 do {\n  f := f * n;\n  n := n - 1\n};\nassert f >= 1",
    initial: "n = [0, 7]",
    domain: "intervals",
  },
  {
    name: "Absolute value",
    program: "if x < 0 then {\n  y := 0 - x\n} else {\n  y := x\n};\nassert y >= 0",
    initial: "",
    domain: "signs",
  },
  {
    name: "Countdown",
    program: "x := 5;\nwhile x > 0 do {\n  x := x - 2\n};\nassert x == 0",
    initial: "",
    domain: "intervals",
  },
  {
    name: "Steps of 3",
    program: "x := 0;\nwhile x < 100 do {\n  x := x + 3\n}",
    initial: "",
    domain: "intervals",
  },
  {
    name: "Two counters",
    program: "x := 0;\ny := 0;\nwhile x < 10 do {\n  x := x + 1;\n  y := y + 1\n};\nassert x == y",
    initial: "",
    domain: "intervals",
  },
  {
    name: "Infinite loop",
    program: "x := 0;\nwhile true do {\n  x := x + 1\n};\nassert x < 0",
    initial: "",
    domain: "intervals",
  },
  {
    name: "Nested loops",
    program: "s := 0;\ni := 0;\nwhile i < 5 do {\n  j := 0;\n  while j < i do {\n    s := s + 1;\n    j := j + 1\n  };\n  i := i + 1\n};\nassert s >= 0",
    initial: "",
    domain: "intervals",
  },
];

const CHALLENGES = [
  {
    title: "Absolute value with signs",
    program: EXAMPLES[2].program,
    initial: "",
    domain: "signs",
    kind: "real",
    question: "The sign analysis raises an alarm on <code>assert y >= 0</code>. Is the alarm real or false?",
    lesson: "False: an absolute value is never negative. In the else branch the condition says <code>x >= 0</code>, but the signs have no value for \"zero or positive\", so <code>x</code> stays ⊤ and so does <code>y</code>.",
  },
  {
    title: "The right domain",
    program: EXAMPLES[2].program,
    initial: "",
    domain: "intervals",
    kind: "cheapest",
    question: "Which is the simplest domain that proves the assertion?",
    lesson: "Intervals can say <code>[0, +∞]</code>. The then branch gives <code>y ∈ [1, +∞]</code>, the else branch <code>y ∈ [0, +∞]</code>, and their join satisfies <code>y >= 0</code>.",
  },
  {
    title: "Countdown",
    program: EXAMPLES[3].program,
    initial: "",
    domain: "intervals",
    kind: "real",
    question: "Intervals raise an alarm on <code>assert x == 0</code>. Real or false?",
    lesson: "Real: <code>x</code> goes through 5, 3, 1, −1 and the loop ends with <code>x = −1</code>. The analysis gives <code>x ∈ [−1, 0]</code> at the exit, which includes the value that breaks the assertion.",
  },
  {
    title: "Predict the counter",
    program: EXAMPLES[0].program,
    initial: "",
    domain: "intervals",
    kind: "predict",
    variable: "i",
    question: "With widening and narrowing on, which interval does <code>i</code> have at the end?",
    lesson: "Widening takes the invariant to <code>[0, +∞]</code>, narrowing brings it down to <code>[0, 10]</code>, and the exit test <code>i >= 10</code> leaves <code>[10, 10]</code>.",
  },
  {
    title: "Steps of 3",
    program: EXAMPLES[4].program,
    initial: "",
    domain: "intervals",
    kind: "predict",
    variable: "x",
    question: "Which interval does <code>x</code> have at the end?",
    lesson: "Inside the loop <code>x ∈ [0, 99]</code>, the body gives <code>[3, 102]</code> and the invariant is <code>[0, 102]</code>. The exit test <code>x >= 100</code> leaves <code>[100, 102]</code>; the real run ends at 102.",
  },
  {
    title: "No narrowing",
    program: EXAMPLES[4].program,
    initial: "",
    domain: "intervals",
    options: { narrowing: false },
    kind: "predict",
    variable: "x",
    question: "Same program, with narrowing <em>off</em>. Which interval does <code>x</code> have at the end? Write <code>inf</code> for ∞.",
    lesson: "Without narrowing the invariant stays at <code>[0, +∞]</code> and the exit is <code>[100, +∞]</code>: sound, but with no upper bound.",
  },
  {
    title: "Counter with signs",
    program: EXAMPLES[0].program,
    initial: "",
    domain: "signs",
    kind: "predict",
    variable: "i",
    question: "With the sign domain, which sign does <code>i</code> have at the end? Answer <code>+</code>, <code>-</code>, <code>0</code> or <code>top</code>.",
    lesson: "At the loop head <code>i</code> is ⊤, the join of 0 and +, but the exit assumes <code>i >= 10</code> and the signs refine ⊤ to <code>+</code>.",
  },
  {
    title: "Positive factorial",
    program: "f := 1;\nwhile n > 0 do {\n  f := f * n;\n  n := n - 1\n};\nassert f > 0",
    initial: "n = [0, 7]",
    domain: "signs",
    kind: "cheapest",
    question: "Which is the simplest domain that proves <code>assert f > 0</code>?",
    lesson: "Signs are enough: <code>f</code> starts at +, and + times + is +. The analysis never needs to know how big it is.",
  },
  {
    title: "Factorial at least 1",
    program: "f := 1;\nwhile n > 0 do {\n  f := f * n;\n  n := n - 1\n};\nassert f >= 1",
    initial: "n = [0, 7]",
    domain: "signs",
    kind: "cheapest",
    question: "Now the assertion is <code>f >= 1</code>. Which is the simplest domain that proves it?",
    lesson: "To the signs, 1 is just +, and one + can be smaller than another, so they raise an alarm. Intervals keep <code>f ∈ [1, +∞]</code> and prove it.",
  },
  {
    title: "A square",
    program: "y := x * x;\nassert y >= 0",
    initial: "",
    domain: "intervals",
    kind: "real",
    question: "With <code>x</code> unknown, intervals raise an alarm on <code>assert y >= 0</code>. Real or false?",
    lesson: "False. The domain is non-relational: it treats both <code>x</code> as independent, and <code>[−∞, +∞] · [−∞, +∞] = [−∞, +∞]</code>. It does not know they are the same number.",
  },
  {
    title: "Two counters",
    program: EXAMPLES[5].program,
    initial: "",
    domain: "intervals",
    kind: "cheapest",
    question: "Which is the simplest domain that proves <code>assert x == y</code>?",
    lesson: "Neither. Intervals give <code>x = [10, 10]</code> but <code>y ∈ [0, +∞]</code>, because nothing bounds <code>y</code>. It takes a relational domain, such as octagons, to keep <code>x − y = 0</code>.",
  },
  {
    title: "Dead code",
    program: "x := 5;\nif x < 0 then {\n  assert false\n} else {\n  y := x\n}",
    initial: "",
    domain: "signs",
    kind: "cheapest",
    question: "There is an <code>assert false</code>. Which is the simplest domain that proves it never fails?",
    lesson: "Signs: <code>x</code> is +, so <code>x < 0</code> is impossible and the then branch is unreachable. An unreachable assertion cannot fail.",
  },
];

const DOMAIN_NAMES = { signs: "Signs", intervals: "Intervals" };
const KIND_NAMES = { real: "Real or false alarm", cheapest: "Pick the domain", predict: "Predict the result" };

const app = {
  domain: "intervals",
  widening: true,
  narrowing: true,
  program: null,
  lines: [],
  analysis: null,
  step: 0,
  counterexamples: null,
  challengeIndex: 0,
  answers: JSON.parse(localStorage.getItem("abstract-interpreter-answers") || "{}"),
};

const $ = id => document.getElementById(id);

function escapeHtml(text) {
  return String(text).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
}

function code(text) {
  return "<code>" + escapeHtml(text) + "</code>";
}

function currentDomain() {
  return domains[app.domain];
}

function compactState(state, d) {
  if (state === null || state === undefined) return "unreachable";
  const names = Object.keys(state);
  if (names.length === 0) return "all ⊤";
  return names.map(x => x + " = " + d.show(state[x])).join(", ");
}

function stateTable(state, d) {
  if (state === null || state === undefined) return '<p class="quiet unreachable">No concrete state reaches this point.</p>';
  const names = Object.keys(state);
  if (names.length === 0) return '<p class="quiet">Every variable is ⊤.</p>';
  return "<table><tr><th>Variable</th><th>Abstract value</th></tr>" +
    names.map(x => "<tr><td>" + escapeHtml(x) + "</td><td>" + escapeHtml(d.show(state[x])) + "</td></tr>").join("") +
    "</table>";
}

function signsPicture(state) {
  const positions = { 7: [150, 28], 1: [62, 96], 2: [150, 96], 4: [238, 96], 0: [150, 164] };
  const labels = { 7: "⊤", 1: "−", 2: "0", 4: "+", 0: "⊥" };
  const holders = { 7: [], 1: [], 2: [], 4: [], 0: [] };
  if (state) for (const x of Object.keys(state)) holders[state[x]].push(x);
  const edges = [[0, 1], [0, 2], [0, 4], [1, 7], [2, 7], [4, 7]];
  let svg = '<svg viewBox="0 0 320 194" role="img" aria-label="Sign lattice">';
  for (const [a, b] of edges) {
    svg += '<line x1="' + positions[a][0] + '" y1="' + positions[a][1] + '" x2="' + positions[b][0] + '" y2="' + positions[b][1] + '" stroke="#2a3d52" stroke-width="2"/>';
  }
  for (const key of Object.keys(positions)) {
    const [x, y] = positions[key];
    const used = holders[key].length > 0;
    svg += '<circle cx="' + x + '" cy="' + y + '" r="16" fill="' + (used ? "rgba(79,214,122,0.16)" : "#0f1c2b") + '" stroke="' + (used ? "#4fd67a" : "#3b5068") + '" stroke-width="2"/>';
    svg += '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" font-size="15" font-weight="700" font-family="B612 Mono, monospace" fill="' + (used ? "#4fd67a" : "#6f8296") + '">' + labels[key] + "</text>";
    if (used) {
      svg += '<text x="' + (x + 24) + '" y="' + (y + 5) + '" font-size="13" font-family="B612 Mono, monospace" fill="#e9eef2">' + escapeHtml(holders[key].join(", ")) + "</text>";
    }
  }
  return svg + "</svg>";
}

function intervalsPicture(state) {
  if (!state) return "";
  const names = Object.keys(state);
  if (names.length === 0) return "";
  const finite = [0];
  for (const x of names) {
    const v = state[x];
    if (v && Number.isFinite(v.low)) finite.push(v.low);
    if (v && Number.isFinite(v.high)) finite.push(v.high);
  }
  const smallest = Math.min(...finite);
  const largest = Math.max(...finite);
  let low = smallest;
  let high = largest;
  if (high - low < 10) { low -= 5; high += 5; }
  const pad = Math.max(1, Math.round((high - low) * 0.12));
  low -= pad;
  high += pad;
  const left = 54;
  const right = 300;
  const position = v => left + ((v - low) / (high - low)) * (right - left);
  const rowHeight = 30;
  const height = names.length * rowHeight + 36;
  const axisY = height - 22;
  let svg = '<svg viewBox="0 0 320 ' + height + '" role="img" aria-label="Intervals on a number line">';
  const ticks = [...new Set([smallest, 0, largest])];
  for (const t of ticks) {
    const x = position(t);
    svg += '<line x1="' + x + '" y1="6" x2="' + x + '" y2="' + axisY + '" stroke="#1d2d40" stroke-dasharray="2 4"/>';
    svg += '<text x="' + x + '" y="' + (axisY + 16) + '" text-anchor="middle" font-size="11" font-family="B612 Mono, monospace" fill="#6f8296">' + t + "</text>";
  }
  svg += '<line x1="' + (left - 12) + '" y1="' + axisY + '" x2="' + (right + 12) + '" y2="' + axisY + '" stroke="#3b5068" stroke-width="1.5"/>';
  names.forEach((x, index) => {
    const y = 18 + index * rowHeight;
    const v = state[x];
    svg += '<text x="0" y="' + (y + 5) + '" font-size="13" font-family="B612 Mono, monospace" fill="#e9eef2">' + escapeHtml(x) + "</text>";
    if (!v) {
      svg += '<text x="' + left + '" y="' + (y + 5) + '" font-size="13" fill="#6f8296">⊥</text>';
      return;
    }
    const a = Number.isFinite(v.low) ? position(v.low) : left - 4;
    const b = Number.isFinite(v.high) ? position(v.high) : right + 4;
    if (a === b) {
      svg += '<circle cx="' + a + '" cy="' + y + '" r="5" fill="#4fd67a"/>';
    } else {
      svg += '<line x1="' + a + '" y1="' + y + '" x2="' + b + '" y2="' + y + '" stroke="#4fd67a" stroke-width="6" stroke-linecap="round"/>';
      if (!Number.isFinite(v.low)) svg += '<path d="M' + (left - 14) + " " + y + ' l9 -6 v12 z" fill="#4fd67a"/>';
      if (!Number.isFinite(v.high)) svg += '<path d="M' + (right + 14) + " " + y + ' l-9 -6 v12 z" fill="#4fd67a"/>';
    }
  });
  return svg + "</svg>";
}

function eventState(event) {
  if (!event) return undefined;
  if (event.kind === "iteration") return event.result;
  return event.state;
}

function lineText(id) {
  const line = app.lines.find(l => l.id === id);
  return line ? line.text.trim().replace(/;$/, "").replace(/\s*\{$/, "").trim() : "";
}

function findNode(c, id) {
  if (!c) return null;
  if (c.id === id) return c;
  if (c.type === "seq") {
    for (const item of c.items) {
      const found = findNode(item, id);
      if (found) return found;
    }
  }
  if (c.type === "if") return findNode(c.then, id) || findNode(c.else, id);
  if (c.type === "while") return findNode(c.body, id);
  return null;
}

function describe(event, d) {
  if (!event) return "Write a program and press Analyze.";
  const node = findNode(app.program, event.id.replace(/(else|end)$/, ""));
  if (event.kind === "after") {
    if (event.state === null) return "Passes " + code(lineText(event.id)) + " with no states: this point is unreachable.";
    return "Runs " + code(lineText(event.id)) + " on the abstract state.";
  }
  if (event.kind === "assert") {
    return event.alarm
      ? '<span class="warn">Alarm.</span> The negated condition is still possible. The analysis goes on with the states that satisfy it.'
      : '<span class="good">Proved.</span> No abstract state breaks the condition at this point.';
  }
  if (event.kind === "branch") {
    const cond = showCond(node.cond);
    const assumed = event.truth ? cond : "not (" + cond + ")";
    const name = event.truth ? "Then branch" : "Else branch";
    if (event.state === null) return name + ": " + code(assumed) + " is impossible, so the branch is unreachable.";
    return name + ": refines the state assuming " + code(assumed) + ".";
  }
  if (event.kind === "join") return "Joins (⊔) the states coming out of both branches.";
  if (event.kind === "enter") return "Enters the loop body from the head state " + code(compactState(event.current, d)) + ", assuming " + code(showCond(node.cond)) + ".";
  if (event.kind === "iteration") {
    const round = (event.phase === "up" ? "Ascent " : "Descent ") + event.round;
    if (event.phase === "up" && event.action === "stable") return round + ": the new state is below the current one, so it is a post-fixpoint and the ascent ends.";
    if (event.action === "widen") return round + ": the new state " + code(compactState(event.next, d)) + " is not below the current one. <strong>Widening ∇</strong> sends the bounds that moved to infinity.";
    if (event.action === "join") return round + ": without widening the new state is joined (⊔). On a lattice with infinite chains this may never stop.";
    if (event.action === "narrow") return round + ": <strong>narrowing Δ</strong> refines the infinite bounds with one more pass through the body.";
    return round + ": narrowing changes nothing, so the invariant is stable.";
  }
  if (event.kind === "invariant") return "Loop head invariant: " + code(compactState(event.state, d)) + ".";
  if (event.kind === "exit") return "Loop exit: assumes " + code("not (" + showCond(node.cond) + ")") + " on the invariant.";
  return "";
}

function annotation(line, d) {
  const note = app.analysis.notes[line.id];
  if (!note) return { text: "", kind: "" };
  if (note.kind === "assert") {
    if (note.alarm) {
      const real = app.counterexamples && app.counterexamples.found[line.id];
      return { text: real ? "⚠ fails" : "⚠ alarm", kind: real ? "real" : "alarm" };
    }
    return { text: note.state === null ? "✓ unreachable" : "✓ proved", kind: "" };
  }
  const state = eventState(note);
  if (state === null) return { text: "unreachable", kind: "dead" };
  if (note.kind === "invariant") return { text: "inv " + compactState(state, d), kind: "" };
  if (note.kind === "iteration" || note.kind === "enter") return { text: "", kind: "" };
  return { text: compactState(state, d), kind: "" };
}

function renderProgram() {
  const d = currentDomain();
  const event = app.analysis ? app.analysis.trace[app.step] : null;
  $("program").innerHTML = app.lines.map((line, index) => {
    const note = app.analysis ? annotation(line, d) : { text: "", kind: "" };
    const current = event && event.id === line.id;
    return '<div class="row' + (current ? " current" : "") + '"><span class="number">' + (index + 1) + '</span><span class="text">' +
      escapeHtml(line.text) + '</span><span class="note ' + note.kind + '">' + escapeHtml(note.text) + "</span></div>";
  }).join("");
}

function renderStep() {
  const d = currentDomain();
  const trace = app.analysis ? app.analysis.trace : [];
  const event = trace[app.step];
  $("slider").max = Math.max(0, trace.length - 1);
  $("slider").value = app.step;
  $("count").textContent = trace.length ? "step " + (app.step + 1) + " of " + trace.length : "";
  $("description").innerHTML = describe(event, d);
  const state = eventState(event);
  $("state").innerHTML = event ? stateTable(state, d) : '<p class="quiet">Nothing analyzed yet.</p>';
  $("visual").innerHTML = event && state ? (app.domain === "signs" ? signsPicture(state) : intervalsPicture(state)) +
    '<p class="legend">' + (app.domain === "signs" ? "Each variable sits next to its value in the sign lattice." : "Each bar is a variable's interval. Arrows mark infinite bounds.") + "</p>" : "";
  renderProgram();
  renderIterations(d);
}

function renderIterations(d) {
  if (!app.analysis) { $("iterations").innerHTML = ""; return; }
  const trace = app.analysis.trace;
  let loopId = null;
  for (let i = app.step; i >= 0; i -= 1) {
    if (["iteration", "enter", "invariant"].includes(trace[i].kind)) { loopId = trace[i].id; break; }
  }
  if (!loopId) {
    $("iterations").innerHTML = '<p class="quiet">Step into a loop to watch its invariant being computed.</p>';
    return;
  }
  const rows = [];
  trace.forEach((e, index) => {
    if (e.id === loopId && e.kind === "iteration" && index <= app.step) rows.push({ e, index });
  });
  const title = '<p class="loop-title">' + escapeHtml(lineText(loopId)) + "</p>";
  if (rows.length === 0) {
    $("iterations").innerHTML = title + '<p class="quiet">First pass through the body.</p>';
    return;
  }
  const actions = { widen: "widening ∇", join: "join ⊔", narrow: "narrowing Δ", stable: "stable" };
  $("iterations").innerHTML = title +
    "<table><tr><th>Round</th><th>Current</th><th>After one pass</th><th>Result</th><th>Action</th></tr>" +
    rows.map(({ e, index }) => "<tr" + (index === app.step ? ' class="current"' : "") + '><td class="phase">' + (e.phase === "up" ? "ascent " : "descent ") + e.round +
      "</td><td>" + escapeHtml(compactState(e.current, d)) + "</td><td>" + escapeHtml(compactState(e.next, d)) + "</td><td>" + escapeHtml(compactState(e.result, d)) +
      '</td><td class="action">' + actions[e.action] + "</td></tr>").join("") + "</table>";
}

function renderAsserts() {
  if (!app.analysis) { $("asserts").innerHTML = ""; return; }
  const ids = assertIds(app.program);
  if (ids.length === 0) {
    $("asserts").innerHTML = '<p class="quiet">Add an <code>assert</code> to check a property.</p>';
    return;
  }
  const search = app.counterexamples;
  $("asserts").innerHTML = ids.map(id => {
    const note = app.analysis.notes[id];
    const text = code(lineText(id));
    if (!note) return '<div class="assert"><span class="sign">·</span><div>' + text + '<div class="detail">The analysis never reached this point.</div></div></div>';
    if (!note.alarm) {
      return '<div class="assert"><span class="sign ok">✓</span><div>' + text + '<div class="detail">' +
        (note.state === null ? "Proved: this point is unreachable." : "Proved for every input.") + "</div></div></div>";
    }
    const input = search && search.found[id];
    if (input) {
      const names = Object.keys(input);
      const detail = '<b class="real">Real alarm.</b> ' + (names.length ? "Fails with " + names.map(x => x + " = " + input[x]).join(", ") + "." : "Fails on every run.");
      return '<div class="assert"><span class="sign real">⚠</span><div>' + text + '<div class="detail">' + detail + "</div></div></div>";
    }
    const detail = search && search.names.length
      ? '<b class="false">Probably a false alarm.</b> None of the ' + search.runs + " inputs tried breaks it."
      : '<b class="false">False alarm.</b> The program has no inputs and the real run does not break it.';
    return '<div class="assert"><span class="sign alarm">⚠</span><div>' + text + '<div class="detail">' + detail + "</div></div></div>";
  }).join("");
}

function runAnalysis() {
  $("error").classList.add("hidden");
  $("banner").classList.add("hidden");
  try {
    const program = parse($("source").value);
    const ranges = parseInitial($("initial").value);
    const d = currentDomain();
    const analysis = analyze(program, initialState(ranges, d), d, { widening: app.widening, narrowing: app.narrowing });
    app.program = program;
    app.lines = layout(program);
    app.analysis = analysis;
    app.step = 0;
    app.counterexamples = searchCounterexamples(program, ranges);
    if (analysis.diverged) {
      const line = app.lines.findIndex(l => l.id === analysis.divergedAt) + 1;
      $("banner").textContent = "The loop on line " + line + " was still growing after 60 rounds. Without widening, intervals can grow forever. Turn widening on to make it stop.";
      $("banner").classList.remove("hidden");
    }
  } catch (error) {
    $("error").textContent = error.message;
    $("error").classList.remove("hidden");
    return;
  }
  renderStep();
  renderAsserts();
}

function goTo(step) {
  if (!app.analysis) return;
  app.step = Math.max(0, Math.min(app.analysis.trace.length - 1, step));
  renderStep();
}

function press(button, on) {
  button.setAttribute("aria-pressed", on ? "true" : "false");
}

function setDomain(name) {
  app.domain = name;
  document.querySelectorAll("#domain .key").forEach(b => press(b, b.dataset.domain === name));
}

function setOperators(options) {
  app.widening = options.widening !== false;
  app.narrowing = options.narrowing !== false;
  press($("widening"), app.widening);
  press($("narrowing"), app.narrowing);
}

function loadProgram(program, initial, domain, options = {}) {
  const match = EXAMPLES.findIndex(e => e.program === program && e.initial === initial);
  $("examples").value = match >= 0 ? String(match) : "";
  $("source").value = program;
  $("initial").value = initial;
  setOperators(options);
  setDomain(domain);
  runAnalysis();
}

function solveChallenge(challenge) {
  const program = parse(challenge.program);
  const ranges = parseInitial(challenge.initial);
  const results = {};
  for (const name of ["signs", "intervals"]) {
    const d = domains[name];
    const analysis = analyze(program, initialState(ranges, d), d, challenge.options || {});
    results[name] = { analysis, alarms: alarmsOf(program, analysis), d };
  }
  const search = searchCounterexamples(program, ranges);
  const own = results[challenge.domain];
  let answer;
  if (challenge.kind === "real") {
    answer = own.alarms.some(id => search.found[id]) ? "real" : "false";
  } else if (challenge.kind === "cheapest") {
    answer = results.signs.alarms.length === 0 ? "signs" : results.intervals.alarms.length === 0 ? "intervals" : "neither";
  } else {
    answer = own.d.show(own.analysis.result[challenge.variable]);
  }
  return { program, results, search, answer };
}

function factsHtml(challenge, solved) {
  const items = [];
  for (const name of ["signs", "intervals"]) {
    const r = solved.results[name];
    let text = r.alarms.length === 0 ? "no alarms" : r.alarms.length + (r.alarms.length === 1 ? " alarm" : " alarms");
    if (challenge.kind === "predict" && r.analysis.result) text = challenge.variable + " = " + r.d.show(r.analysis.result[challenge.variable]) + ", " + text;
    items.push("<li><b>" + DOMAIN_NAMES[name] + ":</b> " + escapeHtml(text) + "</li>");
  }
  const failures = Object.values(solved.search.found);
  let run;
  if (failures.length) {
    const input = Object.entries(failures[0]);
    run = "an assertion fails" + (input.length ? " with " + input.map(([x, v]) => x + " = " + v).join(", ") : "");
  } else {
    run = solved.search.names.length ? "none of the " + solved.search.runs + " inputs tried breaks an assertion" : "the program has no inputs and no assertion fails";
  }
  items.push("<li><b>Real run:</b> " + escapeHtml(run) + "</li>");
  return '<ul class="facts">' + items.join("") + "</ul>";
}

function normalizeAnswer(challenge, text) {
  const d = domains[challenge.domain];
  const t = text.trim();
  if (challenge.domain === "signs") {
    if (t === "+") return d.show(4);
    if (t === "-" || t === "−") return d.show(1);
    if (t === "0") return d.show(2);
  }
  const range = parseRange(t);
  return d.show(d.fromRange(range.low, range.high));
}

function renderScore() {
  const values = Object.values(app.answers);
  const right = values.filter(v => v.right).length;
  $("score").textContent = values.length ? right + " of " + values.length + " right" : "";
}

function renderChallengeList() {
  $("challenge-list").innerHTML = CHALLENGES.map((c, index) => {
    const answer = app.answers[index];
    const status = answer ? (answer.right ? "right" : "wrong") : "";
    const mark = answer ? (answer.right ? "✓" : "✗") : String(index + 1);
    return '<button data-index="' + index + '" class="' + (index === app.challengeIndex ? "active" : "") + '"' + (index === app.challengeIndex ? ' aria-current="true"' : "") +
      '><span class="mark ' + status + '">' + mark + "</span><span>" + escapeHtml(c.title) + "</span></button>";
  }).join("");
  document.querySelectorAll("#challenge-list button").forEach(b => b.addEventListener("click", () => {
    app.challengeIndex = Number(b.dataset.index);
    renderChallenges();
  }));
}

function renderChallenge() {
  const index = app.challengeIndex;
  const challenge = CHALLENGES[index];
  const solved = solveChallenge(challenge);
  const answer = app.answers[index];
  const listing = layout(solved.program).map(l => escapeHtml(l.text)).join("\n");
  const tags = ['<span class="domain">' + DOMAIN_NAMES[challenge.domain] + "</span>"];
  if (challenge.initial) tags.push("<span>Input " + escapeHtml(challenge.initial) + "</span>");
  if (challenge.options && challenge.options.narrowing === false) tags.push("<span>Narrowing off</span>");
  $("challenge-kind").textContent = KIND_NAMES[challenge.kind];

  let controls;
  if (challenge.kind === "real") {
    controls = [["real", "Real alarm"], ["false", "False alarm"]];
  } else if (challenge.kind === "cheapest") {
    controls = [["signs", "Signs"], ["intervals", "Intervals"], ["neither", "Neither"]];
  }
  const buttons = controls
    ? controls.map(([v, t]) => '<button class="key" data-answer="' + v + '">' + t + "</button>").join("")
    : '<input type="text" id="prediction" aria-label="Your prediction" placeholder="' + (challenge.domain === "signs" ? "+" : "[0, 10]") + '" spellcheck="false"><button class="key" data-answer="predict">Check</button>';

  let feedback = "";
  if (answer) {
    const names = { real: "a real alarm", false: "a false alarm", signs: "signs", intervals: "intervals", neither: "neither" };
    const expected = challenge.kind === "predict" ? solved.answer : names[solved.answer];
    feedback = '<div class="feedback' + (answer.right ? "" : " wrong") + '"><p class="verdict">' + (answer.right ? "Right." : "Not quite. The answer is " + escapeHtml(expected) + ".") +
      '</p><p class="lesson">' + challenge.lesson + "</p>" + factsHtml(challenge, solved) + "</div>";
  }

  $("challenge").innerHTML =
    "<h3>" + escapeHtml(challenge.title) + "</h3>" +
    '<div class="tags">' + tags.join("") + "</div>" +
    '<pre class="listing">' + listing + "</pre>" +
    '<p class="question">' + challenge.question + "</p>" +
    '<div class="answers">' + buttons + "</div>" +
    '<div class="error hidden" id="prediction-error" role="alert"></div>' +
    feedback +
    '<div class="actions"><button class="key" id="open-explore">Open in Explore</button>' +
    (index < CHALLENGES.length - 1 ? '<button class="key go" id="next-challenge">Next challenge</button>' : "") +
    "</div>";

  document.querySelectorAll("#challenge .answers .key").forEach(b => {
    if (answer) {
      b.disabled = true;
      const chosen = challenge.kind === "predict" || b.dataset.answer === answer.value;
      if (chosen) b.classList.add(answer.right ? "right" : "wrong");
    }
    b.addEventListener("click", () => answerChallenge(challenge, solved, b.dataset.answer));
  });
  if (challenge.kind === "predict") {
    if (answer) {
      $("prediction").value = answer.value;
      $("prediction").disabled = true;
    } else {
      $("prediction").addEventListener("keydown", event => { if (event.key === "Enter") answerChallenge(challenge, solved, "predict"); });
    }
  }
  $("open-explore").addEventListener("click", () => {
    showView("explore");
    loadProgram(challenge.program, challenge.initial, challenge.domain, challenge.options || {});
  });
  if ($("next-challenge")) $("next-challenge").addEventListener("click", () => {
    app.challengeIndex += 1;
    renderChallenges();
  });
}

function answerChallenge(challenge, solved, value) {
  if (app.answers[app.challengeIndex]) return;
  let right;
  if (challenge.kind === "predict") {
    const text = $("prediction").value;
    try {
      right = normalizeAnswer(challenge, text) === solved.answer;
    } catch (error) {
      $("prediction-error").textContent = "Write an interval like [0, 10] or [100, inf], or a sign like +.";
      $("prediction-error").classList.remove("hidden");
      return;
    }
    value = text;
  } else {
    right = value === solved.answer;
  }
  app.answers[app.challengeIndex] = { value, right };
  localStorage.setItem("abstract-interpreter-answers", JSON.stringify(app.answers));
  renderChallenges();
}

function renderChallenges() {
  renderChallengeList();
  renderChallenge();
  renderScore();
}

function showView(name) {
  $("view-explore").classList.toggle("hidden", name !== "explore");
  $("view-challenges").classList.toggle("hidden", name !== "challenges");
  press($("tab-explore"), name === "explore");
  press($("tab-challenges"), name === "challenges");
  if (name === "challenges") renderChallenges();
}

function start() {
  $("examples").innerHTML = '<option value="" disabled>Pick an example</option>' +
    EXAMPLES.map((e, index) => '<option value="' + index + '">' + escapeHtml(e.name) + "</option>").join("");
  $("examples").addEventListener("change", () => {
    const e = EXAMPLES[Number($("examples").value)];
    loadProgram(e.program, e.initial, e.domain);
  });
  document.querySelectorAll("#domain .key").forEach(b => b.addEventListener("click", () => {
    setDomain(b.dataset.domain);
    runAnalysis();
  }));
  $("widening").addEventListener("click", () => {
    setOperators({ widening: !app.widening, narrowing: app.narrowing });
    runAnalysis();
  });
  $("narrowing").addEventListener("click", () => {
    setOperators({ widening: app.widening, narrowing: !app.narrowing });
    runAnalysis();
  });
  $("run").addEventListener("click", runAnalysis);
  $("source").addEventListener("keydown", event => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) runAnalysis();
  });
  $("first").addEventListener("click", () => goTo(0));
  $("previous").addEventListener("click", () => goTo(app.step - 1));
  $("next").addEventListener("click", () => goTo(app.step + 1));
  $("last").addEventListener("click", () => goTo(Infinity));
  $("slider").addEventListener("input", () => goTo(Number($("slider").value)));
  document.addEventListener("keydown", event => {
    if (["TEXTAREA", "INPUT", "SELECT"].includes(event.target.tagName)) return;
    if (event.key === "ArrowRight") goTo(app.step + 1);
    if (event.key === "ArrowLeft") goTo(app.step - 1);
  });
  $("tab-explore").addEventListener("click", () => showView("explore"));
  $("tab-challenges").addEventListener("click", () => showView("challenges"));
  const first = EXAMPLES[0];
  loadProgram(first.program, first.initial, first.domain);
  renderScore();
}

start();
