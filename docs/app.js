import { capacidad, totales, ordenar, siguienteLetra, guardarRack, mover, cambiarCajas, borrarRack } from "./logic.js";
import { crearStore } from "./store.js";
import { iniciarCalculadora } from "./calc.js";

const $ = (id) => document.getElementById(id);
const num = (n) => n.toLocaleString("es-MX");
const leer = (id) => $(id).value.trim();
let racks = {}, listo = false, conexion = "";

// El texto siempre entra con textContent: la base es abierta y no se confía en su contenido.
function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}
const pct = (a, b) => (b ? Math.min(100, (a / b) * 100) : 0) + "%";
const s = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;

function tarjeta(r) {
  const cap = capacidad(r), art = el("article");
  const cab = el("div", "cab");
  const nombre = el("h3", r.name.length > 3 ? "largo" : "", r.name);
  nombre.setAttribute("aria-label", "Rack " + r.name);
  const cifra = el("p", "cifra");
  cifra.append(el("b", "", num(r.count)), el("span", "", " de " + num(cap)));
  const editar = el("button", "editar", "Editar");
  editar.setAttribute("aria-label", "Editar rack " + r.name);
  editar.onclick = () => abrirRack(r);
  cab.append(nombre, cifra, editar);
  const viga = el("div", "viga"), i = el("i");
  i.style.width = pct(r.count, cap);
  viga.append(i);
  const medida = `${s(r.positions, "posición", "posiciones")} × ${s(r.levels, "nivel", "niveles")}` +
    (r.extra ? ` + ${num(r.extra)} extra en piso` : "");
  const libres = cap - r.count;
  const info = el("p", "info");
  info.append(el("span", "", medida), el("b", "", libres ? s(libres, "libre", "libres") : "Lleno"));
  const cajas = el("button", "cajas");
  cajas.append(el("span", "", "Cajas sueltas"), el("b", "", num(r.boxes || 0)), el("span", "cambiar", "Meter o sacar"));
  cajas.setAttribute("aria-label", `Cajas sueltas del rack ${r.name}: ${num(r.boxes || 0)}. Cambiar`);
  cajas.onclick = () => abrirCajas(r.id);
  const bot = el("div", "botones");
  const sacar = el("button", "saca", "− Sacar pallets"), meter = el("button", "mete", "+ Meter pallets");
  sacar.setAttribute("aria-label", "Sacar pallets del rack " + r.name);
  meter.setAttribute("aria-label", "Meter pallets al rack " + r.name);
  sacar.disabled = !r.count; meter.disabled = !libres;
  sacar.onclick = () => abrirMover(r.id, -1);
  meter.onclick = () => abrirMover(r.id, 1);
  bot.append(sacar, meter);
  art.append(cab, viga, info, bot, cajas);
  return art;
}

const textoMov = (m) => ({
  entrada: `Entraron ${num(Math.abs(m.delta))}`, salida: `Salieron ${num(Math.abs(m.delta))}`,
  "cajas-entrada": `Entraron ${s(Math.abs(m.delta), "caja", "cajas")}`, "cajas-salida": `Salieron ${s(Math.abs(m.delta), "caja", "cajas")}`,
  "cajas-ajuste": "Total de cajas corregido", alta: "Rack agregado", baja: "Rack quitado", ajuste: "Rack modificado",
}[m.type] || "Cambio");

function pintar(d) {
  racks = d.racks; listo = true;
  const t = totales(racks);
  $("t-ocupados").textContent = num(t.ocupados);
  $("t-total").textContent = num(t.total);
  $("t-libres").textContent = num(t.libres);
  $("t-cajas").textContent = num(t.cajas);
  $("t-barra").style.width = pct(t.ocupados, t.total);
  const lista = ordenar(racks);
  $("vacio").hidden = lista.length > 0;
  $("racks").replaceChildren(...lista.map(tarjeta));
  $("sin-mov").hidden = d.moves.length > 0;
  $("moves").replaceChildren(...d.moves.map((m) => {
    const li = el("li");
    const hora = new Date(m.t).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    li.append(el("b", "", m.rack), el("span", m.type, textoMov(m)), el("span", "queda", m.type === "baja" ? "" : `quedan ${num(m.count)}`), el("time", "", hora));
    return li;
  }));
  if (actual && $("d-mover").open) previaMover();
  if (rackCajas && $("d-cajas").open) estadoCajas();
  bloquear();
}

// Sin conexión se puede mirar pero no cambiar, para que el conteo nunca quede distinto entre aparatos.
function bloquear() {
  document.body.classList.toggle("bloqueado", !listo || conexion === "conectando");
  $("nuevo").disabled = !listo;
}
function estado(c) {
  conexion = c;
  const e = $("conexion");
  e.className = c;
  e.textContent = { ok: "Sincronizado", conectando: "Sin conexión", local: "Modo de prueba" }[c];
  if (c === "local") avisar("Modo de prueba: lo que captures se guarda solo en este aparato hasta conectar Firebase.");
  bloquear();
}
function avisar(t) { $("aviso").textContent = t; $("aviso").hidden = !t; }

let ocupado = false;
async function enviar(dlg, op, mov) {
  if (ocupado) return;
  const err = dlg.querySelector(".error"), botones = dlg.querySelectorAll(".acciones .principal, #m-ok, .borrar, .guardar");
  if (conexion === "conectando") { err.textContent = "Sin conexión. Espera a que vuelva el internet para guardar."; return; }
  err.textContent = "";
  ocupado = true;
  botones.forEach((b) => (b.disabled = true));
  try { await store.aplicar(op, mov); dlg.close(); }
  catch (e) { err.textContent = /permission/i.test(e.message) ? "Firebase no permitió guardar. Revisa las reglas de la base de datos." : e.message; }
  finally {
    ocupado = false;
    botones.forEach((b) => (b.disabled = false));
    if ($("d-mover").open) previaMover();
    if ($("d-cajas").open) estadoCajas();
  }
}

let actual = null;
function abrirMover(id, signo) {
  actual = { id, signo };
  $("m-n").value = "";
  $("d-mover").querySelector(".error").textContent = "";
  $("m-ok").className = $("d-mover").className = signo > 0 ? "mete" : "saca";
  previaMover();
  $("d-mover").showModal();
  $("m-n").focus();
}
function previaMover() {
  const r = racks[actual.id];
  if (!r) { $("d-mover").close(); return; }
  const cap = capacidad(r), tope = actual.signo > 0 ? cap - r.count : r.count;
  $("m-titulo").textContent = (actual.signo > 0 ? "Meter pallets al rack " : "Sacar pallets del rack ") + r.name;
  $("m-estado").textContent = `Hay ${num(r.count)} de ${num(cap)}`;
  $("m-rapidos").replaceChildren(...[...new Set([1, 5, 10, 20].filter((n) => n < tope)), tope].filter((n) => n > 0).map((n) => {
    const b = el("button", "", n === tope ? `${actual.signo > 0 ? "Llenar el rack" : "Vaciar el rack"} (${num(n)})` : num(n));
    if (n === tope) b.className = "todo";
    b.type = "button";
    b.onclick = () => { $("m-n").value = n; previaMover(); };
    return b;
  }));
  const v = leer("m-n");
  // El botón dice exactamente qué va a pasar y no se puede tocar si la cantidad no es válida.
  let t = "", vale = false;
  if (v) try { t = `Quedarán ${num(mover(racks, actual.id, actual.signo * Number(v))[actual.id].count)} de ${num(cap)}`; vale = true; } catch (e) { t = e.message; }
  $("m-previa").textContent = t;
  const verbo = actual.signo > 0 ? "Meter" : "Sacar";
  $("m-ok").textContent = vale ? `${verbo} ${s(Number(v), "pallet", "pallets")}` : `${verbo} pallets`;
  $("m-ok").disabled = ocupado || !vale;
}
$("m-n").oninput = previaMover;
$("m-cajas").onclick = () => { $("d-mover").close(); abrirCajas(actual.id); };
$("d-mover").querySelector("form").onsubmit = (ev) => {
  ev.preventDefault();
  const { id, signo } = actual, delta = signo * Number(leer("m-n"));
  enviar($("d-mover"), (r) => mover(r, id, delta),
    (r) => ({ type: signo > 0 ? "entrada" : "salida", rack: r[id].name, delta, count: r[id].count }));
};

let rackCajas = null;
function estadoCajas() {
  const r = racks[rackCajas];
  if (!r) { $("d-cajas").close(); return; }
  $("k-titulo").textContent = "Cajas sueltas del rack " + r.name;
  $("k-estado").textContent = `Hay ${s(r.boxes || 0, "caja", "cajas")}. No cuentan como pallets.`;
  const v = leer("k-n");
  let aviso = "";
  $("d-cajas").querySelectorAll(".guardar").forEach((b) => {
    const modo = Number(b.dataset.modo);
    let vale = false;
    if (v) try { cambiarCajas(racks, rackCajas, modo, v); vale = true; } catch (e) { if (modo >= 0 || r.boxes) aviso = aviso || e.message; }
    const n = vale ? s(Number(v), "caja", "cajas") : "cajas";
    b.textContent = modo > 0 ? `Meter ${n}` : modo < 0 ? `Sacar ${n}` : vale ? `Corregir: dejar el total en ${num(Number(v))}` : "Corregir el total";
    b.disabled = ocupado || !vale;
  });
  $("k-previa").textContent = aviso;
}
function abrirCajas(id) {
  rackCajas = id;
  $("k-n").value = "";
  $("d-cajas").querySelector(".error").textContent = "";
  estadoCajas();
  $("d-cajas").showModal();
  $("k-n").focus();
}
function guardarCajas(modo) {
  const id = rackCajas, n = leer("k-n"), de = (racks) => (racks[id] && racks[id].boxes) || 0;
  enviar($("d-cajas"), (r) => cambiarCajas(r, id, modo, n), (r, antes) => ({
    type: { 1: "cajas-entrada", "-1": "cajas-salida", 0: "cajas-ajuste" }[modo],
    rack: r[id].name, delta: de(r) - de(antes), count: de(r),
  }));
}
$("k-n").oninput = estadoCajas;
$("d-cajas").querySelectorAll(".guardar").forEach((b) => (b.onclick = () => guardarCajas(Number(b.dataset.modo))));
$("d-cajas").querySelector("form").onsubmit = (ev) => ev.preventDefault(); // la flecha del teclado no guarda: hay que elegir Meter o Sacar

let editando = null;
function abrirRack(r) {
  editando = r || null;
  $("r-titulo").textContent = r ? "Editar rack " + r.name : "Agregar rack";
  $("r-name").value = r ? r.name : siguienteLetra(racks);
  for (const k of ["positions", "levels", "extra", "count"]) $("r-" + k).value = r ? r[k] : k === "positions" || k === "levels" ? "" : 0;
  $("r-borrar").hidden = !r;
  $("r-borrar").textContent = "Quitar este rack";
  $("d-rack").querySelector(".error").textContent = "";
  previaRack();
  $("d-rack").showModal();
  $(r ? "r-count" : "r-positions").focus();
}
function previaRack() {
  const [p, n, x] = ["r-positions", "r-levels", "r-extra"].map((k) => Number(leer(k)) || 0);
  $("r-previa").textContent = `(${num(p)} × ${num(n)} + ${num(x)}) × 2 = caben ${num(capacidad({ positions: p, levels: n, extra: x }))} pallets`;
}
for (const k of ["positions", "levels", "extra"]) $("r-" + k).oninput = previaRack;
$("nuevo").onclick = () => abrirRack();
$("d-rack").querySelector("form").onsubmit = (ev) => {
  ev.preventDefault();
  const previo = editando, id = previo ? previo.id : "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const datos = { editar: !!previo, name: leer("r-name"), positions: leer("r-positions"), levels: leer("r-levels"), extra: leer("r-extra") || 0 };
  // El conteo solo se manda si la persona lo cambió; así no pisa un movimiento hecho en otro aparato.
  if (!previo || leer("r-count") !== String(previo.count)) datos.count = leer("r-count") || 0;
  enviar($("d-rack"), (r) => guardarRack(r, id, datos),
    (r, antes) => ({ type: previo ? "ajuste" : "alta", rack: r[id].name, delta: r[id].count - (antes[id] ? antes[id].count : 0), count: r[id].count }));
};
$("r-borrar").onclick = () => {
  const { id, name } = editando, b = $("r-borrar"), hay = racks[id] ? racks[id].count : 0, sueltas = (racks[id] && racks[id].boxes) || 0;
  const pregunta = `Toca otra vez para quitar el rack ${name}` + (hay ? ` con ${num(hay)} pallets` : "") + (sueltas ? ` y ${num(sueltas)} cajas sueltas` : "");
  if (b.textContent !== pregunta) { b.textContent = pregunta; return; }
  enviar($("d-rack"), (r) => borrarRack(r, id), (_, antes) => ({ type: "baja", rack: name, delta: -(antes[id] ? antes[id].count : 0), count: 0 }));
};
const abrirCalc = iniciarCalculadora();
$("abrir-calc").onclick = () => abrirCalc();
document.querySelectorAll(".con-calc").forEach((b) => (b.onclick = () => abrirCalc($(b.dataset.para))));
document.querySelectorAll(".cerrar").forEach((b) => (b.onclick = () => b.closest("dialog").close()));

// La app de Android llama esto con el botón "atrás".
window.cerrarDialogo = () => {
  const d = [...document.querySelectorAll("dialog[open]")].pop(); // la calculadora va encima
  if (d) d.close();
  return !!d;
};
if (navigator.userAgent.includes("CalcuPalletsApp")) $("descarga").hidden = true;

bloquear();
const store = crearStore(window.FIREBASE_URL, {
  onDatos: pintar, onConexion: estado,
  onError: () => avisar("No se pudo leer la base de datos. Revisa el link y las reglas de Firebase."),
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
