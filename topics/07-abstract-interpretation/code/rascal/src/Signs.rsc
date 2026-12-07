module Signs

import While;
import Analyzer;

data Abs = noSign() | negative() | zero() | positive() | anySign();

set[Abs] atoms(noSign()) = {};
set[Abs] atoms(anySign()) = {negative(), zero(), positive()};
default set[Abs] atoms(Abs a) = {a};

Abs fromAtoms(set[Abs] s) {
  if (s == {}) return noSign();
  if ({a} := s) return a;
  return anySign();
}

Abs signOf(int n) = n < 0 ? negative() : (n == 0 ? zero() : positive());

Abs flipSign(negative()) = positive();
Abs flipSign(zero()) = zero();
Abs flipSign(positive()) = negative();

set[Abs] addAtoms(Abs x, Abs y) {
  if (x == zero()) return {y};
  if (y == zero() || x == y) return {x};
  return {negative(), zero(), positive()};
}

set[Abs] mulAtoms(Abs x, Abs y) {
  if (x == zero() || y == zero()) return {zero()};
  return x == y ? {positive()} : {negative()};
}

set[Abs] atomResult("+", Abs x, Abs y) = addAtoms(x, y);
set[Abs] atomResult("-", Abs x, Abs y) = addAtoms(x, flipSign(y));
set[Abs] atomResult("*", Abs x, Abs y) = mulAtoms(x, y);

Abs signOperation(str op, Abs a, Abs b)
  = fromAtoms({r | x <- atoms(a), y <- atoms(b), r <- atomResult(op, x, y)});

int rank(negative()) = -1;
int rank(zero()) = 0;
int rank(positive()) = 1;

bool possible("\<", Abs x, Abs y) = rank(x) < rank(y) || (x == y && x != zero());
bool possible("\<=", Abs x, Abs y) = rank(x) <= rank(y);
bool possible("\>", Abs x, Abs y) = possible("\<", y, x);
bool possible("\>=", Abs x, Abs y) = rank(x) >= rank(y);
bool possible("==", Abs x, Abs y) = x == y;
bool possible("!=", Abs x, Abs y) = !(x == zero() && y == zero());

Abs signRestrict(str op, Abs a, Abs b)
  = fromAtoms({x | x <- atoms(a), any(y <- atoms(b), possible(op, x, y))});

Abs signLub(Abs a, Abs b) = fromAtoms(atoms(a) + atoms(b));
Abs signGlb(Abs a, Abs b) = fromAtoms(atoms(a) & atoms(b));
bool signLeq(Abs a, Abs b) = atoms(a) <= atoms(b);
bool signContains(Abs a, int n) = signOf(n) in atoms(a);

public Domain signs = domain(noSign(), anySign(), signOf, signOperation, signRestrict,
                             signLub, signGlb, signLeq, signLub, signGlb, signContains);

str show(noSign()) = "⊥";
str show(negative()) = "-";
str show(zero()) = "0";
str show(positive()) = "+";
str show(anySign()) = "⊤";

test bool minusTimesMinus() = signOperation("*", negative(), negative()) == positive();
test bool plusPlusMinus() = signOperation("+", positive(), negative()) == anySign();
test bool lessThanZero() = signRestrict("\<", anySign(), zero()) == negative();
test bool impossibleCondition() = signRestrict("\>", negative(), positive()) == noSign();

test bool factorialStaysPositive()
  = analyze(factorial, ("n": positive()), signs).values["f"] == positive();
test bool factorialSound() = all(n <- [0..8], sound(factorial, ("n": signOf(n)), ("n": n), signs));

test bool absoluteFalseAlarm() = [ge(var("y"), lit(0))] := check(absolute, (), signs);
test bool absoluteIsSafe() = all(x <- [-5..6], evalC(absolute, ("x": x))["y"] >= 0);
