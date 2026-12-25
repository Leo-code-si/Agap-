# Agapé para Android

Esta carpeta contiene un proyecto Android Studio real. La interfaz y las funciones de Agapé están empaquetadas dentro de la aplicación; no se abre Chrome ni necesita un servidor local.

## Qué se adaptó para Android

- Aplicación Android con nombre e icono **Agapé**.
- Biblia RV1909 incluida en los assets de la app (se puede abrir sin conexión).
- IndexedDB del WebView para favoritos, resaltados, posiciones, historial, notas y audios. Los datos quedan en el almacenamiento privado de la aplicación.
- Permiso de micrófono solicitado solamente al iniciar una grabación.
- Selector nativo de archivos para restaurar copias JSON.
- Selector nativo para exportar copias JSON, incluidos los audios.
- Copiar versículos mediante el portapapeles de Android.
- Botón Atrás de Android: cierra primero diálogos/búsqueda/menú y vuelve al inicio antes de cerrar la app.
- Consulta de traducciones externas mediante una conexión HTTPS nativa restringida al host `esbiblia.net`, para evitar depender de CORS del WebView.
- Las versiones remotas requieren conexión; RV1909 está integrada localmente.

## Requisitos

1. Android Studio instalado.
2. Android SDK Platform 35 (Android 15 / API 35).
3. JDK 17 (Android Studio normalmente incorpora uno).
4. Conexión a internet durante la primera compilación para descargar Gradle y los plugins Android/Kotlin.

## Generar el APK en Windows

1. Abrí Android Studio una vez y, desde **Tools → SDK Manager**, instalá **Android SDK Platform 35** y sus Build Tools.
2. Extraé la carpeta `AgapeAndroid` en un lugar sencillo, por ejemplo `Documentos\AgapeAndroid`.
3. Hacé doble clic en `build-apk.bat`.
4. En el primer uso, el script descarga Gradle 8.9 desde el servidor oficial, verifica su SHA-256, genera los archivos oficiales del Gradle Wrapper y compila la variante debug.
5. El archivo aparecerá como `Agape-Android-debug.apk` en esta carpeta.
6. Después de esa primera compilación, abrí la carpeta `AgapeAndroid` en Android Studio para editar el código y sincronizar el proyecto.

## Generar el APK en macOS / Linux

Instalá Android Studio y Android SDK Platform 35, configurá `ANDROID_HOME` (o `ANDROID_SDK_ROOT`) y JDK 17, y ejecutá:

```bash
./build-apk.sh
```

El APK aparecerá en `Agape-Android-debug.apk`.

## Instalar en el teléfono

Copiá `Agape-Android-debug.apk` al teléfono Android y abrilo. Android puede pedir autorización para instalar desde el gestor de archivos utilizado. Concedé el permiso solo a la aplicación desde la que abriste el APK y luego instalá Agapé.

## Datos y privacidad

- Los datos de Agapé se guardan en el espacio privado de la aplicación en el teléfono.
- No hay cuenta obligatoria ni sincronización automática.
- Desinstalar la aplicación elimina sus datos locales. Exportá una copia desde **Configuración → Exportar copia de seguridad** antes de desinstalar o cambiar de teléfono.
- La RV1909 está empaquetada localmente. Las traducciones consultadas a través de esBiblia necesitan internet y su disponibilidad depende de la API y de los permisos de uso de cada traducción.

## Estructura principal

```text
AgapeAndroid/
├── app/
│   ├── src/main/AndroidManifest.xml
│   ├── src/main/java/com/agape/android/MainActivity.kt
│   ├── src/main/res/                 # tema e icono Android
│   └── src/main/assets/www/          # app Agapé + RV1909
├── build-apk.bat
├── build-apk.ps1
├── build-apk.sh
├── build.gradle.kts
└── settings.gradle.kts
```

## Estado de compilación

El proyecto Android y los scripts de compilación están preparados. Este entorno de trabajo no tiene Android SDK ni herramientas Android instaladas, por lo que no pude producir ni probar un APK aquí. La primera ejecución de `build-apk.bat` descarga Gradle, verifica la distribución y genera el Gradle Wrapper oficial; después de eso, Android Studio puede importar el proyecto con su wrapper.

## Compilar en GitHub Actions (sin Android Studio local)

El proyecto incluye `.github/workflows/android-apk.yml`. Sube el contenido de esta carpeta al nivel raíz de un repositorio GitHub, abre **Actions**, elige **Build Agapé Android APK** y pulsa **Run workflow**. Al finalizar, descarga el artifact `Agape-Android-debug`. Consulta `README_GITHUB.md` para instrucciones paso a paso.
