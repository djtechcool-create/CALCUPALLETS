import test from "node:test";
import assert from "node:assert/strict";
import { calcular } from "../docs/calc.js";

test("calculadora", () => {
  for (const [t, r] of [["4×10+6", 46], ["2+3×4", 14], ["20−5−5", 10], ["100/8", 12.5], ["3*5x2", 30], ["0.1+0.2", 0.3], ["5−8", -3], ["12", 12]])
    assert.equal(calcular(t), r, t);
  for (const t of ["", "5+", "×5", "5++5", "5÷0", "abc", "1.2.3"]) assert.equal(calcular(t), null, t);
});
