// Reglas del conteo. Cada operación recibe los racks actuales y devuelve los nuevos,
// o lanza un Error con el mensaje para el usuario.
export const PALLETS_POR_HUECO = 2;
export const MAX = 9999;
export const MAX_CAJAS = 999999;

export const capacidad = (r) =>
  (r.positions * r.levels + r.extra) * PALLETS_POR_HUECO;

export function totales(racks) {
  let ocupados = 0, total = 0, cajas = 0;
  for (const r of Object.values(racks || {})) { ocupados += r.count; total += capacidad(r); cajas += r.boxes || 0; }
  return { ocupados, total, libres: total - ocupados, cajas };
}

export const ordenar = (racks) =>
  Object.entries(racks || {}).map(([id, r]) => ({ id, ...r }))
    .sort((a, b) => a.name.localeCompare(b.name, "es", { numeric: true }));

export function siguienteLetra(racks) {
  const usados = new Set(Object.values(racks || {}).map((r) => r.name));
  for (const l of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") if (!usados.has(l)) return l;
  return "";
}

const entero = (v, campo, max = MAX) => {
  const n = typeof v === "number" ? v : /^\d+$/.test(String(v).trim()) ? Number(v) : NaN;
  if (!Number.isInteger(n) || n < 0 || n > max) throw new Error(`${campo}: escribe un número entero de 0 a ${max}.`);
  return n;
};

const buscar = (racks, id) => {
  const r = racks && racks[id];
  if (!r) throw new Error("Ese rack ya no existe. Puede que lo hayan borrado en otro aparato.");
  return r;
};

// datos.count es opcional al editar: si no viene, se respeta el conteo que haya en ese momento.
export function guardarRack(racks, id, datos) {
  const previo = racks && racks[id];
  if (datos.editar) buscar(racks, id);
  const name = String(datos.name).trim().toUpperCase();
  if (!name) throw new Error("Escribe la letra o el nombre del rack.");
  if (name.length > 20) throw new Error("El nombre del rack es muy largo (máximo 20 letras).");
  for (const [otro, r] of Object.entries(racks || {}))
    if (otro !== id && r.name === name) throw new Error(`Ya existe un rack ${name}.`);
  const r = {
    name,
    positions: entero(datos.positions, "Posiciones"),
    levels: entero(datos.levels, "Niveles"),
    extra: entero(datos.extra, "Posiciones extra en piso"),
    count: datos.count === undefined ? (previo ? previo.count : 0) : entero(datos.count, "Pallets"),
  };
  if (previo && previo.boxes) r.boxes = previo.boxes;
  const cap = capacidad(r);
  if (cap === 0) throw new Error("El rack no tiene espacio para ningún pallet. Revisa posiciones y niveles.");
  if (r.count > cap) throw new Error(`Con esa medida caben ${cap} pallets y hay ${r.count}.`);
  return { ...racks, [id]: r };
}

export function mover(racks, id, delta) {
  const r = buscar(racks, id);
  const n = entero(Math.abs(delta), "Pallets");
  if (n === 0) throw new Error("Escribe cuántos pallets.");
  const count = r.count + delta;
  const libres = capacidad(r) - r.count;
  if (count < 0) throw new Error(`No puedes sacar ${n}: en el rack ${r.name} hay ${r.count}.`);
  if (delta > 0 && n > libres) throw new Error(`No caben ${n}: al rack ${r.name} le quedan ${libres} espacios.`);
  return { ...racks, [id]: { ...r, count } };
}

// Las cajas sueltas van aparte: no ocupan espacio de pallets.
// modo: 1 mete, -1 saca, 0 deja el total exacto.
export function cambiarCajas(racks, id, modo, cantidad) {
  const r = buscar(racks, id), hay = r.boxes || 0;
  const n = entero(cantidad, "Cajas", MAX_CAJAS);
  if (modo && n === 0) throw new Error("Escribe cuántas cajas.");
  if (modo < 0 && n > hay) throw new Error(`No puedes sacar ${n}: en el rack ${r.name} hay ${hay} cajas sueltas.`);
  const boxes = entero(modo ? hay + modo * n : n, "Total de cajas", MAX_CAJAS);
  return { ...racks, [id]: { ...r, boxes } };
}

export function borrarRack(racks, id) {
  buscar(racks, id);
  const { [id]: _, ...resto } = racks;
  return resto;
}
