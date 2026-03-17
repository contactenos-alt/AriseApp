# AriseApp

AriseApp es una PWA de hábitos gamificada y ahora incluye un wrapper Android nativo (WebView) para generar APK.

## Ejecutar en navegador

```bash
python3 -m http.server 4173
```

Abre `http://localhost:4173`.

## Generar APK (WebView)

Se agregó un proyecto Android en `android-webview/` que carga la app local desde `assets/www`.

### 1) Sincroniza los assets web dentro del proyecto Android

```bash
./scripts/sync-android-assets.sh
```

### 2) Abrir y compilar con Android Studio

1. Abre Android Studio
2. `Open` → selecciona `android-webview/`
3. Espera sync de Gradle
4. `Build > Build Bundle(s) / APK(s) > Build APK(s)`

APK de salida esperado:

`android-webview/app/build/outputs/apk/debug/app-debug.apk`

### 3) Compilar por terminal (si tienes Android SDK configurado)

```bash
cd android-webview
./gradlew assembleDebug
```

## Notas

- El wrapper usa `WebViewAssetLoader` con origen seguro `https://appassets.androidplatform.net`.
- Esto permite mantener la app offline y sin backend.
- Cada vez que cambies `index.html`, `styles.css`, `app.js`, `manifest.json` o `service-worker.js`, vuelve a ejecutar `./scripts/sync-android-assets.sh`.
