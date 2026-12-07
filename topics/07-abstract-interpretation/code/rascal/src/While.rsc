module While

import ParseTree;

layout Layout = [\ \t\n]* !>> [\ \t\n];
keyword Reserved = "if" | "then" | "else" | "while" | "do" | "skip" | "assert"
                 | "true" | "false" | "not" | "and";
lexical Var = ([a-z][a-z0-9]* !>> [a-z0-9]) \ Reserved;
lexical Num = [0-9]+ !>> [0-9];

start syntax C
  = assign: Var ":=" E
  | skip: "skip"
  | ifC: "if" B "then" "{" C "}" "else" "{" C "}"
  | whileC: "while" B "do" "{" C "}"
  | assertC: "assert" B
  > right seq: C ";" C
  ;

syntax E
  = lit: Num
  | var: Var
  | bracket "(" E ")"
  > left mul: E "*" E
  > left (add: E "+" E | sub: E "-" E)
  ;

syntax B
  = tt: "true" | ff: "false"
  | lt: E "\<" E | le: E "\<=" E
  | gt: E "\>" E | ge: E "\>=" E
  | eq: E "==" E
  | neg: "not" B
  | bracket "(" B ")"
  > left and: B "and" B
  ;

data Cmd = assign(str x, Exp e) | skip() | ifC(BExp b, Cmd c1, Cmd c2)
         | whileC(BExp b, Cmd c) | assertC(BExp b) | seq(Cmd c1, Cmd c2);

data Exp = lit(int n) | var(str x)
         | add(Exp e1, Exp e2) | sub(Exp e1, Exp e2) | mul(Exp e1, Exp e2);

data BExp = tt() | ff()
          | lt(Exp e1, Exp e2) | le(Exp e1, Exp e2)
          | gt(Exp e1, Exp e2) | ge(Exp e1, Exp e2)
          | eq(Exp e1, Exp e2)
          | neg(BExp b) | and(BExp b1, BExp b2);

alias Store = map[str, int];

public Cmd cmd(str src) = implode(#Cmd, parse(#start[C], src).top);

tuple[str, Exp, Exp] parts(lt(a, b)) = <"\<", a, b>;
tuple[str, Exp, Exp] parts(le(a, b)) = <"\<=", a, b>;
tuple[str, Exp, Exp] parts(gt(a, b)) = <"\>", a, b>;
tuple[str, Exp, Exp] parts(ge(a, b)) = <"\>=", a, b>;
tuple[str, Exp, Exp] parts(eq(a, b)) = <"==", a, b>;

bool compare("\<", int x, int y) = x < y;
bool compare("\<=", int x, int y) = x <= y;
bool compare("\>", int x, int y) = x > y;
bool compare("\>=", int x, int y) = x >= y;
bool compare("==", int x, int y) = x == y;

int evalE(lit(n), Store _) = n;
int evalE(var(x), Store s) = s[x];
int evalE(add(a, b), Store s) = evalE(a, s) + evalE(b, s);
int evalE(sub(a, b), Store s) = evalE(a, s) - evalE(b, s);
int evalE(mul(a, b), Store s) = evalE(a, s) * evalE(b, s);

bool evalB(tt(), Store _) = true;
bool evalB(ff(), Store _) = false;
bool evalB(neg(b), Store s) = !evalB(b, s);
bool evalB(and(b1, b2), Store s) = evalB(b1, s) && evalB(b2, s);
default bool evalB(BExp b, Store s) {
  <op, e1, e2> = parts(b);
  return compare(op, evalE(e1, s), evalE(e2, s));
}

Store evalC(skip(), Store s) = s;
Store evalC(assign(x, e), Store s) = s + (x: evalE(e, s));
Store evalC(seq(c1, c2), Store s) = evalC(c2, evalC(c1, s));
Store evalC(ifC(b, c1, c2), Store s) = evalB(b, s) ? evalC(c1, s) : evalC(c2, s);
Store evalC(w:whileC(b, c), Store s) = evalB(b, s) ? evalC(w, evalC(c, s)) : s;
Store evalC(assertC(b), Store s) {
  if (!evalB(b, s)) throw "assertion failed";
  return s;
}

public Cmd countUp = cmd("i := 0; while i \< 10 do { i := i + 1 }");
public Cmd factorial = cmd("f := 1; while n \> 0 do { f := f * n; n := n - 1 }");
public Cmd absolute = cmd("if x \< 0 then { y := 0 - x } else { y := x }; assert y \>= 0");

test bool countUpEnds() = evalC(countUp, ()) == ("i": 10);
test bool factorialOfFive() = evalC(factorial, ("n": 5))["f"] == 120;
test bool absoluteOfNegative() = evalC(absolute, ("x": -7))["y"] == 7;
test bool precedence() = evalE(implode(#Exp, parse(#E, "1 + 2 * 3")), ()) == 7;
