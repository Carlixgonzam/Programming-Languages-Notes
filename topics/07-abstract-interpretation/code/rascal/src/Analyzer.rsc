module Analyzer

import While;

data Abs;

data Domain = domain(
  Abs bottom,
  Abs top,
  Abs (int) constant,
  Abs (str, Abs, Abs) operation,
  Abs (str, Abs, Abs) restrict,
  Abs (Abs, Abs) lub,
  Abs (Abs, Abs) glb,
  bool (Abs, Abs) leq,
  Abs (Abs, Abs) widen,
  Abs (Abs, Abs) narrow,
  bool (Abs, int) contains
);

data State = unreachable() | reachable(map[str, Abs] values);

Abs lookup(str x, map[str, Abs] values, Domain d) = x in values ? values[x] : d.top;

State update(unreachable(), str _, Abs _, Domain _) = unreachable();
State update(reachable(values), str x, Abs a, Domain d)
  = a == d.bottom ? unreachable() : reachable(values + (x: a));

State lubState(unreachable(), State s, Domain _) = s;
State lubState(reachable(a), unreachable(), Domain _) = reachable(a);
State lubState(reachable(a), reachable(b), Domain d)
  = reachable((x: d.lub(a[x], b[x]) | x <- a, x in b));

State widenState(unreachable(), State s, Domain _) = s;
State widenState(reachable(a), unreachable(), Domain _) = reachable(a);
State widenState(reachable(a), reachable(b), Domain d)
  = reachable((x: d.widen(a[x], b[x]) | x <- a, x in b));

State narrowState(unreachable(), State _, Domain _) = unreachable();
State narrowState(reachable(_), unreachable(), Domain _) = unreachable();
State narrowState(reachable(a), reachable(b), Domain d)
  = reachable((x: d.narrow(lookup(x, a, d), lookup(x, b, d)) | x <- a + b));

bool leqState(unreachable(), State _, Domain _) = true;
bool leqState(reachable(_), unreachable(), Domain _) = false;
bool leqState(reachable(a), reachable(b), Domain d)
  = all(x <- b, d.leq(lookup(x, a, d), b[x]));

Abs eval(lit(n), map[str, Abs] _, Domain d) = d.constant(n);
Abs eval(var(x), map[str, Abs] values, Domain d) = lookup(x, values, d);
Abs eval(add(e1, e2), map[str, Abs] values, Domain d)
  = d.operation("+", eval(e1, values, d), eval(e2, values, d));
Abs eval(sub(e1, e2), map[str, Abs] values, Domain d)
  = d.operation("-", eval(e1, values, d), eval(e2, values, d));
Abs eval(mul(e1, e2), map[str, Abs] values, Domain d)
  = d.operation("*", eval(e1, values, d), eval(e2, values, d));

str negation("\<") = "\>=";
str negation("\<=") = "\>";
str negation("\>") = "\<=";
str negation("\>=") = "\<";
str negation("==") = "!=";
str negation("!=") = "==";

str mirror("\<") = "\>";
str mirror("\<=") = "\>=";
str mirror("\>") = "\<";
str mirror("\>=") = "\<=";
str mirror("==") = "==";
str mirror("!=") = "!=";

State refine(BExp b, bool truth, State s, Domain d)
  = s == unreachable() ? s : assume(b, truth, s.values, d);

State assume(tt(), bool truth, map[str, Abs] values, Domain _)
  = truth ? reachable(values) : unreachable();
State assume(ff(), bool truth, map[str, Abs] values, Domain _)
  = truth ? unreachable() : reachable(values);
State assume(neg(b), bool truth, map[str, Abs] values, Domain d)
  = refine(b, !truth, reachable(values), d);
State assume(and(b1, b2), bool truth, map[str, Abs] values, Domain d)
  = truth ? refine(b2, true, refine(b1, true, reachable(values), d), d)
          : lubState(refine(b1, false, reachable(values), d), refine(b2, false, reachable(values), d), d);
default State assume(BExp b, bool truth, map[str, Abs] values, Domain d) {
  <op, e1, e2> = parts(b);
  if (!truth) op = negation(op);
  Abs left = eval(e1, values, d);
  Abs right = eval(e2, values, d);
  Abs newLeft = d.restrict(op, left, right);
  Abs newRight = d.restrict(mirror(op), right, left);
  if (newLeft == d.bottom || newRight == d.bottom) return unreachable();
  State s = reachable(values);
  if (var(x) := e1) s = update(s, x, newLeft, d);
  if (var(y) := e2) s = update(s, y, newRight, d);
  return s;
}

State post(Cmd c, State s, Domain d) = s == unreachable() ? s : transfer(c, s.values, d);

State transfer(skip(), map[str, Abs] values, Domain _) = reachable(values);
State transfer(assign(x, e), map[str, Abs] values, Domain d)
  = update(reachable(values), x, eval(e, values, d), d);
State transfer(seq(c1, c2), map[str, Abs] values, Domain d)
  = post(c2, post(c1, reachable(values), d), d);
State transfer(ifC(b, c1, c2), map[str, Abs] values, Domain d)
  = lubState(post(c1, refine(b, true, reachable(values), d), d),
             post(c2, refine(b, false, reachable(values), d), d), d);
State transfer(whileC(b, c), map[str, Abs] values, Domain d)
  = refine(b, false, invariant(b, c, reachable(values), d), d);
State transfer(assertC(b), map[str, Abs] values, Domain d)
  = refine(b, true, reachable(values), d);

State loopStep(BExp b, Cmd c, State initial, State current, Domain d)
  = lubState(initial, post(c, refine(b, true, current, d), d), d);

State invariant(BExp b, Cmd c, State initial, Domain d) {
  State current = initial;
  while (true) {
    State next = loopStep(b, c, initial, current, d);
    if (leqState(next, current, d)) break;
    current = widenState(current, next, d);
  }
  while (true) {
    State next = narrowState(current, loopStep(b, c, initial, current, d), d);
    if (next == current) break;
    current = next;
  }
  return current;
}

list[BExp] alarms(skip(), State _, Domain _) = [];
list[BExp] alarms(assign(_, _), State _, Domain _) = [];
list[BExp] alarms(seq(c1, c2), State s, Domain d) = alarms(c1, s, d) + alarms(c2, post(c1, s, d), d);
list[BExp] alarms(ifC(b, c1, c2), State s, Domain d)
  = alarms(c1, refine(b, true, s, d), d) + alarms(c2, refine(b, false, s, d), d);
list[BExp] alarms(whileC(b, c), State s, Domain d)
  = alarms(c, refine(b, true, invariant(b, c, s, d), d), d);
list[BExp] alarms(assertC(b), State s, Domain d)
  = refine(b, false, s, d) == unreachable() ? [] : [b];

State analyze(Cmd c, map[str, Abs] initial, Domain d) = post(c, reachable(initial), d);

list[BExp] check(Cmd c, map[str, Abs] initial, Domain d) = alarms(c, reachable(initial), d);

bool sound(Cmd c, map[str, Abs] initial, Store input, Domain d) {
  State result = analyze(c, initial, d);
  if (result == unreachable()) return false;
  Store output = evalC(c, input);
  return all(x <- result.values, x in output, d.contains(result.values[x], output[x]));
}
