# Reglas para mantener este repositorio público

## Alcance

Este repositorio contiene templates reutilizables derivados de workflows de n8n previamente validados. No contiene exports operativos, backups, datos de ejecución ni documentación privada de ninguna instancia.

## Regla de origen

- Actualizar un template únicamente desde una versión estable publicada y verificada.
- Nunca usar como fuente un draft, log, ejecución, captura o snapshot cuya relación con el estable no esté comprobada.
- La sanitización ocurre solo dentro de esta copia pública y nunca se aplica hacia producción.

## Alta de un template

- Requiere decisión explícita del propietario.
- Crear una carpeta con slug genérico y estable.
- Incluir solo `workflow.json`, documentación y auxiliares imprescindibles.
- Añadir cada ruta exacta a la allowlist de `.gitignore`; no abrir globs amplios.
- Documentar requisitos, placeholders, instalación, prueba segura y limitaciones.

## Actualización de un template

- Comparar contrato, nodos, inputs, outputs, placeholders y acciones externas.
- Mantener compatibilidad o documentar claramente los breaking changes.
- Actualizar README y auxiliares cuando cambie la configuración requerida.
- Validar que el JSON importe correctamente y permanezca desactivado.

## Sanitización obligatoria

- `active=false`.
- Sin credentials, `webhookId`, `pinData`, execution data ni metadata interna.
- Sin IDs de workflow, versiones, proyectos, carpetas, usuarios o credenciales.
- Sin URLs/dominios privados, tokens, API keys, passwords, cookies o auth headers.
- Sin IDs reales de Drive/Sheets, emails, teléfonos, domicilios, datos fiscales/bancarios, clientes ni ejemplos de producción.
- Usar placeholders como `<SPREADSHEET_ID>`, `<N8N_WEBHOOK_URL>` y `<EMAIL_REMITENTE>`.
- Usar datos ficticios y mantener acciones irreversibles o de envío real deshabilitadas por defecto.

## Revisión antes de publicar

1. Revisar JSON, scripts y documentación.
2. Validar workflow y archivos auxiliares.
3. Ejecutar búsqueda de privacidad sobre los archivos staged y el diff completo.
4. Mostrar el listado exacto de archivos y el resumen de sanitización.
5. Pedir autorización antes de `git commit` o `git push` si no fue dada expresamente en el mismo turno.

No usar `git add -A` fuera de este repositorio ni incorporar archivos no re-incluidos por la allowlist.
