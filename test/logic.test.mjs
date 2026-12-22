import test from "node:test";
import assert from "node:assert/strict";
import { capacidad, totales, guardarRack, mover, borrarRack, siguienteLetra } from "../docs/logic.js";

const A = { name: "a", positions: 3, levels: 4, extra: 2 };
const base = guardarRack({}, "1", A);

test("capacidad de los ejemplos", () => {
  assert.equal(capacidad({ positions: 1, levels: 5, extra: 0 }), 10);
  assert.equal(capacidad(base[1]), 28);
});
test("meter y sacar respetan los límites", () => {
  const r = mover(base, "1", 28);
  assert.equal(r[1].count, 28);
  assert.throws(() => mover(r, "1", 1), /No caben/);
  assert.throws(() => mover(base, "1", -1), /No puedes sacar/);
  assert.throws(() => mover(base, "1", 1.5), /entero/);
  assert.throws(() => mover(base, "1", NaN), /entero/);
  assert.deepEqual(totales(mover(r, "1", -10)), { ocupados: 18, total: 28, libres: 10 });
});
test("racks: repetidos, muy chicos, editar sin tocar el conteo y quitar", () => {
  const r = mover(base, "1", 20);
  assert.throws(() => guardarRack(r, "2", A), /Ya existe/);
  assert.throws(() => guardarRack(r, "1", { ...A, editar: true, levels: 1 }), /caben 10/);
  assert.equal(guardarRack(r, "1", { ...A, editar: true, levels: 5 })[1].count, 20);
  assert.throws(() => guardarRack({}, "1", { ...A, editar: true }), /ya no existe/);
  assert.throws(() => guardarRack({}, "1", { ...A, levels: "" }), /Niveles/);
  assert.deepEqual(borrarRack(r, "1"), {});
  assert.equal(siguienteLetra(r), "B");
});
