# CalcuPallets

Conteo rápido de pallets por rack, sincronizado entre PC y celular.

- **PC:** https://djtechcool-create.github.io/CALCUPALLETS/
- **Android:** [descargar CalcuPallets.apk](https://github.com/djtechcool-create/CALCUPALLETS/raw/main/docs/CalcuPallets.apk)

Capacidad de un rack = (posiciones × niveles + posiciones extra en piso) × 2.

## Puesta en marcha (una sola vez)

1. **Página:** en este repositorio, Settings → Pages → Source: **GitHub Actions**. Cada cambio en `main` se publica solo.
2. **Base de datos:** en https://console.firebase.google.com crea un proyecto y dentro una **Realtime Database** en modo bloqueado.
3. En la pestaña **Reglas** de la base, reemplaza todo por el contenido de [`database.rules.json`](database.rules.json) y publica.
4. Copia el link de la base en [`docs/config.js`](docs/config.js).

No hay usuarios: cualquiera que tenga el link puede ver y cambiar el conteo.

## Para desarrollar

- `docs/` es la app completa (la página). La app de Android solo abre esa página, así que los cambios llegan sin reinstalar.
- Pruebas: `node --test test/logic.test.mjs`
- APK: con `ANDROID_HOME`, `CALCU_KEYSTORE` y `CALCU_KEYSTORE_PASS` definidos, `gradle assembleRelease` dentro de `android/`, y copiar el resultado a `docs/CalcuPallets.apk`.
- La llave de firma no está aquí porque el repositorio es público. Sin ella, un APK nuevo obliga a desinstalar el anterior.
