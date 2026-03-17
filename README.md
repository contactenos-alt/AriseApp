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

## Compilar en Codemagic (desde Git)

Este repo ya incluye `codemagic.yaml` con dos workflows:

- `ariseapp-android-debug`: genera APK debug en cada push.
- `ariseapp-android-release-signed`: genera APK release firmado cuando creas un tag `v*`.

### Pasos en Codemagic

1. Conecta tu repositorio Git en Codemagic.
2. Selecciona build config from repository (`codemagic.yaml`).
3. Ejecuta workflow `ariseapp-android-debug` para validar pipeline.

### Firma para release (opcional)

Para usar el workflow release firmado:

1. En Codemagic → **Team settings > Code signing identities** sube tu keystore con el nombre `arise_keystore`.
2. Crea variables seguras en el workflow/group:
   - `CM_KEYSTORE_PATH`
   - `CM_KEYSTORE_PASSWORD`
   - `CM_KEY_ALIAS`
   - `CM_KEY_PASSWORD`
3. Crea un tag como `v1.0.0` y push del tag.

El pipeline crea `android-webview/keystore.properties` en runtime y compila `assembleRelease`.

## Notas

- El wrapper usa `WebViewAssetLoader` con origen seguro `https://appassets.androidplatform.net`.
- Esto permite mantener la app offline y sin backend.
- Cada vez que cambies `index.html`, `styles.css`, `app.js`, `manifest.json` o `service-worker.js`, vuelve a ejecutar `./scripts/sync-android-assets.sh`.
