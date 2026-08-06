# n8n workflows para estudios contables de Argentina

Repositorio público de workflows de n8n probados como base para automatizaciones contables. Cada workflow publicado debe estar sanitizado: sin credenciales, tokens, datos de clientes, IDs privados, URLs reales ni ejemplos tomados de producción.

## Workflow incluido

### Enviar emails de vencimientos desde Google Sheets

Archivos:

- `workflows/enviar-mails-vencimientos-google-sheets/workflow.json`
- `workflows/enviar-mails-vencimientos-google-sheets/google_apps_script.gs`

Este workflow permite preparar avisos de vencimientos impositivos desde una hoja de cálculo, generar el cuerpo del email con IA y crear borradores en Gmail. La copia pública queda en modo seguro: el workflow está `active=false`, no incluye credenciales y conserva bloqueado el envío real marcado como `Mail` hasta que quien lo implemente lo revise y lo habilite conscientemente.

## Qué hace

1. Google Sheets envía a n8n las filas marcadas para procesar.
2. n8n valida el token del webhook y la estructura recibida.
3. n8n normaliza los datos de cada fila.
4. La IA redacta un cuerpo de email respetando importes, vencimientos, observaciones y comentario final.
5. El workflow busca adjuntos opcionales en Google Drive.
6. Gmail crea un borrador con o sin adjuntos.
7. Apps Script escribe el resultado en la hoja.

## Requisitos

- n8n 2.x o superior.
- Credenciales de Gmail OAuth2 en n8n.
- Credenciales de Google Drive OAuth2 en n8n si se usan adjuntos.
- Credencial de Google Gemini en n8n para el nodo de IA.
- Una hoja de cálculo de Google Sheets.
- Un proyecto de Apps Script vinculado a esa hoja.

## Instalación en n8n

1. Importar `workflow.json` desde la interfaz de n8n.
2. Mantenerlo inactivo mientras se configura.
3. Configurar las credenciales en estos nodos:
   - `Gmail - Crear Borrador`
   - `Gmail - Enviar`
   - `Gmail - Crear Borrador con Adjuntos`
   - `Gmail - Enviar con Adjuntos`
   - `Google Drive - Buscar Carpeta Adjuntos`
   - `Google Drive - Listar Archivos Adjuntos`
   - `Google Drive - Descargar Archivo Adjunto`
   - `Gemini Principal`
   - `Gemini Alternativo`
4. En el nodo `Validar Disparo`, reemplazar `<VENCIMIENTOS_WEBHOOK_TOKEN>` por un token propio, largo y aleatorio.
5. En el nodo `Preparar Busqueda Adjuntos`, reemplazar `<GOOGLE_DRIVE_PARENT_FOLDER_ID>` por el ID de la carpeta padre de adjuntos.
6. Revisar el prompt del nodo `Redactar Email (AI)` y personalizar la firma genérica `Estudio Contable`.
7. Activar el workflow solo después de probarlo con datos ficticios.
8. Copiar la Production URL del `Webhook Trigger` para configurarla en Apps Script.

## Instalación en Google Sheets

1. Abrir la hoja de cálculo.
2. Ir a `Extensiones` > `Apps Script`.
3. Pegar el contenido de `google_apps_script.gs`.
4. Reemplazar `<GOOGLE_DRIVE_PARENT_FOLDER_ID>` por el ID de la carpeta padre de adjuntos.
5. En `Project Settings` > `Script Properties`, crear:
   - `VENC_WEBHOOK_URL`: URL productiva del webhook de n8n.
   - `VENC_WEBHOOK_TOKEN`: el mismo token configurado en el nodo `Validar Disparo`.
6. Guardar el proyecto y volver a abrir la hoja para ver el menú `Vencimientos`.

## Formato de la hoja de cálculo

La hoja se lee por posición de columna. Si se cambia el orden, también hay que ajustar el Apps Script.

- Fila 1: configuración visual del lote.
- Celda `X1`: etiqueta `Mes de vencimientos`.
- Celda `Y1`: valor del mes, por ejemplo `Mayo 2026`.
- Fila 2: encabezados.
- Fila 3 en adelante: datos.

Columnas esperadas:

| Columna | Campo |
| --- | --- |
| A | Cliente |
| B | Mail |
| C | Dirigido a |
| D | Período de Autónomos |
| E | Vencimiento de Autónomos |
| F | Importe o estado de Autónomos |
| G | Observaciones de Autónomos |
| H | Período de IVA |
| I | Vencimiento de IVA |
| J | Importe o estado de IVA |
| K | Observaciones de IVA |
| L | Período de Ingresos Brutos |
| M | Vencimiento de Ingresos Brutos |
| N | Importe o estado de Ingresos Brutos |
| O | Observaciones de Ingresos Brutos |
| P | Período de Cargas Sociales |
| Q | Vencimiento de Cargas Sociales |
| R | Importe o estado de Cargas Sociales |
| S | Observaciones de Cargas Sociales |
| T | Comentario final |
| U | Generar |
| V | Último envío |
| W | Resultado envío |

Valores esperados en `Generar`:

- `Borrador`: crea un borrador en Gmail.
- `No`: omite la fila.
- `Mail`: reservado para envío real; en esta copia pública queda bloqueado por seguridad.

## Adjuntos

Para adjuntar archivos, crear una carpeta padre en Google Drive y, dentro, una carpeta por cliente con este formato exacto:

```text
Nombre del cliente (archivos a adjuntar)
```

El workflow solo busca archivos directos dentro de esa carpeta. Si no encuentra carpeta o está vacía, crea el borrador sin adjuntos. Si encuentra carpetas duplicadas con el mismo nombre, omite esa fila para evitar adjuntos ambiguos.

## Seguridad y privacidad

Antes de usar este template en producción:

- Usar siempre datos ficticios para las pruebas iniciales.
- No pegar tokens ni credenciales en la hoja.
- No reutilizar contraseñas de usuarios de n8n como token de webhook.
- Crear un token dedicado para este workflow.
- Revisar credenciales y permisos mínimos en Gmail, Drive y Gemini.
- Confirmar manualmente los primeros borradores antes de habilitar cualquier envío real.

## Personalización

Los textos principales a revisar están en:

- `Redactar Email (AI)`: tono, firma y reglas de redacción.
- `Preparar Filas`: validaciones, impuestos incluidos y bloqueo de envío real.
- `Preparar Busqueda Adjuntos`: estrategia de búsqueda de carpetas de adjuntos.
- `google_apps_script.gs`: columnas, menú de Google Sheets y escritura de resultados.

## Mantenimiento y contribuciones

Los templates se actualizan únicamente a partir de versiones estables y verificadas. Cada actualización debe conservar el comportamiento seguro por defecto, validar el workflow, revisar los cambios funcionales y repetir la sanitización completa.

Para proponer un workflow nuevo:

1. usar un caso reutilizable y datos ficticios;
2. eliminar credentials, IDs, URLs y metadata de la instancia de origen;
3. reemplazar valores de entorno por placeholders documentados;
4. dejar `active=false` y deshabilitar acciones irreversibles por defecto;
5. documentar instalación, prueba y limitaciones;
6. revisar privacidad y seguridad antes del commit.

Las reglas de mantenimiento detalladas están en `AGENTS.md`.
