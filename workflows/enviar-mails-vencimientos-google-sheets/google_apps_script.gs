const VENC_MONTH_LABEL_CELL = 'X1';
const VENC_MONTH_VALUE_CELL = 'Y1';
const VENC_FIRST_DATA_ROW = 3;
const VENC_INPUT_COLUMNS = 21; // A:U
const VENC_RESULT_START_COLUMN = 22; // V
const VENC_RESULT_COLUMNS = 2; // V:W
const VENC_ATTACHMENT_PARENT_FOLDER_ID = '<GOOGLE_DRIVE_PARENT_FOLDER_ID>';
const VENC_ATTACHMENT_FOLDER_SUFFIX = ' (archivos a adjuntar)';
const VENC_CLEANUP_DETAIL_LIMIT = 10;

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Vencimientos')
    .addItem('Procesar filas marcadas', 'vencProcesarFilasMarcadas')
    .addSeparator()
    .addItem('Limpiar adjuntos', 'vencLimpiarAdjuntos')
    .addToUi();
}

function vencProcesarFilasMarcadas() {
  vencRun_();
}

function vencLimpiarAdjuntos() {
  const ui = SpreadsheetApp.getUi();
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getActiveSheet();
  const clientes = getClientesAdjuntosFromSheet_(sheet);

  if (clientes.length === 0) {
    ui.alert(
      'Vencimientos - Limpiar adjuntos',
      'La hoja activa no tiene clientes para revisar desde la fila ' + VENC_FIRST_DATA_ROW + '.',
      ui.ButtonSet.OK
    );
    return;
  }

  const confirm = ui.alert(
    'Vencimientos - Limpiar adjuntos',
    'Esto moverá a la papelera los archivos directos dentro de las carpetas de adjuntos de ' +
      clientes.length +
      ' cliente(s) listados en la columna A.\n\n' +
      'No borra carpetas ni subcarpetas. Los archivos quedan recuperables desde la papelera de Google Drive.\n\n' +
      '¿Querés continuar?',
    ui.ButtonSet.YES_NO
  );

  if (confirm !== ui.Button.YES) {
    return;
  }

  const prompt = ui.prompt(
    'Vencimientos - Confirmar limpieza',
    'Para confirmar, escribí LIMPIAR y presioná OK.',
    ui.ButtonSet.OK_CANCEL
  );

  if (prompt.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  if (safeCell_(prompt.getResponseText()).toUpperCase() !== 'LIMPIAR') {
    ui.alert(
      'Vencimientos - Limpiar adjuntos',
      'No se limpió ningún adjunto porque la confirmación no coincidió con LIMPIAR.',
      ui.ButtonSet.OK
    );
    return;
  }

  let parentFolder;
  try {
    parentFolder = DriveApp.getFolderById(VENC_ATTACHMENT_PARENT_FOLDER_ID);
  } catch (error) {
    ui.alert(
      'Vencimientos - Limpiar adjuntos',
      'No se pudo acceder al directorio padre de adjuntos. Revisá los permisos de Google Drive.\n\n' +
        error.message,
      ui.ButtonSet.OK
    );
    return;
  }

  const summary = cleanAttachmentFolders_(parentFolder, clientes);

  ui.alert(
    'Vencimientos - Limpiar adjuntos',
    buildAttachmentCleanupSummary_(summary),
    ui.ButtonSet.OK
  );
}

function vencRun_() {
  const scriptProps = PropertiesService.getScriptProperties();
  const webhookUrl = scriptProps.getProperty('VENC_WEBHOOK_URL');
  const token = scriptProps.getProperty('VENC_WEBHOOK_TOKEN');

  if (!webhookUrl || !token) {
    SpreadsheetApp.getUi().alert(
      'Vencimientos',
      'Faltan VENC_WEBHOOK_URL o VENC_WEBHOOK_TOKEN en Script Properties.',
      SpreadsheetApp.getUi().ButtonSet.OK
    );
    return;
  }

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getActiveSheet();
  const mesVencimientos = getMesVencimientos_(sheet);

  if (!mesVencimientos) {
    SpreadsheetApp.getUi().alert(
      'Vencimientos',
      'Falta el Mes de vencimientos en la celda ' + VENC_MONTH_VALUE_CELL + '.',
      SpreadsheetApp.getUi().ButtonSet.OK
    );
    return;
  }

  const lastRow = sheet.getLastRow();
  if (lastRow < VENC_FIRST_DATA_ROW) {
    SpreadsheetApp.getUi().alert(
      'Vencimientos',
      'La hoja activa no tiene filas de clientes para procesar.',
      SpreadsheetApp.getUi().ButtonSet.OK
    );
    return;
  }

  const values = sheet
    .getRange(VENC_FIRST_DATA_ROW, 1, lastRow - VENC_FIRST_DATA_ROW + 1, VENC_INPUT_COLUMNS)
    .getDisplayValues();

  const rows = values
    .map(function (row, index) {
      const comentarioFinal = safeCell_(row[19]);
      const generar = safeCell_(row[20]);

      return {
        row_number: index + VENC_FIRST_DATA_ROW,
        cliente: safeCell_(row[0]),
        mail: safeCell_(row[1]),
        dirigidoA: safeCell_(row[2]),

        autonomosPeriodo: safeCell_(row[3]),
        autonomosVencimiento: safeCell_(row[4]),
        autonomosImporteEstado: safeCell_(row[5]),
        autonomosObservaciones: safeCell_(row[6]),

        ivaPeriodo: safeCell_(row[7]),
        ivaVencimiento: safeCell_(row[8]),
        ivaImporteEstado: safeCell_(row[9]),
        ivaObservaciones: safeCell_(row[10]),

        ingresosBrutosPeriodo: safeCell_(row[11]),
        ingresosBrutosVencimiento: safeCell_(row[12]),
        ingresosBrutosImporteEstado: safeCell_(row[13]),
        ingresosBrutosObservaciones: safeCell_(row[14]),

        cargasSocialesPeriodo: safeCell_(row[15]),
        cargasSocialesVencimiento: safeCell_(row[16]),
        cargasSocialesImporteEstado: safeCell_(row[17]),
        cargasSocialesObservaciones: safeCell_(row[18]),

        comentarioFinal: comentarioFinal,
        generar: generar,
      };
    })
    .filter(function (row) {
      return shouldSendToN8n_(row.generar);
    });

  if (rows.length === 0) {
    SpreadsheetApp.getUi().alert(
      'Vencimientos',
      'No hay filas para procesar. Usá Borrador en la columna Generar.',
      SpreadsheetApp.getUi().ButtonSet.OK
    );
    return;
  }

  const payload = {
    spreadsheetId: spreadsheet.getId(),
    spreadsheetUrl: spreadsheet.getUrl(),
    sheetName: sheet.getName(),
    mesVencimientos: mesVencimientos,
    rows: rows,
  };

  const response = UrlFetchApp.fetch(webhookUrl, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'x-vencimientos-token': token,
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });

  const status = response.getResponseCode();
  const body = response.getContentText();

  if (status >= 200 && status < 300) {
    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch (error) {
      SpreadsheetApp.getUi().alert(
        'Vencimientos',
        'n8n respondió HTTP ' + status + ' pero no devolvió JSON válido.\n\n' + body,
        SpreadsheetApp.getUi().ButtonSet.OK
      );
      return;
    }

    const envelope = Array.isArray(parsed) ? parsed[0] : parsed;
    const results = Array.isArray(envelope && envelope.results) ? envelope.results : [];

    if (results.length === 0) {
      SpreadsheetApp.getUi().alert(
        'Vencimientos',
        'n8n respondió correctamente, pero no devolvió resultados por fila.',
        SpreadsheetApp.getUi().ButtonSet.OK
      );
      return;
    }

    writeResultsToSheet_(sheet, results);

    SpreadsheetApp.getUi().alert(
      'Vencimientos',
      'Proceso completado. Se actualizaron las columnas Último envío y Resultado envío en la hoja.',
      SpreadsheetApp.getUi().ButtonSet.OK
    );
    return;
  }

  SpreadsheetApp.getUi().alert(
    'Vencimientos',
    'n8n devolvió un error HTTP ' + status + '.\n\n' + body,
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

function safeCell_(value) {
  return value === null || value === undefined ? '' : String(value).trim();
}

function normalizeForCompare_(value) {
  return safeCell_(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function shouldSendToN8n_(generar) {
  const normalized = normalizeForCompare_(generar);

  if (!normalized || normalized === 'no' || normalized === 'n/a' || normalized === 'na' || normalized === '-') {
    return false;
  }

  return true;
}

function getMesVencimientos_(sheet) {
  return safeCell_(sheet.getRange(VENC_MONTH_VALUE_CELL).getDisplayValue());
}

function writeResultsToSheet_(sheet, results) {
  results.forEach(function (result) {
    const rowNumber = Number(result.row_number || 0);
    if (!rowNumber || rowNumber < VENC_FIRST_DATA_ROW) {
      return;
    }

    sheet
      .getRange(rowNumber, VENC_RESULT_START_COLUMN, 1, VENC_RESULT_COLUMNS)
      .setValues([[
        safeCell_(result['Ultimo envio'] || result['Ultimo envío'] || result['Último envío']),
        safeCell_(result['Resultado envio'] || result['Resultado envío']),
      ]]);
  });
}

function getClientesAdjuntosFromSheet_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow < VENC_FIRST_DATA_ROW) {
    return [];
  }

  const values = sheet
    .getRange(VENC_FIRST_DATA_ROW, 1, lastRow - VENC_FIRST_DATA_ROW + 1, 1)
    .getDisplayValues();
  const seen = Object.create(null);
  const clientes = [];

  values.forEach(function (row) {
    const cliente = safeCell_(row[0]);
    if (!cliente || seen[cliente]) {
      return;
    }

    seen[cliente] = true;
    clientes.push(cliente);
  });

  return clientes;
}

function cleanAttachmentFolders_(parentFolder, clientes) {
  const summary = {
    clientesRevisados: clientes.length,
    carpetasEncontradas: 0,
    carpetasSinEncontrar: 0,
    carpetasDuplicadas: 0,
    carpetasSinArchivos: 0,
    archivosMovidos: 0,
    erroresArchivo: 0,
    carpetasSinEncontrarEjemplos: [],
    carpetasDuplicadasEjemplos: [],
    erroresEjemplos: [],
  };

  clientes.forEach(function (cliente) {
    const folderName = buildAttachmentFolderName_(cliente);
    const folders = collectChildFoldersByExactName_(parentFolder, folderName, 2);

    if (folders.length === 0) {
      summary.carpetasSinEncontrar += 1;
      addSummaryDetail_(summary.carpetasSinEncontrarEjemplos, folderName);
      return;
    }

    if (folders.length > 1) {
      summary.carpetasDuplicadas += 1;
      addSummaryDetail_(summary.carpetasDuplicadasEjemplos, folderName);
      return;
    }

    summary.carpetasEncontradas += 1;

    const files = folders[0].getFiles();
    let filesInFolder = 0;

    while (files.hasNext()) {
      const file = files.next();
      filesInFolder += 1;

      try {
        if (!file.isTrashed()) {
          file.setTrashed(true);
          summary.archivosMovidos += 1;
        }
      } catch (error) {
        summary.erroresArchivo += 1;
        addSummaryDetail_(summary.erroresEjemplos, folderName + ': ' + error.message);
      }
    }

    if (filesInFolder === 0) {
      summary.carpetasSinArchivos += 1;
    }
  });

  return summary;
}

function buildAttachmentFolderName_(cliente) {
  return safeCell_(cliente) + VENC_ATTACHMENT_FOLDER_SUFFIX;
}

function collectChildFoldersByExactName_(parentFolder, folderName, limit) {
  const iterator = parentFolder.getFoldersByName(folderName);
  const folders = [];

  while (iterator.hasNext()) {
    folders.push(iterator.next());
    if (limit && folders.length >= limit) {
      break;
    }
  }

  return folders;
}

function addSummaryDetail_(list, value) {
  if (list.length < VENC_CLEANUP_DETAIL_LIMIT) {
    list.push(value);
  }
}

function buildAttachmentCleanupSummary_(summary) {
  const lines = [
    'Limpieza de adjuntos finalizada.',
    '',
    'Clientes revisados: ' + summary.clientesRevisados,
    'Carpetas encontradas: ' + summary.carpetasEncontradas,
    'Archivos movidos a la papelera: ' + summary.archivosMovidos,
    'Carpetas vacías: ' + summary.carpetasSinArchivos,
    'Carpetas no encontradas: ' + summary.carpetasSinEncontrar,
    'Carpetas duplicadas omitidas: ' + summary.carpetasDuplicadas,
    'Errores al mover archivos: ' + summary.erroresArchivo,
  ];

  appendSummarySection_(lines, 'Ejemplos de carpetas no encontradas', summary.carpetasSinEncontrarEjemplos);
  appendSummarySection_(lines, 'Carpetas duplicadas omitidas', summary.carpetasDuplicadasEjemplos);
  appendSummarySection_(lines, 'Errores detectados', summary.erroresEjemplos);

  return lines.join('\n');
}

function appendSummarySection_(lines, title, values) {
  if (!values.length) {
    return;
  }

  lines.push('');
  lines.push(title + ':');
  values.forEach(function (value) {
    lines.push('- ' + value);
  });
}
