/*****************************************************************
 *  RECLAMO CERO · Gestión de reclamos y no conformidades
 *  ---------------------------------------------------------------
 *  Base de datos: esta misma planilla de Google Sheets.
 *  NO necesita modificar nada de este código.
 *  Todo se configura desde la hoja "Configuracion".
 *****************************************************************/

var H = {
  REC: 'Reclamos', ANA: 'Analisis', ACC: 'Acciones', SEG: 'Seguimiento',
  RES: 'Responsables', CFG: 'Configuracion', PAN: 'Panel'
};

// Columnas de cada hoja: [clave interna, título visible]
var ESQUEMA = {
  Reclamos: [
    ['folio', 'Folio'], ['fecha', 'Fecha registro'], ['tipo', 'Tipo'], ['origen', 'Origen'],
    ['cliente', 'Cliente / Proveedor'], ['contacto', 'Nombre contacto'], ['correoContacto', 'Correo contacto'],
    ['telefono', 'Teléfono contacto'], ['area', 'Área'], ['producto', 'Producto / Servicio / Proceso'],
    ['descripcion', 'Descripción del problema'], ['evidencia', 'Evidencia (link)'], ['severidad', 'Severidad'],
    ['contencion', 'Acción inmediata (contención)'], ['responsable', 'Responsable'], ['correoResp', 'Correo responsable'],
    ['fechaLimite', 'Fecha límite'], ['estado', 'Estado'], ['fechaCierre', 'Fecha cierre'], ['eficaz', '¿Eficaz?'],
    ['comentarioCierre', 'Comentario de cierre'], ['registradoPor', 'Registrado por']
  ],
  Analisis: [
    ['folio', 'Folio'], ['metodo', 'Método usado'], ['p1', 'Por qué 1'], ['p2', 'Por qué 2'], ['p3', 'Por qué 3'],
    ['p4', 'Por qué 4'], ['p5', 'Por qué 5'], ['manoObra', 'Mano de obra'], ['metodoTrabajo', 'Método de trabajo'],
    ['maquina', 'Máquina / Equipo'], ['material', 'Material'], ['medicion', 'Medición'], ['ambiente', 'Medio ambiente'],
    ['causaRaiz', 'Causa raíz'], ['analizadoPor', 'Analizado por'], ['fechaAnalisis', 'Fecha análisis']
  ],
  Acciones: [
    ['id', 'ID acción'], ['folio', 'Folio'], ['tipo', 'Tipo de acción'], ['descripcion', 'Descripción'],
    ['responsable', 'Responsable'], ['correo', 'Correo responsable'], ['fechaCompromiso', 'Fecha compromiso'],
    ['estado', 'Estado'], ['fechaRealizada', 'Fecha realizada'], ['evidencia', 'Evidencia (link)'],
    ['verificacion', 'Verificación / comentario'], ['creada', 'Fecha creación']
  ],
  Seguimiento: [
    ['fecha', 'Fecha y hora'], ['folio', 'Folio'], ['usuario', 'Usuario'], ['evento', 'Evento'], ['detalle', 'Detalle']
  ],
  Responsables: [
    ['nombre', 'Nombre'], ['correo', 'Correo'], ['area', 'Área'], ['cargo', 'Cargo'], ['activo', 'Activo (SI/NO)']
  ]
};

var CAMPOS_FECHA = ['fecha', 'fechaLimite', 'fechaCierre', 'fechaAnalisis', 'fechaCompromiso', 'fechaRealizada', 'creada'];

var ESTADOS = ['Abierto', 'En análisis', 'En acción', 'En verificación', 'Cerrado', 'Anulado'];
var ESTADOS_ACCION = ['Pendiente', 'En curso', 'Realizada', 'Verificada', 'Cancelada'];
var SEVERIDADES = ['Crítica', 'Alta', 'Media', 'Baja'];

// Parámetros de la hoja Configuracion: [clave, texto en la hoja, valor por defecto]
var PARAMETROS = [
  ['empresa', 'Nombre de la empresa', 'Mi Empresa'],
  ['clave', 'Clave de acceso a la aplicación', ''], // al instalar se crea una al azar
  ['correoCalidad', 'Correo del jefe de calidad', ''],
  ['enviarCorreos', 'Enviar correos automáticos (SI/NO)', 'SI'],
  ['diasCritica', 'Días para cerrar: Crítica', 3],
  ['diasAlta', 'Días para cerrar: Alta', 7],
  ['diasMedia', 'Días para cerrar: Media', 15],
  ['diasBaja', 'Días para cerrar: Baja', 30],
  ['avisoDias', 'Avisar acciones que vencen en (días)', 2],
  ['prefijo', 'Prefijo del folio', 'RNC']
];

// Límites de seguridad
var INTENTOS_CLAVE = 10;       // claves equivocadas antes de bloquear nuevos ingresos
var MINUTOS_BLOQUEO = 15;      // duración del bloqueo
var DIAS_SESION = 30;          // cada cuánto se vuelve a pedir la clave
var FORMULARIOS_POR_HORA = 30; // reclamos por hora desde el formulario público
var COPIAS_POR_CORREO = 3;     // copias al mismo correo cada 6 horas
var RESERVA_CORREOS = 30;      // correos diarios que el formulario público no puede gastar

// Listas desplegables editables (columnas D a H de Configuracion)
var LISTAS = [
  ['tipos', 'Tipos de registro', ['Reclamo de cliente', 'No conformidad interna', 'No conformidad de proveedor', 'Hallazgo de auditoría', 'Incidente', 'Observación / mejora']],
  ['origenes', 'Orígenes', ['Cliente', 'Auditoría interna', 'Auditoría externa', 'Inspección / control de calidad', 'Proveedor', 'Trabajador', 'Formulario web']],
  ['areas', 'Áreas', ['Producción', 'Bodega', 'Despacho', 'Calidad', 'Ventas', 'Administración', 'Mantención']],
  ['productos', 'Productos / servicios', ['Producto A', 'Producto B', 'Servicio de despacho']],
  ['tiposAccion', 'Tipos de acción', ['Correctiva', 'Preventiva', 'Mejora', 'Contención']]
];

/* ============================================================
 *  MENÚ DE LA PLANILLA
 * ============================================================ */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('🛠 Reclamo Cero')
    .addItem('1) Instalar o reparar el sistema', 'instalarSistema')
    .addItem('2) Ver enlaces de la aplicación', 'verEnlaces')
    .addSeparator()
    .addItem('Activar recordatorios diarios (8:00)', 'activarRecordatorios')
    .addItem('Desactivar recordatorios', 'desactivarRecordatorios')
    .addItem('Enviar recordatorios ahora', 'enviarRecordatoriosMenu')
    .addSeparator()
    .addItem('Cargar datos de ejemplo', 'cargarEjemplos')
    .addToUi();
}

/* ============================================================
 *  APLICACIÓN WEB
 * ============================================================ */
function doGet(e) {
  var t = HtmlService.createTemplateFromFile('Index');
  t.modo = (e && e.parameter && e.parameter.vista === 'cliente') ? 'cliente' : 'interno';
  return t.evaluate()
    .setTitle('Reclamo Cero · Reclamos y No Conformidades')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ---------- Funciones que llama la aplicación (requieren clave) ---------- */

function apiLogin(clave) {
  var cfg = validar_(clave);
  return { empresa: cfg.empresa, sesion: crearSesion_(cfg) };
}

function apiInicio(clave) {
  var cfg = validar_(clave);
  var rec = leerTabla_(H.REC);
  var ana = leerTabla_(H.ANA);
  var conAnalisis = {};
  ana.forEach(function (a) { if (a.causaRaiz) conAnalisis[a.folio] = true; });
  rec.forEach(function (r) { r.tieneAnalisis = !!conAnalisis[r.folio]; });
  var responsables = leerTabla_(H.RES).filter(function (r) {
    return String(r.activo).toUpperCase() !== 'NO';
  });
  return {
    empresa: cfg.empresa,
    listas: cfg.listas,
    estados: ESTADOS,
    estadosAccion: ESTADOS_ACCION,
    severidades: SEVERIDADES,
    dias: {
      'Crítica': Number(cfg.diasCritica), 'Alta': Number(cfg.diasAlta),
      'Media': Number(cfg.diasMedia), 'Baja': Number(cfg.diasBaja)
    },
    responsables: responsables,
    reclamos: rec,
    acciones: leerTabla_(H.ACC),
    hoy: hoy_(),
    urlApp: urlApp_()
  };
}

function apiDetalle(clave, folio) {
  validar_(clave);
  var r = buscar_(H.REC, 'folio', folio);
  if (!r) throw new Error('No se encontró el folio ' + folio);
  return {
    reclamo: r,
    analisis: buscar_(H.ANA, 'folio', folio) || null,
    acciones: leerTabla_(H.ACC).filter(function (a) { return a.folio === folio; }),
    seguimiento: leerTabla_(H.SEG).filter(function (s) { return s.folio === folio; }).reverse()
  };
}

function apiGuardarReclamo(clave, d, usuario) {
  var cfg = validar_(clave);
  return crearReclamo_(cfg, d, usuario);
}

function apiActualizarReclamo(clave, folio, d, usuario) {
  var cfg = validar_(clave);
  var r = buscar_(H.REC, 'folio', folio);
  if (!r) throw new Error('No se encontró el folio ' + folio);
  var editables = ['tipo', 'origen', 'cliente', 'contacto', 'correoContacto', 'telefono', 'area', 'producto',
    'descripcion', 'evidencia', 'severidad', 'contencion', 'responsable', 'fechaLimite'];
  var cambios = {}, nombres = [];
  editables.forEach(function (k) {
    if (d.hasOwnProperty(k) && String(d[k] || '') !== String(r[k] || '')) {
      cambios[k] = d[k];
      nombres.push(tituloDe_(H.REC, k));
    }
  });
  if (!nombres.length) return 'Sin cambios';
  if (cambios.hasOwnProperty('responsable')) cambios.correoResp = correoDe_(cambios.responsable);
  actualizarFila_(H.REC, r._fila, cambios);
  log_(folio, usuario, 'Datos editados', 'Campos: ' + nombres.join(', '));
  if (cambios.responsable) {
    var nuevo = buscar_(H.REC, 'folio', folio);
    correo_(cfg, nuevo.correoResp, 'Se le asignó el registro ' + folio,
      '<p>Se le asignó como responsable del registro <b>' + esc_(folio) + '</b>.</p>' + tablaReclamo_(nuevo) + botonApp_());
  }
  return 'OK';
}

function apiGuardarAnalisis(clave, folio, d, usuario) {
  var cfg = validar_(clave);
  return guardarAnalisis_(cfg, folio, d, usuario);
}

function apiGuardarAccion(clave, folio, d, usuario) {
  var cfg = validar_(clave);
  return crearAccion_(cfg, folio, d, usuario);
}

function apiActualizarAccion(clave, id, d, usuario) {
  var cfg = validar_(clave);
  return actualizarAccion_(cfg, id, d, usuario);
}

function apiCambiarEstado(clave, folio, estado, comentario, usuario) {
  validar_(clave);
  if (ESTADOS.indexOf(estado) < 0) throw new Error('Estado no válido');
  if (estado === 'Cerrado') throw new Error('Para cerrar use el botón "Verificar y cerrar".');
  if (estado === 'Anulado' && !comentario) throw new Error('Para anular debe escribir el motivo.');
  var r = buscar_(H.REC, 'folio', folio);
  if (!r) throw new Error('No se encontró el folio ' + folio);
  var cambios = { estado: estado };
  if (r.estado === 'Cerrado') { cambios.fechaCierre = ''; cambios.eficaz = ''; }
  actualizarFila_(H.REC, r._fila, cambios);
  log_(folio, usuario, 'Cambio de estado', r.estado + ' → ' + estado + (comentario ? ' · ' + comentario : ''));
  return 'OK';
}

function apiCerrar(clave, folio, eficaz, comentario, avisarCliente, usuario) {
  var cfg = validar_(clave);
  return cerrar_(cfg, folio, eficaz, comentario, avisarCliente, usuario);
}

function apiNota(clave, folio, nota, usuario) {
  validar_(clave);
  if (!nota) throw new Error('Escriba la nota.');
  log_(folio, usuario, 'Nota', nota);
  return 'OK';
}

/* ---------- Formulario público para clientes (sin clave) ---------- */

function apiListasPublicas() {
  var cfg = leerConfig_();
  return { empresa: cfg.empresa, productos: cfg.listas.productos };
}

function apiReclamoCliente(d) {
  var cfg = leerConfig_();
  d = d || {};
  if (d.web) return 'OK'; // campo trampa anti-spam
  if (!d.cliente || !d.contacto || !d.descripcion) throw new Error('Complete los campos obligatorios.');
  if (!d.correoContacto && !d.telefono) throw new Error('Indique un correo o un teléfono de contacto.');
  if (d.correoContacto && !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(String(d.correoContacto).trim())) {
    throw new Error('Revise el correo: debe ser uno solo, por ejemplo nombre@empresa.cl');
  }
  if (!permitir_('form-' + Math.floor(Date.now() / 3600000), FORMULARIOS_POR_HORA, 3600)) {
    throw new Error('Estamos recibiendo muchos envíos. Espere un momento e intente nuevamente.');
  }
  var datos = {
    tipo: 'Reclamo de cliente',
    origen: 'Formulario web',
    cliente: corto_(d.cliente, 200),
    contacto: corto_(d.contacto, 200),
    correoContacto: corto_(d.correoContacto, 200),
    telefono: corto_(d.telefono, 50),
    producto: corto_(d.producto, 200),
    descripcion: (d.documento ? 'N° de documento / pedido: ' + corto_(d.documento, 100) + '\n' : '') + corto_(d.descripcion, 3000),
    evidencia: corto_(d.evidencia, 500),
    severidad: 'Media',
    area: ''
  };
  // El reclamo siempre se guarda. Los correos se omiten si queda poca cuota diaria.
  var hayCuota = MailApp.getRemainingDailyQuota() > RESERVA_CORREOS;
  var folio = crearReclamo_(cfg, datos, 'Formulario web', !hayCuota);
  if (datos.correoContacto && hayCuota && permitir_('copia-' + huella_(datos.correoContacto.toLowerCase()), COPIAS_POR_CORREO, 21600)) {
    correo_(cfg, datos.correoContacto, 'Recibimos su reclamo ' + folio,
      '<p>Estimado(a) ' + esc_(datos.contacto) + ':</p>' +
      '<p>Recibimos su reclamo y quedó registrado con el folio <b>' + esc_(folio) + '</b>. ' +
      'Nuestro equipo lo revisará y le informaremos la solución por este medio.</p>' +
      '<p><b>Su mensaje:</b><br>' + esc_(datos.descripcion).replace(/\n/g, '<br>') + '</p>');
  }
  return folio;
}

/* ============================================================
 *  LÓGICA DEL SISTEMA
 * ============================================================ */

function crearReclamo_(cfg, d, usuario, sinCorreos) {
  d = d || {};
  if (!d.descripcion) throw new Error('Falta la descripción del problema.');
  var sev = SEVERIDADES.indexOf(d.severidad) >= 0 ? d.severidad : 'Media';
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var obj;
  try {
    var folio = nuevoFolio_(cfg);
    obj = {
      folio: folio,
      fecha: new Date(),
      tipo: d.tipo || 'Reclamo de cliente',
      origen: d.origen || '',
      cliente: d.cliente || '',
      contacto: d.contacto || '',
      correoContacto: d.correoContacto || '',
      telefono: d.telefono || '',
      area: d.area || '',
      producto: d.producto || '',
      descripcion: d.descripcion,
      evidencia: d.evidencia || '',
      severidad: sev,
      contencion: d.contencion || '',
      responsable: d.responsable || '',
      correoResp: d.responsable ? correoDe_(d.responsable) : (cfg.correoCalidad || ''),
      fechaLimite: d.fechaLimite || sumarDias_(new Date(), diasPorSeveridad_(cfg, sev)),
      estado: 'Abierto',
      fechaCierre: '', eficaz: '', comentarioCierre: '',
      registradoPor: usuario || 'Sin nombre'
    };
    hoja_(H.REC).appendRow(aFila_(H.REC, obj));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  log_(obj.folio, usuario, 'Registro creado',
    obj.tipo + ' · Severidad ' + sev + (obj.responsable ? ' · Responsable: ' + obj.responsable : ''));
  var guardado = buscar_(H.REC, 'folio', obj.folio) || obj;
  var destinos = sinCorreos ? [] : unicos_([guardado.correoResp, cfg.correoCalidad]);
  destinos.forEach(function (para) {
    correo_(cfg, para, 'Nuevo registro ' + obj.folio + ' (' + sev + ')',
      '<p>Se registró un nuevo reclamo / no conformidad.</p>' + tablaReclamo_(guardado) + botonApp_());
  });
  return obj.folio;
}

function guardarAnalisis_(cfg, folio, d, usuario) {
  var r = buscar_(H.REC, 'folio', folio);
  if (!r) throw new Error('No se encontró el folio ' + folio);
  if (!d || !d.causaRaiz) throw new Error('Escriba la causa raíz encontrada.');
  var datos = {
    folio: folio, metodo: d.metodo || '', p1: d.p1 || '', p2: d.p2 || '', p3: d.p3 || '', p4: d.p4 || '', p5: d.p5 || '',
    manoObra: d.manoObra || '', metodoTrabajo: d.metodoTrabajo || '', maquina: d.maquina || '', material: d.material || '',
    medicion: d.medicion || '', ambiente: d.ambiente || '', causaRaiz: d.causaRaiz,
    analizadoPor: usuario || '', fechaAnalisis: new Date()
  };
  var existente = buscar_(H.ANA, 'folio', folio);
  if (existente) {
    actualizarFila_(H.ANA, existente._fila, datos);
    log_(folio, usuario, 'Análisis actualizado', 'Causa raíz: ' + d.causaRaiz);
  } else {
    hoja_(H.ANA).appendRow(aFila_(H.ANA, datos));
    log_(folio, usuario, 'Análisis de causa raíz', 'Método: ' + (d.metodo || '-') + ' · Causa raíz: ' + d.causaRaiz);
  }
  if (r.estado === 'Abierto') {
    actualizarFila_(H.REC, r._fila, { estado: 'En análisis' });
    log_(folio, usuario, 'Cambio de estado', 'Abierto → En análisis (automático)');
  }
  return 'OK';
}

function crearAccion_(cfg, folio, d, usuario) {
  var r = buscar_(H.REC, 'folio', folio);
  if (!r) throw new Error('No se encontró el folio ' + folio);
  if (!d || !d.descripcion) throw new Error('Describa la acción.');
  if (!d.fechaCompromiso) throw new Error('Indique la fecha de compromiso.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var a;
  try {
    var existentes = leerTabla_(H.ACC).filter(function (x) { return x.folio === folio; });
    var max = 0;
    existentes.forEach(function (x) {
      var n = parseInt(String(x.id).split('-A').pop(), 10);
      if (n > max) max = n;
    });
    a = {
      id: folio + '-A' + (max + 1),
      folio: folio,
      tipo: d.tipo || 'Correctiva',
      descripcion: d.descripcion,
      responsable: d.responsable || '',
      correo: correoDe_(d.responsable),
      fechaCompromiso: d.fechaCompromiso,
      estado: 'Pendiente',
      fechaRealizada: '', evidencia: '', verificacion: '',
      creada: new Date()
    };
    hoja_(H.ACC).appendRow(aFila_(H.ACC, a));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  log_(folio, usuario, 'Acción creada', a.id + ' · ' + a.tipo + ' · ' + a.descripcion + ' · Resp.: ' + (a.responsable || '-') + ' · Plazo: ' + a.fechaCompromiso);
  if (r.estado === 'Abierto' || r.estado === 'En análisis' || r.estado === 'En verificación') {
    actualizarFila_(H.REC, r._fila, { estado: 'En acción' });
    log_(folio, usuario, 'Cambio de estado', r.estado + ' → En acción (automático)');
  }
  correo_(cfg, a.correo, 'Nueva acción asignada: ' + a.id,
    '<p>Se le asignó una acción ' + esc_(a.tipo.toLowerCase()) + ' del registro <b>' + esc_(folio) + '</b>.</p>' +
    '<table style="border-collapse:collapse;font-size:14px">' +
    filaTabla_('Acción', a.descripcion) + filaTabla_('Fecha compromiso', a.fechaCompromiso) +
    filaTabla_('Problema', r.descripcion) + '</table>' + botonApp_());
  return a.id;
}

function actualizarAccion_(cfg, id, d, usuario) {
  var a = buscar_(H.ACC, 'id', id);
  if (!a) throw new Error('No se encontró la acción ' + id);
  var editables = ['estado', 'fechaRealizada', 'evidencia', 'verificacion', 'fechaCompromiso', 'responsable', 'descripcion', 'tipo'];
  var cambios = {}, detalle = [];
  editables.forEach(function (k) {
    if (d.hasOwnProperty(k) && String(d[k] || '') !== String(a[k] || '')) {
      cambios[k] = d[k];
      detalle.push(tituloDe_(H.ACC, k) + ': ' + (d[k] || '(vacío)'));
    }
  });
  if (cambios.estado && ESTADOS_ACCION.indexOf(cambios.estado) < 0) throw new Error('Estado de acción no válido');
  if ((cambios.estado === 'Realizada' || cambios.estado === 'Verificada') && !a.fechaRealizada && !cambios.fechaRealizada) {
    cambios.fechaRealizada = new Date();
  }
  if (cambios.hasOwnProperty('responsable')) cambios.correo = correoDe_(cambios.responsable);
  if (!detalle.length) return 'Sin cambios';
  actualizarFila_(H.ACC, a._fila, cambios);
  log_(a.folio, usuario, 'Acción actualizada', id + ' · ' + detalle.join(' · '));

  // ¿Todas las acciones terminadas? → pasa a verificación
  var acciones = leerTabla_(H.ACC).filter(function (x) { return x.folio === a.folio && x.estado !== 'Cancelada'; });
  var terminadas = acciones.length > 0 && acciones.every(function (x) { return x.estado === 'Realizada' || x.estado === 'Verificada'; });
  var r = buscar_(H.REC, 'folio', a.folio);
  if (r && terminadas && r.estado === 'En acción') {
    actualizarFila_(H.REC, r._fila, { estado: 'En verificación' });
    log_(a.folio, usuario, 'Cambio de estado', 'En acción → En verificación (todas las acciones realizadas)');
    correo_(cfg, cfg.correoCalidad, 'Listo para verificar: ' + a.folio,
      '<p>Todas las acciones del registro <b>' + esc_(a.folio) + '</b> están realizadas. ' +
      'Corresponde verificar su eficacia y cerrar.</p>' + tablaReclamo_(r) + botonApp_());
  }
  return 'OK';
}

function cerrar_(cfg, folio, eficaz, comentario, avisarCliente, usuario) {
  var r = buscar_(H.REC, 'folio', folio);
  if (!r) throw new Error('No se encontró el folio ' + folio);
  if (eficaz !== 'Sí' && eficaz !== 'No') throw new Error('Indique si las acciones fueron eficaces.');
  if (!comentario) throw new Error('Escriba un comentario de la verificación.');
  if (eficaz === 'Sí') {
    actualizarFila_(H.REC, r._fila, { estado: 'Cerrado', fechaCierre: new Date(), eficaz: 'Sí', comentarioCierre: comentario });
    log_(folio, usuario, 'Cerrado', 'Verificación eficaz · ' + comentario);
    if (avisarCliente && r.correoContacto) {
      correo_(cfg, r.correoContacto, 'Su reclamo ' + folio + ' fue resuelto',
        '<p>Estimado(a) ' + esc_(r.contacto || r.cliente || '') + ':</p>' +
        '<p>Le informamos que su reclamo <b>' + esc_(folio) + '</b> fue resuelto.</p>' +
        '<p><b>Detalle de la solución:</b><br>' + esc_(comentario).replace(/\n/g, '<br>') + '</p>' +
        '<p>Gracias por ayudarnos a mejorar.</p>');
      log_(folio, usuario, 'Aviso al cliente', 'Correo de cierre enviado a ' + r.correoContacto);
    }
  } else {
    actualizarFila_(H.REC, r._fila, { estado: 'En análisis', eficaz: 'No', comentarioCierre: comentario, fechaCierre: '' });
    log_(folio, usuario, 'Verificación NO eficaz', 'Se reabre el análisis · ' + comentario);
    correo_(cfg, r.correoResp, 'Acciones no eficaces: ' + folio,
      '<p>La verificación del registro <b>' + esc_(folio) + '</b> indicó que las acciones <b>no fueron eficaces</b>. ' +
      'Se debe revisar nuevamente la causa raíz y definir nuevas acciones.</p><p>' + esc_(comentario) + '</p>' + botonApp_());
  }
  return 'OK';
}

/* ============================================================
 *  RECORDATORIOS AUTOMÁTICOS
 * ============================================================ */

// La ejecuta el reloj de Google cada día. Desde la página web no hace nada.
function enviarRecordatorios(e) {
  var id = e && e.triggerUid ? String(e.triggerUid) : '';
  var esReloj = !!id && ScriptApp.getProjectTriggers().some(function (t) { return String(t.getUniqueId()) === id; });
  if (!esReloj) throw new Error('Use el menú 🛠 Reclamo Cero → Enviar recordatorios ahora.');
  return enviarRecordatorios_();
}

function enviarRecordatorios_() {
  var cfg = leerConfig_();
  var hoy = hoy_();
  var limite = sumarDiasTexto_(hoy, Number(cfg.avisoDias) || 2);
  var enviados = 0;

  var acciones = leerTabla_(H.ACC).filter(function (a) {
    return (a.estado === 'Pendiente' || a.estado === 'En curso') && a.fechaCompromiso && a.fechaCompromiso <= limite;
  });
  var porCorreo = {};
  acciones.forEach(function (a) {
    var c = a.correo || cfg.correoCalidad;
    if (!c) return;
    (porCorreo[c] = porCorreo[c] || []).push(a);
  });
  Object.keys(porCorreo).forEach(function (c) {
    var filas = porCorreo[c].map(function (a) {
      var vencida = a.fechaCompromiso < hoy;
      return '<tr><td style="padding:6px;border:1px solid #ddd">' + esc_(a.id) + '</td>' +
        '<td style="padding:6px;border:1px solid #ddd">' + esc_(a.descripcion) + '</td>' +
        '<td style="padding:6px;border:1px solid #ddd;color:' + (vencida ? '#b91c1c' : '#92400e') + '"><b>' +
        esc_(a.fechaCompromiso) + (vencida ? ' (VENCIDA)' : ' (por vencer)') + '</b></td></tr>';
    }).join('');
    correo_(cfg, c, 'Recordatorio: tiene ' + porCorreo[c].length + ' acción(es) por cumplir',
      '<p>Estas acciones a su cargo están vencidas o por vencer:</p>' +
      '<table style="border-collapse:collapse;font-size:14px"><tr style="background:#0f2a44;color:#fff">' +
      '<th style="padding:6px">ID</th><th style="padding:6px">Acción</th><th style="padding:6px">Compromiso</th></tr>' +
      filas + '</table>' + botonApp_());
    enviados++;
  });

  var vencidos = leerTabla_(H.REC).filter(function (r) {
    return r.estado !== 'Cerrado' && r.estado !== 'Anulado' && r.fechaLimite && r.fechaLimite < hoy;
  });
  if (vencidos.length && cfg.correoCalidad) {
    var filas = vencidos.map(function (r) {
      return '<tr><td style="padding:6px;border:1px solid #ddd">' + esc_(r.folio) + '</td>' +
        '<td style="padding:6px;border:1px solid #ddd">' + esc_(r.severidad) + '</td>' +
        '<td style="padding:6px;border:1px solid #ddd">' + esc_(r.responsable) + '</td>' +
        '<td style="padding:6px;border:1px solid #ddd">' + esc_(r.estado) + '</td>' +
        '<td style="padding:6px;border:1px solid #ddd;color:#b91c1c"><b>' + esc_(r.fechaLimite) + '</b></td></tr>';
    }).join('');
    correo_(cfg, cfg.correoCalidad, 'Resumen: ' + vencidos.length + ' registro(s) fuera de plazo',
      '<p>Registros sin cerrar que ya pasaron su fecha límite:</p>' +
      '<table style="border-collapse:collapse;font-size:14px"><tr style="background:#0f2a44;color:#fff">' +
      '<th style="padding:6px">Folio</th><th style="padding:6px">Severidad</th><th style="padding:6px">Responsable</th>' +
      '<th style="padding:6px">Estado</th><th style="padding:6px">Fecha límite</th></tr>' + filas + '</table>' + botonApp_());
    enviados++;
  }
  return enviados;
}

function enviarRecordatoriosMenu() {
  soloPlanilla_();
  var n = enviarRecordatorios_();
  SpreadsheetApp.getUi().alert(n ? '✅ Se enviaron ' + n + ' correo(s) de recordatorio.' :
    'No hay acciones vencidas ni por vencer. No se envió ningún correo.');
}

function activarRecordatorios() {
  soloPlanilla_();
  desactivarRecordatorios(true);
  ScriptApp.newTrigger('enviarRecordatorios').timeBased().everyDays(1).atHour(8).create();
  SpreadsheetApp.getUi().alert('✅ Recordatorios activados.\nTodos los días, cerca de las 8:00, se enviarán avisos de acciones vencidas o por vencer.');
}

function desactivarRecordatorios(silencioso) {
  soloPlanilla_();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'enviarRecordatorios') ScriptApp.deleteTrigger(t);
  });
  if (silencioso !== true) SpreadsheetApp.getUi().alert('Recordatorios desactivados.');
}

/* ============================================================
 *  INSTALACIÓN
 * ============================================================ */

function instalarSistema() {
  soloPlanilla_();
  var ss = SpreadsheetApp.getActive();
  Object.keys(ESQUEMA).forEach(function (n) {
    prepararHoja_(ss, n, ESQUEMA[n].map(function (c) { return c[1]; }));
  });
  prepararConfig_(ss);
  prepararValidaciones_(ss);
  prepararPanel_(ss);
  ['Hoja 1', 'Hoja1', 'Sheet1'].forEach(function (nombre) {
    var h = ss.getSheetByName(nombre);
    if (h && h.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(h);
  });
  ss.setActiveSheet(ss.getSheetByName(H.CFG));
  SpreadsheetApp.getUi().alert('✅ Sistema instalado.\n\n' +
    'Ahora:\n• Complete la hoja "Configuracion" (empresa y correo de calidad). Ahí también está la clave de acceso.\n' +
    '• Agregue a las personas en la hoja "Responsables".\n' +
    '• Publique la aplicación (paso 5 del manual).');
}

function prepararHoja_(ss, nombre, encabezados) {
  var sh = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
  sh.getRange(1, 1, 1, encabezados.length).setValues([encabezados])
    .setFontWeight('bold').setBackground('#0f2a44').setFontColor('#ffffff')
    .setWrap(true).setVerticalAlignment('middle');
  sh.setFrozenRows(1);
  sh.setRowHeight(1, 38);
  for (var i = 1; i <= encabezados.length; i++) {
    if (sh.getColumnWidth(i) <= 100) sh.setColumnWidth(i, 140);
  }
  return sh;
}

function prepararConfig_(ss) {
  var sh = ss.getSheetByName(H.CFG) || ss.insertSheet(H.CFG);
  sh.getRange(1, 1, 1, 2).setValues([['PARÁMETRO', 'VALOR']]);
  PARAMETROS.forEach(function (p, i) {
    var fila = i + 2;
    sh.getRange(fila, 1).setValue(p[1]);
    var inicial = p[0] === 'clave' ? 'rc-' + Utilities.getUuid().replace(/-/g, '').substring(0, 10) : p[2];
    if (sh.getRange(fila, 2).getValue() === '' && inicial !== '') sh.getRange(fila, 2).setValue(inicial);
  });
  LISTAS.forEach(function (l, j) {
    var col = 4 + j;
    sh.getRange(1, col).setValue(l[1]);
    var ult = sh.getLastRow();
    var vacia = ult < 2 || sh.getRange(2, col, ult - 1, 1).getValues().every(function (f) { return f[0] === ''; });
    if (vacia) sh.getRange(2, col, l[2].length, 1).setValues(l[2].map(function (v) { return [v]; }));
  });
  sh.getRange(1, 1, 1, 3 + LISTAS.length).setFontWeight('bold').setBackground('#0f2a44').setFontColor('#ffffff');
  sh.getRange(1, 3).setBackground(null);
  sh.setColumnWidth(1, 290); sh.setColumnWidth(2, 220); sh.setColumnWidth(3, 30);
  for (var c = 4; c < 4 + LISTAS.length; c++) sh.setColumnWidth(c, 210);
  sh.getRange(2, 2, PARAMETROS.length, 1).setBackground('#fff8e1');
  sh.setFrozenRows(1);
  sh.getRange(PARAMETROS.length + 3, 1).setValue('👉 Cambie solo la columna VALOR (amarilla) y las listas de la derecha.')
    .setFontStyle('italic').setFontColor('#555555');
}

function prepararValidaciones_(ss) {
  var rec = ss.getSheetByName(H.REC), acc = ss.getSheetByName(H.ACC), cfg = ss.getSheetByName(H.CFG), res = ss.getSheetByName(H.RES);
  lista_(rec, col_('Reclamos', 'estado'), ESTADOS);
  lista_(rec, col_('Reclamos', 'severidad'), SEVERIDADES);
  lista_(rec, col_('Reclamos', 'eficaz'), ['Sí', 'No']);
  lista_(acc, col_('Acciones', 'estado'), ESTADOS_ACCION);
  lista_(res, col_('Responsables', 'activo'), ['SI', 'NO']);
  var colLista = function (clave) {
    var j = LISTAS.map(function (l) { return l[0]; }).indexOf(clave);
    return cfg.getRange(2, 4 + j, 500, 1);
  };
  rango_(rec, col_('Reclamos', 'tipo'), colLista('tipos'));
  rango_(rec, col_('Reclamos', 'origen'), colLista('origenes'));
  rango_(rec, col_('Reclamos', 'area'), colLista('areas'));
  rango_(acc, col_('Acciones', 'tipo'), colLista('tiposAccion'));

  // Colores
  var n = rec.getMaxRows() - 1;
  var rSev = rec.getRange(2, col_('Reclamos', 'severidad'), n, 1);
  var rEst = rec.getRange(2, col_('Reclamos', 'estado'), n, 1);
  rec.setConditionalFormatRules([
    color_(rSev, 'Crítica', '#7f1d1d', '#ffffff'), color_(rSev, 'Alta', '#fde2e1', '#991b1b'),
    color_(rSev, 'Media', '#fef3c7', '#92400e'), color_(rSev, 'Baja', '#dcfce7', '#166534'),
    color_(rEst, 'Cerrado', '#dcfce7', '#166534'), color_(rEst, 'Anulado', '#e5e7eb', '#4b5563'),
    color_(rEst, 'Abierto', '#dbeafe', '#1e40af'), color_(rEst, 'En verificación', '#ede9fe', '#5b21b6')
  ]);
  var rEstA = acc.getRange(2, col_('Acciones', 'estado'), acc.getMaxRows() - 1, 1);
  acc.setConditionalFormatRules([
    color_(rEstA, 'Realizada', '#dcfce7', '#166534'), color_(rEstA, 'Verificada', '#bbf7d0', '#14532d'),
    color_(rEstA, 'Pendiente', '#fef3c7', '#92400e'), color_(rEstA, 'Cancelada', '#e5e7eb', '#4b5563')
  ]);
}

function prepararPanel_(ss) {
  var sh = ss.getSheetByName(H.PAN) || ss.insertSheet(H.PAN, 0);
  sh.getCharts().forEach(function (c) { sh.removeChart(c); });
  sh.clear();
  var R = H.REC + '!', A = H.ACC + '!';
  var cEst = letra_(col_('Reclamos', 'estado')), cSev = letra_(col_('Reclamos', 'severidad')),
    cLim = letra_(col_('Reclamos', 'fechaLimite')), cArea = letra_(col_('Reclamos', 'area')),
    cTipo = letra_(col_('Reclamos', 'tipo')), cUlt = letra_(ESQUEMA.Reclamos.length);
  var aEst = letra_(col_('Acciones', 'estado')), aFec = letra_(col_('Acciones', 'fechaCompromiso'));
  var rng = function (hojaRef, c) { return hojaRef + c + '2:' + c; };
  var sinCerrar = rng(R, cEst) + ',"<>Cerrado",' + rng(R, cEst) + ',"<>Anulado",' + R + 'A2:A,"<>"';
  var accAbiertas = rng(A, aEst) + ',"<>Realizada",' + rng(A, aEst) + ',"<>Verificada",' + rng(A, aEst) + ',"<>Cancelada",' + A + 'A2:A,"<>"';

  sh.getRange('A1').setValue('PANEL DE RECLAMOS Y NO CONFORMIDADES').setFontSize(16).setFontWeight('bold').setFontColor('#0f2a44');
  sh.getRange('A2').setValue('Se actualiza solo. No escriba en esta hoja.').setFontColor('#777777').setFontStyle('italic');

  var ind = [
    ['INDICADOR', 'CANTIDAD'],
    ['Total de registros', '=COUNTA(' + R + 'A2:A)'],
    ['Abiertos (sin cerrar)', '=COUNTIFS(' + sinCerrar + ')'],
    ['Fuera de plazo', '=COUNTIFS(' + rng(R, cLim) + ',"<"&TODAY(),' + sinCerrar + ')'],
    ['Críticos sin cerrar', '=COUNTIFS(' + rng(R, cSev) + ',"Crítica",' + sinCerrar + ')'],
    ['Cerrados', '=COUNTIF(' + rng(R, cEst) + ',"Cerrado")'],
    ['Acciones pendientes', '=COUNTIFS(' + accAbiertas + ')'],
    ['Acciones vencidas', '=COUNTIFS(' + rng(A, aFec) + ',"<"&TODAY(),' + accAbiertas + ')']
  ];
  sh.getRange(4, 1, ind.length, 2).setValues(ind);

  var est = [['ESTADO', 'CANTIDAD']].concat(ESTADOS.map(function (e) { return [e, '=COUNTIF(' + rng(R, cEst) + ',"' + e + '")']; }));
  sh.getRange(4, 4, est.length, 2).setValues(est);

  var sev = [['SEVERIDAD', 'CANTIDAD']].concat(SEVERIDADES.map(function (s) { return [s, '=COUNTIF(' + rng(R, cSev) + ',"' + s + '")']; }));
  sh.getRange(4, 7, sev.length, 2).setValues(sev);

  sh.getRange(4, 10, 1, 2).setValues([['ÁREA', 'CANTIDAD']]);
  sh.getRange(5, 10).setFormula('=IFERROR(QUERY(' + R + 'A2:' + cUlt + ',"select ' + cArea + ', count(A) where A is not null group by ' + cArea + ' order by count(A) desc label count(A) \'\'",0),"Sin datos")');

  sh.getRange(4, 13, 1, 2).setValues([['TIPO', 'CANTIDAD']]);
  sh.getRange(5, 13).setFormula('=IFERROR(QUERY(' + R + 'A2:' + cUlt + ',"select ' + cTipo + ', count(A) where A is not null group by ' + cTipo + ' order by count(A) desc label count(A) \'\'",0),"Sin datos")');

  [1, 4, 7, 10, 13].forEach(function (c) {
    sh.getRange(4, c, 1, 2).setFontWeight('bold').setBackground('#0f2a44').setFontColor('#ffffff');
    sh.setColumnWidth(c, 190); sh.setColumnWidth(c + 1, 90);
    if (c < 13) sh.setColumnWidth(c + 2, 25);
  });
  sh.getRange('B7').setFontColor('#b91c1c').setFontWeight('bold');
  sh.getRange('B11').setFontColor('#b91c1c').setFontWeight('bold');

  sh.insertChart(sh.newChart().asColumnChart().addRange(sh.getRange(5, 4, ESTADOS.length, 2))
    .setPosition(14, 1, 0, 0).setOption('title', 'Registros por estado').setOption('legend', { position: 'none' })
    .setOption('colors', ['#0ea5a4']).setOption('width', 520).setOption('height', 300).build());
  sh.insertChart(sh.newChart().asPieChart().addRange(sh.getRange(5, 7, SEVERIDADES.length, 2))
    .setPosition(31, 1, 0, 0).setOption('title', 'Registros por severidad')
    .setOption('colors', ['#7f1d1d', '#ef4444', '#f59e0b', '#22c55e']).setOption('width', 460).setOption('height', 300).build());
  sh.setHiddenGridlines(true);
}

function verEnlaces() {
  var url = urlApp_();
  var html;
  if (!url) {
    html = '<p style="font-family:Arial">Todavía no publica la aplicación.<br><br>Siga el <b>paso 5 del manual</b> ' +
      '(Implementar → Nueva implementación → Aplicación web) y vuelva a abrir este menú.</p>';
  } else {
    var cliente = url + '?vista=cliente';
    html = '<div style="font-family:Arial;font-size:14px">' +
      '<p><b>Aplicación interna</b> (equipo de trabajo, pide clave):</p>' +
      '<p><a href="' + url + '" target="_blank">' + url + '</a></p>' +
      '<p><b>Formulario para clientes</b> (público, sin clave):</p>' +
      '<p><a href="' + cliente + '" target="_blank">' + cliente + '</a></p>' +
      '<p style="color:#666">Copie estos enlaces y guárdelos o compártalos.</p></div>';
  }
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(560).setHeight(300), 'Enlaces de Reclamo Cero');
}

/* ============================================================
 *  DATOS DE EJEMPLO
 * ============================================================ */

function cargarEjemplos() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('¿Cargar datos de ejemplo?', 'Se agregarán 3 responsables y 3 registros de prueba (no se envían correos). Puede borrarlos después.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var cfg = leerConfig_();
  cfg.enviarCorreos = 'NO';
  var res = hoja_(H.RES);
  if (res.getLastRow() < 2) {
    res.getRange(2, 1, 3, 5).setValues([
      ['Ana Torres', 'ana.torres@ejemplo.cl', 'Calidad', 'Jefa de Calidad', 'SI'],
      ['Pedro Soto', 'pedro.soto@ejemplo.cl', 'Producción', 'Supervisor de Producción', 'SI'],
      ['Marcela Díaz', 'marcela.diaz@ejemplo.cl', 'Despacho', 'Coordinadora de Despacho', 'SI']
    ]);
  }
  var f1 = crearReclamo_(cfg, {
    tipo: 'Reclamo de cliente', origen: 'Cliente', cliente: 'Comercial Los Lagos Ltda.', contacto: 'Juan Pérez',
    correoContacto: 'juan.perez@ejemplo.cl', telefono: '+56 9 1234 5678', area: 'Despacho', producto: 'Servicio de despacho',
    descripcion: 'El pedido N° 4521 llegó con 2 días de atraso y 3 cajas dañadas.', severidad: 'Alta',
    contencion: 'Se repusieron las 3 cajas sin costo y se llamó al cliente para disculparse.', responsable: 'Marcela Díaz'
  }, 'Ejemplo');
  guardarAnalisis_(cfg, f1, {
    metodo: 'Ambos', p1: '¿Por qué llegó atrasado? Porque el camión salió tarde.',
    p2: '¿Por qué salió tarde? Porque la carga no estaba preparada a tiempo.',
    p3: '¿Por qué no estaba preparada? Porque la orden llegó a bodega sin aviso.',
    p4: '¿Por qué sin aviso? Porque no hay un procedimiento de aviso entre Ventas y Bodega.', p5: '',
    manoObra: 'Personal nuevo sin inducción en embalaje', metodoTrabajo: 'No existe procedimiento de aviso Ventas → Bodega',
    maquina: '', material: 'Cajas de cartón de baja resistencia', medicion: '', ambiente: 'Lluvia durante la carga',
    causaRaiz: 'Falta de procedimiento de comunicación entre Ventas y Bodega para pedidos urgentes.'
  }, 'Ejemplo');
  crearAccion_(cfg, f1, { tipo: 'Correctiva', descripcion: 'Crear procedimiento de aviso de pedidos urgentes Ventas → Bodega', responsable: 'Ana Torres', fechaCompromiso: sumarDiasTexto_(hoy_(), 10) }, 'Ejemplo');
  crearAccion_(cfg, f1, { tipo: 'Preventiva', descripcion: 'Capacitar al personal de bodega en embalaje', responsable: 'Marcela Díaz', fechaCompromiso: sumarDiasTexto_(hoy_(), 15) }, 'Ejemplo');

  crearReclamo_(cfg, {
    tipo: 'No conformidad interna', origen: 'Inspección / control de calidad', area: 'Producción', producto: 'Producto A',
    descripcion: 'Lote L-118 con peso bajo el mínimo especificado (5 de 20 muestras).', severidad: 'Crítica',
    contencion: 'Lote retenido en bodega, no se despacha.', responsable: 'Pedro Soto'
  }, 'Ejemplo');

  crearReclamo_(cfg, {
    tipo: 'Hallazgo de auditoría', origen: 'Auditoría interna', area: 'Bodega',
    descripcion: 'Extintor del sector B sin señalética y con acceso obstruido.', severidad: 'Media', responsable: 'Ana Torres'
  }, 'Ejemplo');
  ui.alert('✅ Datos de ejemplo cargados. Ábralos desde la aplicación.');
}

/* ============================================================
 *  CORREOS
 * ============================================================ */

function correo_(cfg, para, asunto, cuerpo) {
  if (String(cfg.enviarCorreos).toUpperCase().trim() !== 'SI') return;
  if (!para || String(para).indexOf('@') < 0) return;
  try {
    MailApp.sendEmail({
      to: String(para).trim(),
      subject: '[' + cfg.empresa + '] ' + asunto,
      name: cfg.empresa + ' · Reclamos',
      htmlBody: '<div style="font-family:Arial,sans-serif;font-size:14px;color:#1f2937;max-width:640px">' +
        '<div style="background:#0f2a44;color:#fff;padding:14px 18px;border-radius:8px 8px 0 0;font-size:16px"><b>' +
        esc_(cfg.empresa) + '</b> · Reclamos y No Conformidades</div>' +
        '<div style="border:1px solid #e5e7eb;border-top:0;padding:18px;border-radius:0 0 8px 8px">' + cuerpo + '</div>' +
        '<p style="color:#9ca3af;font-size:12px">Mensaje automático de Reclamo Cero.</p></div>'
    });
  } catch (e) {
    console.log('No se pudo enviar correo a ' + para + ': ' + e);
  }
}

function tablaReclamo_(r) {
  return '<table style="border-collapse:collapse;font-size:14px">' +
    filaTabla_('Folio', r.folio) + filaTabla_('Tipo', r.tipo) + filaTabla_('Severidad', r.severidad) +
    filaTabla_('Cliente / Proveedor', r.cliente) + filaTabla_('Área', r.area) +
    filaTabla_('Descripción', r.descripcion) + filaTabla_('Responsable', r.responsable) +
    filaTabla_('Fecha límite', r.fechaLimite instanceof Date ? Utilities.formatDate(r.fechaLimite, tz_(), 'dd-MM-yyyy') : r.fechaLimite) +
    '</table>';
}

function filaTabla_(t, v) {
  if (v === '' || v === null || v === undefined) return '';
  return '<tr><td style="padding:6px 10px;background:#f3f4f6;border:1px solid #e5e7eb"><b>' + esc_(t) +
    '</b></td><td style="padding:6px 10px;border:1px solid #e5e7eb">' + esc_(v).replace(/\n/g, '<br>') + '</td></tr>';
}

function botonApp_() {
  var url = urlApp_();
  if (!url) return '';
  return '<p style="margin-top:18px"><a href="' + url + '" style="background:#0ea5a4;color:#fff;padding:10px 16px;' +
    'border-radius:6px;text-decoration:none"><b>Abrir Reclamo Cero</b></a></p>';
}

/* ============================================================
 *  AYUDANTES (no modificar)
 * ============================================================ */

var _cfgCache = null, _tzCache = null;

function leerConfig_() {
  if (_cfgCache) return _cfgCache;
  var datos = hoja_(H.CFG).getDataRange().getValues();
  var mapa = {};
  for (var r = 1; r < datos.length; r++) if (datos[r][0]) mapa[String(datos[r][0]).trim()] = datos[r][1];
  var cfg = {};
  PARAMETROS.forEach(function (p) {
    var v = mapa[p[1]];
    cfg[p[0]] = (v === undefined || v === '') ? p[2] : v;
  });
  cfg.correoCalidad = String(cfg.correoCalidad || '').trim();
  cfg.listas = {};
  LISTAS.forEach(function (l, j) {
    var col = 3 + j, arr = [];
    for (var r = 1; r < datos.length; r++) {
      var v = datos[r][col];
      if (v !== '' && v !== null && v !== undefined) arr.push(String(v).trim());
    }
    cfg.listas[l[0]] = arr;
  });
  _cfgCache = cfg;
  return cfg;
}

// Acepta una sesión vigente o la clave de acceso. Las claves equivocadas se cuentan.
function validar_(clave) {
  var cfg = leerConfig_(), dato = String(clave || '').trim(), real = String(cfg.clave || '').trim();
  if (!real || real === '1234') {
    throw new Error('Por seguridad, cambie la clave de acceso en la hoja Configuracion de la planilla. La clave inicial 1234 ya no se acepta.');
  }
  if (dato.indexOf('s1.') === 0) {
    var partes = dato.split('.');
    if (Number(partes[1]) > Date.now() && partes[2] === firma_(cfg, partes[1])) return cfg;
    throw new Error('Su sesión venció. Ingrese nuevamente.');
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var cache = CacheService.getScriptCache(), n = Number(cache.get('intentos') || 0);
    if (n >= INTENTOS_CLAVE) throw new Error('Demasiados intentos. Espere ' + MINUTOS_BLOQUEO + ' minutos e intente nuevamente.');
    if (dato !== real) {
      cache.put('intentos', String(n + 1), MINUTOS_BLOQUEO * 60);
      throw new Error('Clave incorrecta.');
    }
  } finally {
    lock.releaseLock();
  }
  return cfg;
}

// La sesión reemplaza a la clave en el navegador. Deja de servir si se cambia la clave.
function crearSesion_(cfg) {
  var vence = String(Date.now() + DIAS_SESION * 86400000);
  return 's1.' + vence + '.' + firma_(cfg, vence);
}

function firma_(cfg, vence) {
  var p = PropertiesService.getScriptProperties(), secreto = p.getProperty('secreto');
  if (!secreto) {
    p.setProperty('secreto', Utilities.getUuid() + Utilities.getUuid());
    secreto = p.getProperty('secreto');
  }
  return huella_([secreto, vence, String(cfg.clave).trim(), secreto].join('|'));
}

function huella_(texto) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8)).replace(/=+$/, '');
}

// Cuenta usos y responde false al pasar el máximo
function permitir_(nombre, maximo, segundos) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var cache = CacheService.getScriptCache(), n = Number(cache.get(nombre) || 0);
    if (n >= maximo) return false;
    cache.put(nombre, String(n + 1), segundos);
    return true;
  } finally {
    lock.releaseLock();
  }
}

// Detiene las funciones del menú si alguien las llama desde la página web
function soloPlanilla_() { SpreadsheetApp.getUi(); }

function hoja_(n) {
  var sh = SpreadsheetApp.getActive().getSheetByName(n);
  if (!sh) throw new Error('Falta la hoja "' + n + '". En la planilla use el menú 🛠 Reclamo Cero → Instalar o reparar el sistema.');
  return sh;
}

function tz_() {
  if (!_tzCache) _tzCache = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  return _tzCache;
}

function hoy_() { return Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd'); }

function aFecha_(s) {
  var p = String(s).split('-');
  return new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0);
}

function sumarDias_(fecha, dias) {
  var d = new Date(fecha.getTime());
  d.setDate(d.getDate() + Number(dias || 0));
  d.setHours(12, 0, 0, 0);
  return d;
}

function sumarDiasTexto_(texto, dias) {
  return Utilities.formatDate(sumarDias_(aFecha_(texto), dias), tz_(), 'yyyy-MM-dd');
}

// Folio correlativo por año: PREFIJO-AAAA-0001
function nuevoFolio_(cfg) {
  var anio = Utilities.formatDate(new Date(), tz_(), 'yyyy');
  var pref = String(cfg.prefijo || 'RNC').trim() + '-' + anio + '-';
  var sh = hoja_(H.REC), ult = sh.getLastRow(), max = 0;
  if (ult >= 2) {
    sh.getRange(2, 1, ult - 1, 1).getValues().forEach(function (f) {
      var s = String(f[0]);
      if (s.indexOf(pref) === 0) {
        var n = parseInt(s.substring(pref.length), 10);
        if (n > max) max = n;
      }
    });
  }
  var num = String(max + 1);
  while (num.length < 4) num = '0' + num;
  return pref + num;
}

function diasPorSeveridad_(cfg, sev) {
  var m = { 'Crítica': cfg.diasCritica, 'Alta': cfg.diasAlta, 'Media': cfg.diasMedia, 'Baja': cfg.diasBaja };
  return Number(m[sev]) || 15;
}

function col_(hoja, clave) {
  return ESQUEMA[hoja].map(function (c) { return c[0]; }).indexOf(clave) + 1;
}

function tituloDe_(hoja, clave) {
  var c = ESQUEMA[hoja].filter(function (x) { return x[0] === clave; })[0];
  return c ? c[1] : clave;
}

function letra_(n) {
  var s = '';
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function leerTabla_(nombre) {
  var sh = hoja_(nombre), esq = ESQUEMA[nombre];
  var ult = sh.getLastRow();
  if (ult < 2) return [];
  var vals = sh.getRange(2, 1, ult - 1, esq.length).getValues();
  var formato = (nombre === H.SEG) ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd';
  var out = [];
  vals.forEach(function (f, i) {
    if (f[0] === '' || f[0] === null) return;
    var o = { _fila: i + 2 };
    esq.forEach(function (c, j) {
      var v = f[j];
      o[c[0]] = (v instanceof Date) ? Utilities.formatDate(v, tz_(), formato) : (v === null || v === undefined ? '' : v);
    });
    out.push(o);
  });
  return out;
}

function buscar_(nombre, campo, valor) {
  var lista = leerTabla_(nombre);
  for (var i = 0; i < lista.length; i++) if (String(lista[i][campo]) === String(valor)) return lista[i];
  return null;
}

function valorCelda_(clave, v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v;
  if (CAMPOS_FECHA.indexOf(clave) >= 0 && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return aFecha_(v);
  if (typeof v === 'string') {
    v = v.substring(0, 5000);
    if (/^[=+\-@]/.test(v)) v = "'" + v; // evita que un texto se convierta en fórmula
    else if (/^0\d+$/.test(v)) v = "'" + v; // conserva los ceros iniciales de teléfonos y códigos
  }
  return v;
}

function aFila_(nombre, obj) {
  return ESQUEMA[nombre].map(function (c) { return valorCelda_(c[0], obj[c[0]]); });
}

function actualizarFila_(nombre, fila, cambios) {
  var sh = hoja_(nombre);
  ESQUEMA[nombre].forEach(function (c, j) {
    if (cambios.hasOwnProperty(c[0])) sh.getRange(fila, j + 1).setValue(valorCelda_(c[0], cambios[c[0]]));
  });
}

function log_(folio, usuario, evento, detalle) {
  hoja_(H.SEG).appendRow([new Date(), folio, valorCelda_('', usuario || ''), evento, valorCelda_('', detalle || '')]);
}

function correoDe_(nombre) {
  if (!nombre) return '';
  var r = buscar_(H.RES, 'nombre', nombre);
  return r ? String(r.correo || '').trim() : '';
}

function urlApp_() {
  try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; }
}

function lista_(sh, col, valores) {
  var regla = SpreadsheetApp.newDataValidation().requireValueInList(valores, true).setAllowInvalid(false).build();
  sh.getRange(2, col, sh.getMaxRows() - 1, 1).setDataValidation(regla);
}

function rango_(sh, col, origen) {
  var regla = SpreadsheetApp.newDataValidation().requireValueInRange(origen, true).setAllowInvalid(true).build();
  sh.getRange(2, col, sh.getMaxRows() - 1, 1).setDataValidation(regla);
}

function color_(rango, texto, fondo, letra) {
  return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(texto)
    .setBackground(fondo).setFontColor(letra).setRanges([rango]).build();
}

function esc_(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function corto_(s, n) { return String(s || '').trim().substring(0, n); }

function unicos_(arr) {
  var vistos = {};
  return arr.filter(function (x) {
    x = String(x || '').trim().toLowerCase();
    if (!x || x.indexOf('@') < 0 || vistos[x]) return false;
    vistos[x] = true;
    return true;
  });
}
