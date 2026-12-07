module Intervals

import While;
import Analyzer;

data Bound = minusInf() | finite(int n) | plusInf();

data Abs = empty() | range(Bound low, Bound high);

bool lessEq(minusInf(), Bound _) = true;
bool lessEq(finite(_), minusInf()) = false;
bool lessEq(finite(a), finite(b)) = a <= b;
bool lessEq(finite(_), plusInf()) = true;
bool lessEq(plusInf(), Bound b) = b == plusInf();

Bound smaller(Bound a, Bound b) = lessEq(a, b) ? a : b;
Bound larger(Bound a, Bound b) = lessEq(a, b) ? b : a;

Bound addBound(finite(a), finite(b)) = finite(a + b);
Bound addBound(minusInf(), Bound _) = minusInf();
Bound addBound(finite(_), minusInf()) = minusInf();
Bound addBound(plusInf(), Bound _) = plusInf();
Bound addBound(finite(_), plusInf()) = plusInf();

Bound negBound(minusInf()) = plusInf();
Bound negBound(finite(a)) = finite(-a);
Bound negBound(plusInf()) = minusInf();

int signOfBound(minusInf()) = -1;
int signOfBound(plusInf()) = 1;
int signOfBound(finite(a)) = a < 0 ? -1 : (a == 0 ? 0 : 1);

Bound mulBound(finite(a), finite(b)) = finite(a * b);
default Bound mulBound(Bound a, Bound b) {
  int s = signOfBound(a) * signOfBound(b);
  if (s == 0) return finite(0);
  return s > 0 ? plusInf() : minusInf();
}

Abs interval(Bound low, Bound high) = lessEq(low, high) ? range(low, high) : empty();

Abs constant(int n) = range(finite(n), finite(n));

Abs intervalOperation(str _, empty(), Abs _) = empty();
Abs intervalOperation(str _, range(_, _), empty()) = empty();
Abs intervalOperation("+", range(a, b), range(c, d)) = range(addBound(a, c), addBound(b, d));
Abs intervalOperation("-", range(a, b), range(c, d)) = range(addBound(a, negBound(d)), addBound(b, negBound(c)));
Abs intervalOperation("*", range(a, b), range(c, d)) {
  list[Bound] products = [mulBound(a, c), mulBound(a, d), mulBound(b, c), mulBound(b, d)];
  Bound low = products[0];
  Bound high = products[0];
  for (p <- products) {
    low = smaller(low, p);
    high = larger(high, p);
  }
  return range(low, high);
}

Abs intervalLub(empty(), Abs b) = b;
Abs intervalLub(range(a, b), empty()) = range(a, b);
Abs intervalLub(range(a, b), range(c, d)) = range(smaller(a, c), larger(b, d));

Abs intervalGlb(empty(), Abs _) = empty();
Abs intervalGlb(range(_, _), empty()) = empty();
Abs intervalGlb(range(a, b), range(c, d)) = interval(larger(a, c), smaller(b, d));

bool intervalLeq(empty(), Abs _) = true;
bool intervalLeq(range(_, _), empty()) = false;
bool intervalLeq(range(a, b), range(c, d)) = lessEq(c, a) && lessEq(b, d);

Abs intervalWiden(empty(), Abs b) = b;
Abs intervalWiden(range(a, b), empty()) = range(a, b);
Abs intervalWiden(range(a, b), range(c, d))
  = range(lessEq(a, c) ? a : minusInf(), lessEq(d, b) ? b : plusInf());

Abs intervalNarrow(empty(), Abs _) = empty();
Abs intervalNarrow(range(_, _), empty()) = empty();
Abs intervalNarrow(range(a, b), range(c, d))
  = range(a == minusInf() ? c : a, b == plusInf() ? d : b);

Abs intervalRestrict(str _, empty(), Abs _) = empty();
Abs intervalRestrict(str _, range(_, _), empty()) = empty();
Abs intervalRestrict("\<", Abs a, range(_, d)) = intervalGlb(a, range(minusInf(), addBound(d, finite(-1))));
Abs intervalRestrict("\<=", Abs a, range(_, d)) = intervalGlb(a, range(minusInf(), d));
Abs intervalRestrict("\>", Abs a, range(c, _)) = intervalGlb(a, range(addBound(c, finite(1)), plusInf()));
Abs intervalRestrict("\>=", Abs a, range(c, _)) = intervalGlb(a, range(c, plusInf()));
Abs intervalRestrict("==", Abs a, Abs b) = intervalGlb(a, b);
Abs intervalRestrict("!=", range(a, b), range(c, d)) {
  if (c != d) return range(a, b);
  if (a == c) a = addBound(a, finite(1));
  if (b == c) b = addBound(b, finite(-1));
  return interval(a, b);
}

bool intervalContains(empty(), int _) = false;
bool intervalContains(range(a, b), int n) = lessEq(a, finite(n)) && lessEq(finite(n), b);

public Domain intervals = domain(empty(), range(minusInf(), plusInf()), constant,
                                 intervalOperation, intervalRestrict, intervalLub, intervalGlb,
                                 intervalLeq, intervalWiden, intervalNarrow, intervalContains);

str showBound(minusInf()) = "-∞";
str showBound(plusInf()) = "+∞";
str showBound(finite(n)) = "<n>";

str show(empty()) = "⊥";
str show(range(a, b)) = "[<showBound(a)>, <showBound(b)>]";

Abs between(int a, int b) = range(finite(a), finite(b));

test bool addition() = intervalOperation("+", between(1, 3), between(10, 20)) == between(11, 23);
test bool subtraction() = intervalOperation("-", between(1, 3), between(10, 20)) == between(-19, -7);
test bool multiplication() = intervalOperation("*", between(-2, 3), between(4, 5)) == between(-10, 15);
test bool infiniteTimesZero() = intervalOperation("*", range(finite(0), plusInf()), between(0, 0)) == between(0, 0);
test bool widenJumps() = intervalWiden(between(0, 0), between(0, 1)) == range(finite(0), plusInf());
test bool narrowRecovers() = intervalNarrow(range(finite(0), plusInf()), between(0, 10)) == between(0, 10);

test bool countUpInvariant()
  = invariant(lt(var("i"), lit(10)), assign("i", add(var("i"), lit(1))), reachable(("i": constant(0))), intervals)
    == reachable(("i": between(0, 10)));
test bool countUpExact() = analyze(countUp, (), intervals).values["i"] == between(10, 10);

test bool absoluteProved() = check(absolute, (), intervals) == [];

Cmd countDown = cmd("x := 5; while x \> 0 do { x := x - 2 }");
Cmd countDownChecked = seq(countDown, assertC(eq(var("x"), lit(0))));
test bool countDownEndsAt() = analyze(countDown, (), intervals).values["x"] == between(-1, 0);
test bool countDownRealAlarm() = [eq(var("x"), lit(0))] := check(countDownChecked, (), intervals);
test bool assertRefines() = analyze(countDownChecked, (), intervals).values["x"] == between(0, 0);

test bool factorialSound()
  = all(n <- [0..8], sound(factorial, ("n": between(0, 7)), ("n": n), intervals));
