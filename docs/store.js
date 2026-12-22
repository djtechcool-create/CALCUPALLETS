// Guarda los datos: en Firebase si hay link en config.js, o en este aparato si no.
const LOCAL = "calcupallets-local";
const MAX_HISTORIAL = 60;

export function crearStore(url, { onDatos, onConexion, onError }) {
  return url ? nube(url, onDatos, onConexion, onError) : local(onDatos, onConexion);
}

const leerLocal = () => {
  try { return JSON.parse(localStorage.getItem(LOCAL)) || {}; } catch { return {}; }
};

function local(onDatos, onConexion) {
  let d = { racks: {}, moves: [], ...leerLocal() };
  const emitir = () => onDatos({ racks: d.racks, moves: [...d.moves].reverse() });
  onConexion("local");
  emitir();
  return {
    async aplicar(op, mov) {
      const racks = op(d.racks);
      d = { racks, moves: [...d.moves, { ...mov(racks, d.racks), t: Date.now() }].slice(-MAX_HISTORIAL) };
      localStorage.setItem(LOCAL, JSON.stringify(d));
      emitir();
    },
  };
}

function nube(url, onDatos, onConexion, onError) {
  const raiz = firebase.initializeApp({ databaseURL: url }).database().ref("calcupallets");
  const refRacks = raiz.child("racks"), refMoves = raiz.child("moves");
  let racks = null, moves = [];
  const emitir = () => racks && onDatos({ racks, moves });
  const fallo = (e) => onError(e);

  onConexion("conectando");
  firebase.database().ref(".info/connected").on("value", (s) => onConexion(s.val() ? "ok" : "conectando"));
  // Si hubo captura en modo de prueba y la nube está vacía, se sube una sola vez.
  const previo = leerLocal();
  if (previo.racks && Object.keys(previo.racks).length) {
    refRacks.transaction((actual) => actual || previo.racks)
      .then(() => localStorage.removeItem(LOCAL)).catch(fallo);
  }
  refRacks.on("value", (s) => { racks = s.val() || {}; emitir(); }, fallo);
  refMoves.limitToLast(MAX_HISTORIAL).on("value", (s) => {
    moves = [];
    s.forEach((m) => { moves.unshift(m.val()); });
    emitir();
  }, fallo);

  return {
    // La transacción se repite con el dato real del servidor si alguien más lo cambió,
    // así dos aparatos a la vez nunca se pisan el conteo.
    async aplicar(op, mov) {
      let error, antes;
      const res = await refRacks.transaction((actual) => {
        error = null;
        antes = actual || {};
        try { return op(antes); } catch (e) { error = e; return actual; }
      }, undefined, false);
      if (error) throw error;
      await refMoves.push({ ...mov(res.snapshot.val() || {}, antes), t: firebase.database.ServerValue.TIMESTAMP });
    },
  };
}
