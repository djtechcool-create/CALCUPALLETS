// Calculadora: suma, resta, multiplica y divide, con × y ÷ antes que + y −.
export function calcular(texto) {
  const t = texto.replace(/\s/g, "").replace(/[*xX]/g, "×").replace(/\//g, "÷").replace(/-/g, "−").replace(/,/g, ".");
  if (!/^\d*\.?\d+([+−×÷]\d*\.?\d+)*$/.test(t)) return null;
  const n = t.split(/[+−×÷]/).map(Number), ops = t.match(/[+−×÷]/g) || [];
  const suma = [n[0]];
  ops.forEach((o, i) => {
    const v = n[i + 1], u = suma.length - 1;
    if (o === "×") suma[u] *= v;
    else if (o === "÷") suma[u] /= v;
    else suma.push(o === "−" ? -v : v);
  });
  const r = suma.reduce((a, b) => a + b, 0);
  return Number.isFinite(r) ? Math.round(r * 1e6) / 1e6 : null;
}

const $ = (id) => document.getElementById(id);

export function iniciarCalculadora() {
  const dlg = $("d-calc"), campo = $("c-texto"), usar = $("c-usar");
  let destino = null;
  const pintar = () => {
    const r = calcular(campo.value);
    $("c-res").textContent = r === null ? "" : "= " + r.toLocaleString("es-MX", { maximumFractionDigits: 6 });
    const sirve = r !== null && Number.isInteger(r) && r >= 0;
    usar.disabled = !sirve;
    usar.textContent = sirve ? `Usar ${r.toLocaleString("es-MX")}` : "Usar resultado";
  };
  const poner = (v) => { campo.value = v; campo.scrollLeft = campo.scrollWidth; pintar(); };
  const igual = () => { const r = calcular(campo.value); if (r !== null) poner(String(r).replace("-", "−")); };
  $("c-teclas").onclick = (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    const v = campo.value;
    if (k === "C") poner("");
    else if (k === "⌫") poner(v.slice(0, -1));
    else if (k === "=") igual();
    // Dos signos seguidos: se queda el último.
    else if (/[+−×÷]/.test(k)) { if (v) poner(v.replace(/[+−×÷*/xX-]$/, "") + k); }
    else poner(v + k);
  };
  campo.oninput = pintar;
  dlg.querySelector("form").onsubmit = (e) => { e.preventDefault(); igual(); };
  usar.onclick = () => {
    destino.value = calcular(campo.value);
    destino.dispatchEvent(new Event("input"));
    dlg.close();
  };
  // Con un campo de destino aparece el botón para pasarle el resultado.
  return (input) => {
    destino = input || null;
    usar.hidden = !destino;
    poner(destino ? destino.value : "");
    dlg.showModal();
    campo.focus();
  };
}
