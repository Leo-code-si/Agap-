# Compilar Agapé en GitHub Actions

Este proyecto incluye un workflow para que GitHub compile el APK en la nube, sin instalar Android Studio ni Android SDK en tu PC.

## Subir el proyecto a GitHub

1. En GitHub, crea un repositorio nuevo llamado `Agape`.
2. Extrae el ZIP del proyecto.
3. Abre la carpeta `AgapeAndroid` (o la carpeta raíz del proyecto si extrajiste el ZIP preparado para GitHub).
4. Sube **el contenido de esa carpeta** al nivel raíz del repositorio. Es importante que `.github`, `app`, `build.gradle.kts` y `settings.gradle.kts` queden directamente en la raíz del repositorio, no dentro de otra subcarpeta.
5. Confirma los archivos con un commit en la rama `main`.

## Ejecutar la compilación

- Abre el repositorio en GitHub.
- Entra en la pestaña **Actions**.
- Selecciona **Build Agapé Android APK**.
- Pulsa **Run workflow** y confirma.

También se ejecuta automáticamente cada vez que haces push a `main` o `master`.

## Descargar el APK

1. Entra en **Actions**.
2. Abre la ejecución más reciente que tenga un check verde.
3. Baja hasta **Artifacts**.
4. Descarga `Agape-Android-debug`.
5. Extrae el ZIP del artifact. Dentro estará `app-debug.apk`.
6. Pasa el APK al teléfono Android e instálalo. Android puede pedir permiso para instalar desde la aplicación que abre el archivo.

## Qué hace el workflow

- Usa Java 17.
- Prepara Android SDK Platform 35 y Build Tools 35.0.0.
- Usa Gradle 8.9, compatible con la configuración Android Gradle Plugin 8.7.3 del proyecto.
- Ejecuta `:app:assembleDebug`.
- Publica el APK como artifact descargable durante 14 días.

## Importante

- Este workflow genera un APK **debug** para probar e instalar manualmente. No es una versión firmada para publicar en Google Play.
- No necesitas configurar secretos, contraseñas ni claves de firma para obtener el APK debug.
- No subas claves privadas ni archivos `.jks` al repositorio.
- La compilación en GitHub no garantiza que la app funcione perfectamente en todos los teléfonos; después del build, hay que instalarla y probarla en un Android real.
- El proyecto usa el Gradle instalado por el workflow, así que no necesita incluir `gradlew` ni `gradle-wrapper.jar` para esta compilación en la nube.
