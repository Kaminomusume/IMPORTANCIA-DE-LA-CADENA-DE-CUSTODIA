const state = {
  panel: 'guia',
  editing: false,
  checks: JSON.parse(localStorage.getItem('evidenciapa-checks') || '{}'),
  edits: JSON.parse(localStorage.getItem('evidenciapa-edits') || '{}'),
  logbook: JSON.parse(localStorage.getItem('evidenciapa-logbook') || '[]'),
  simSolved: {},
  currentScenario: 0
};

const panelMeta = {
  guia: { kicker: '01 / GUÍA RÁPIDA', title: 'Del hallazgo al laboratorio, sin perder la historia.' },
  checklist: { kicker: '02 / CHECKLIST DE CAMPO', title: 'Seis controles antes de abandonar la escena.' },
  simulador: { kicker: '03 / SIMULADOR DE DECISIONES', title: '¿Qué harías primero en Colón?' },
  formatos: { kicker: '04 / FORMATOS EDITABLES', title: 'Formatos que siguen al indicio.' },
  videos: { kicker: '05 / CÁPSULAS AUDIOVISUALES', title: 'Aprender viendo la secuencia completa.' },
  entregables: { kicker: '06 / ENTREGABLES DE GRADO', title: 'Documentación oficial y descargas PDF.' }
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function toast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
}

function switchPanel(panel, shouldScroll = false) {
  if (!panelMeta[panel]) return;
  state.panel = panel;
  $$('.panel').forEach(node => node.classList.toggle('active', node.dataset.panelSection === panel));
  $$('.nav-item').forEach(node => node.classList.toggle('active', node.dataset.panel === panel));
  $('#sectionKicker').textContent = panelMeta[panel].kicker;
  $('#sectionTitle').textContent = panelMeta[panel].title;
  if (shouldScroll || window.innerWidth < 1000) {
    $('.workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

$$('[data-panel]').forEach(button => button.addEventListener('click', event => {
  const panel = event.currentTarget.dataset.panel;
  const fromOutsideWorkspace = !event.currentTarget.closest('.sidebar');
  if (panel) switchPanel(panel, fromOutsideWorkspace);
}));

function loadEdits() {
  $$('[data-editable]').forEach(node => {
    const key = node.dataset.editable;
    if (state.edits[key]) node.textContent = state.edits[key];
  });
}

function saveEdits() {
  const edits = {};
  $$('[data-editable]').forEach(node => { edits[node.dataset.editable] = node.textContent.trim(); });
  state.edits = edits;
  localStorage.setItem('evidenciapa-edits', JSON.stringify(edits));
  toast('Cambios guardados en este navegador.');
}

function setEditing(value) {
  state.editing = value;
  document.body.classList.toggle('editing', value);
  $$('[data-editable]').forEach(node => {
    node.contentEditable = String(value);
    node.spellcheck = value;
  });
  $('#editToggle').innerHTML = value ? '<span class="icon">✓</span> Salir de edición' : '<span class="icon">✎</span> Editar contenido';
  if (!value) saveEdits();
}

$('#editToggle')?.addEventListener('click', () => setEditing(!state.editing));
$('#saveEdits')?.addEventListener('click', saveEdits);
$('#printBtn')?.addEventListener('click', () => window.print());
loadEdits();

// === CHECKLIST & BITÁCORA DE CAMPO ===
function refreshChecklist() {
  const keys = ['bio', 'fix', 'state', 'isolation', 'pack', 'seal'];
  let count = 0;
  keys.forEach(key => {
    const input = $(`[data-check="${key}"]`);
    if (!input) return;
    input.checked = Boolean(state.checks[key]);
    if (input.checked) count += 1;
  });
  const percent = Math.round((count / keys.length) * 100);
  $('#progressValue').textContent = `${percent}%`;
}

$$('[data-check]').forEach(input => input.addEventListener('change', event => {
  state.checks[event.currentTarget.dataset.check] = event.currentTarget.checked;
  localStorage.setItem('evidenciapa-checks', JSON.stringify(state.checks));
  refreshChecklist();
}));
refreshChecklist();

function renderLogbook() {
  const tbody = $('#logbookBody');
  const countEl = $('#logCount');
  countEl.textContent = String(state.logbook.length);
  if (!state.logbook.length) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="5">Aún no hay indicios registrados. Usa "Agregar a bitácora" para iniciar.</td></tr>';
    return;
  }
  tbody.innerHTML = state.logbook.map(item => `
    <tr>
      <td class="mono"><b>${item.id}</b></td>
      <td>${item.savedAt}</td>
      <td>${item.weather}</td>
      <td>${item.measure}</td>
      <td><span class="${item.isolated ? 'badge-ok' : 'badge-warn'}">${item.isolated ? '✓ Aislado' : '! Contingencia'}</span></td>
    </tr>
  `).join('');
}

$('#saveQuick').addEventListener('click', () => {
  const idVal = ($('#quickId').value || '').trim() || `ED-CO-${String(state.logbook.length + 1).padStart(3, '0')}`;
  const measureVal = $('#measure').value;
  const record = {
    id: idVal,
    weather: $('#weather').value,
    measure: measureVal,
    isolated: measureVal.includes('Faraday') || measureVal.includes('Modo avión'),
    savedAt: new Date().toLocaleTimeString('es-PA', { hour: '2-digit', minute: '2-digit' })
  };
  state.logbook.unshift(record);
  localStorage.setItem('evidenciapa-logbook', JSON.stringify(state.logbook));
  renderLogbook();
  $('#quickId').value = '';
  $('#savedNote').textContent = `Último agregado: ${record.id} (${record.savedAt})`;
  toast(`Indicio ${record.id} agregado a la bitácora.`);
});

$('#exportCsv').addEventListener('click', () => {
  if (!state.logbook.length) { toast('No hay registros en la bitácora para exportar.'); return; }
  const csv = ['Codigo,Hora,Clima,Medida_Aislamiento,Estado']
    .concat(state.logbook.map(r => `"${r.id}","${r.savedAt}","${r.weather}","${r.measure}","${r.isolated ? 'Aislado' : 'Contingencia'}"`))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bitacora_indicios_colon_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast('Bitácora exportada en CSV.');
});

$('#clearLog').addEventListener('click', () => {
  if (!state.logbook.length) return;
  if (!window.confirm('¿Limpiar todos los indicios de la bitácora actual?')) return;
  state.logbook = [];
  localStorage.removeItem('evidenciapa-logbook');
  renderLogbook();
  toast('Bitácora limpiada.');
});
renderLogbook();

// === SIMULADOR MULTI-ESCENARIO ===
const scenarios = [
  {
    code: 'SCN-01',
    tag: 'ALLANAMIENTO / LLUVIA',
    text: 'Durante un allanamiento bajo lluvia intensa, encuentras un teléfono encendido y desbloqueado sobre una mesa. Hay notificaciones visibles y no quedan bolsas Faraday en la maleta. La escena tiene humedad alta.',
    context: '<b>Contexto:</b> lluvia · humedad · sin Faraday.',
    options: {
      a: { title: 'Revisar WhatsApp', sub: 'para identificar al propietario', tone: 'bad', resTitle: 'Error crítico: Exploración no autorizada.', resBody: 'ISO/IEC 27037 (Cláusula 5.3): El primer interviniente no debe navegar ni alterar metadatos. SPA Panamá: Riesgo de exclusión probatoria por alteración de la evidencia.' },
      b: { title: 'Fotografiar estado y red', sub: 'activar modo avión, verificar Wi‑Fi/BT y documentar', tone: 'good', resTitle: 'Secuencia recomendada.', resBody: 'ISO/IEC 27037: Fija el estado, activa modo avión al estar desbloqueado, verifica Wi‑Fi/BT, aplica blindaje de contingencia y documenta en el Acta de Excepción.' },
      c: { title: 'Apagarlo de inmediato', sub: 'para evitar que se bloquee', tone: 'bad', resTitle: 'No apagar por rutina.', resBody: 'ISO/IEC 27037: Apagar un equipo desbloqueado activa el cifrado de arranque (BFU), impidiendo o dificultando la extracción forense en laboratorio.' },
      d: { title: 'Guardarlo en papel Manila', sub: 'y continuar la inspección', tone: 'bad', resTitle: 'El papel Manila no aísla.', resBody: 'Riesgo SPA: El sobre de papel permite recepción de señales 4G/5G y borrado remoto vía iCloud o Google Find My Device.' }
    }
  },
  {
    code: 'SCN-02',
    tag: 'ZONA ROJA / VÍA PÚBLICA',
    text: 'Escena de homicidio en barrio urbano de Colón con aglomeración de curiosos y riesgo táctico. Encuentras un celular encendido, pantalla bloqueada con patrón y recibiendo llamadas entrantes.',
    context: '<b>Contexto:</b> hostilidad urbana · pantalla bloqueada.',
    options: {
      a: { title: 'Contestar la llamada', sub: 'para saber quién llama a la víctima', tone: 'bad', resTitle: 'Contaminación de registro de llamadas.', resBody: 'ISO/IEC 27037: Interactuar con la llamada entrante altera el registro lógico y puede alertar a sospechosos.' },
      b: { title: 'Intentar patrón común', sub: 'como una "L" o "Z" para desbloquear', tone: 'bad', resTitle: 'Riesgo de bloqueo permanente.', resBody: 'Varios intentos fallidos activan el bloqueo temporal o borrado automático tras N intentos.' },
      c: { title: 'Fijar y aislar en Faraday', sub: 'o blindaje aluminio 3 capas + traslado rápido', tone: 'good', resTitle: 'Actuación táctica correcta.', resBody: 'ISO/IEC 27037: Fijación fotográfica rápida de pantalla, aislamiento RF inmediato sin intentar desbloquear y justificación de urgencia en el acta.' },
      d: { title: 'Dejarlo en la escena', sub: 'hasta que llegue informática forense', tone: 'bad', resTitle: 'Riesgo de sustracción o pérdida.', resBody: 'En zonas rojas de Colón la escena es inestable; el indicio debe asegurarse y trasladarse bajo cadena de custodia.' }
    }
  },
  {
    code: 'SCN-03',
    tag: 'DISPOSITIVO SUMERGIDO',
    text: 'Tras una persecución bajo tormenta, se recupera un teléfono inteligente sumergido en un charco de agua lodosa. La pantalla está apagada.',
    context: '<b>Contexto:</b> inmersión · humedad extrema.',
    options: {
      a: { title: 'Encenderlo para probar', sub: 'si aún funciona la pantalla', tone: 'bad', resTitle: 'Cortocircuito irreversible.', resBody: 'Encender un equipo húmedo provoca electrólisis y quema la placa base, destruyendo el chip de memoria NAND.' },
      b: { title: 'Secar con secador de aire', sub: 'o exponerlo al sol directo', tone: 'bad', resTitle: 'Daño térmico a componentes.', resBody: 'El calor excesivo deforma conectores y puede dañar la batería de litio.' },
      c: { title: 'Mantener apagado y sellar', sub: 'en contenedor rígido con desecante / sílice', tone: 'good', resTitle: 'Preservación física óptima.', resBody: 'ISO/IEC 27037: Mantener apagado, evitar secado forzado con calor, embalar en contenedor hermético con sílice y remitir urgente a laboratorio.' },
      d: { title: 'Limpiar con alcohol', sub: 'y envolver en papel toalla', tone: 'bad', resTitle: 'Manipulación inadecuada.', resBody: 'El papel toalla deja fibras y el alcohol sin desmontaje técnico puede arrastrar residuos hacia los circuitos.' }
    }
  },
  {
    code: 'SCN-04',
    tag: 'COMPUTADORA PORTÁTIL',
    text: 'En una diligencia de allanamiento hay una laptop encendida sobre un escritorio con la sesión abierta y batería al 12%. No hay especialista digital en el sitio.',
    context: '<b>Contexto:</b> memoria volátil (RAM) · cifrado.',
    options: {
      a: { title: 'Desenchufar y cerrar tapa', sub: 'para guardarla en su maletín', tone: 'bad', resTitle: 'Pérdida de RAM y suspensión.', resBody: 'Cerrar la tapa suspende el equipo y puede activar el cifrado BitLocker/FileVault, perdiendo las claves en memoria volátil.' },
      b: { title: 'Apagar desde el menú Inicio', sub: 'cierre ordenado de Windows/Mac', tone: 'bad', resTitle: 'Cierre de sesión y cifrado.', resBody: 'Un apagado normal cierra procesos activos y desmonta volúmenes cifrados.' },
      c: { title: 'Fotografiar pantalla y puertos', sub: 'desconectar red/Wi‑Fi y documentar estado', tone: 'good', resTitle: 'Criterio de preservación correcto.', resBody: 'ISO/IEC 27037: Documentar pantalla, desconectar cables de red/Wi‑Fi si es seguro, mantener alimentación o documentar batería baja para traslado prioritario.' },
      d: { title: 'Conectar un USB propio', sub: 'para copiar los archivos rápidos', tone: 'bad', resTitle: 'Alteración grave de evidencia.', resBody: 'Conectar un USB sin bloqueador de escritura altera registros del sistema (Registry/USBSTOR) e invalida la prueba en el SPA.' }
    }
  }
];

function renderScenario(idx) {
  state.currentScenario = idx;
  const sc = scenarios[idx];
  $$('#scenarioTabs .form-tab').forEach((btn, i) => btn.classList.toggle('active', i === idx));
  $('#scenarioCode').textContent = sc.code;
  $('#scenarioTag').textContent = sc.tag;
  $('#scenarioText').textContent = sc.text;
  $('#scenarioContext').innerHTML = sc.context;

  const grid = $('#decisionGrid');
  grid.innerHTML = Object.entries(sc.options).map(([key, opt]) => `
    <button class="decision" data-decision="${key}" type="button">
      <span>${key.toUpperCase()}</span>
      <b>${opt.title}</b>
      <small>${opt.sub}</small>
    </button>
  `).join('');

  const result = $('#decisionResult');
  result.className = 'decision-result';
  result.innerHTML = '<span class="result-mark">?</span><div><b>Selecciona una opción</b><p>El simulador explica el criterio técnico (ISO/IEC 27037) y el riesgo procesal en el SPA de Panamá.</p></div>';

  $$('#decisionGrid .decision').forEach(btn => btn.addEventListener('click', e => {
    const choice = e.currentTarget.dataset.decision;
    const opt = sc.options[choice];
    $$('#decisionGrid .decision').forEach(n => n.classList.remove('selected'));
    e.currentTarget.classList.add('selected');
    result.className = `decision-result ${opt.tone}`;
    result.innerHTML = `<span class="result-mark">${opt.tone === 'good' ? '✓' : '!'}</span><div><b>${opt.resTitle}</b><p>${opt.resBody}</p></div>`;
    if (opt.tone === 'good') {
      state.simSolved[sc.code] = true;
      $('#simScore').textContent = `${Object.keys(state.simSolved).length} / ${scenarios.length}`;
    }
  }));
}

$$('#scenarioTabs .form-tab').forEach(btn => btn.addEventListener('click', e => {
  renderScenario(Number(e.currentTarget.dataset.scenario));
}));
renderScenario(0);

// === FORMATOS Y BOLETA OFICIAL ===
const formTitles = {
  acta: 'ACTA DE INSPECCIÓN OCULAR',
  custodia: 'REGISTRO DE CADENA DE CUSTODIA (F-CC-01)',
  excepcion: 'ACTA DE EXCEPCIÓN TÉCNICA',
  aislamiento: 'REPORTE DE AISLAMIENTO ELECTROMAGNÉTICO'
};

$$('[data-form]').forEach(button => button.addEventListener('click', event => {
  $$('.form-tab').forEach(node => node.classList.remove('active'));
  event.currentTarget.classList.add('active');
  $('#formTitle').textContent = formTitles[event.currentTarget.dataset.form];
}));

$('#recordForm').addEventListener('submit', event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  const activeTitle = formTitles[$('.form-tab.active').dataset.form];
  const preview = $('#formPreview');
  preview.hidden = false;
  preview.innerHTML = `
    <div class="boleta-oficial">
      <div class="boleta-header">
        <div>
          <h4>${activeTitle}</h4>
          <small>UDELAS / IMELCF · Subdirección Regional de Colón · Proyecto Evidencia PA</small>
        </div>
        <span class="boleta-code">${data.codigo || 'ED-CO-001'}</span>
      </div>
      <div class="boleta-grid">
        <div class="boleta-field"><span>Fecha y Hora</span>${data.fecha ? data.fecha.replace('T', ' ') : '—'}</div>
        <div class="boleta-field"><span>Dispositivo / Modelo</span>${data.dispositivo || '—'} / ${data.modelo || '—'}</div>
        <div class="boleta-field"><span>Estado Lógico</span>${data.estado || '—'}</div>
        <div class="boleta-field"><span>Medida de Aislamiento</span>${data.aislamiento || '—'}</div>
        <div class="boleta-field wide"><span>Ubicación y Descripción Visible</span>${data.descripcion || 'Sin descripción registrada.'}</div>
        <div class="boleta-field wide"><span>Observación Técnica / Excepción</span>${data.observacion || 'Sin observaciones.'}</div>
      </div>
      <div class="boleta-firmas">
        <div class="firma-line"><b>Primer Interviniente / Perito</b><br />${data.interviniente || 'Nombre y Cédula'}</div>
        <div class="firma-line"><b>Custodio Receptor (IMELCF / MP)</b><br />Firma, Fecha y Hora de Recepción</div>
      </div>
    </div>
  `;
  localStorage.setItem('evidenciapa-form-preview', JSON.stringify(data));
  toast('Boleta oficial generada.');
});

$('#copyForm').addEventListener('click', async () => {
  const preview = $('#formPreview');
  if (preview.hidden) { toast('Genera primero una vista previa.'); return; }
  try {
    await navigator.clipboard.writeText(preview.innerText);
    toast('Resumen copiado al portapapeles.');
  } catch {
    toast('Selecciona y copia la vista previa manualmente.');
  }
});

$('#printFormBtn').addEventListener('click', () => {
  if ($('#formPreview').hidden) { toast('Genera primero una vista previa del acta.'); return; }
  document.body.classList.add('printing-form');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-form'), 500);
});

// === MODAL DE VIDEO ===
const videoModal = $('#videoModal');
const videoPlayer = $('#videoPlayer');
const videoModalTitle = $('#videoModalTitle');

function closeVideoModal() {
  videoPlayer.pause();
  videoPlayer.removeAttribute('src');
  videoModal.hidden = true;
}

$$('.video-card[data-video]').forEach(card => {
  card.addEventListener('click', () => {
    const src = card.dataset.video;
    const title = card.dataset.videoTitle || 'CÁPSULA DEMOSTRATIVA';
    videoModalTitle.textContent = title;
    videoPlayer.src = src;
    videoModal.hidden = false;
    videoPlayer.play().catch(() => {});
  });
});

$('#videoModalClose').addEventListener('click', closeVideoModal);
$('#videoModalCloseBg').addEventListener('click', closeVideoModal);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !videoModal.hidden) closeVideoModal(); });

$('#clearData').addEventListener('click', () => {
  if (!window.confirm('¿Restablecer los cambios y registros locales de esta herramienta?')) return;
  localStorage.removeItem('evidenciapa-edits');
  localStorage.removeItem('evidenciapa-checks');
  localStorage.removeItem('evidenciapa-logbook');
  localStorage.removeItem('evidenciapa-form-preview');
  window.location.reload();
});

switchPanel('guia');
