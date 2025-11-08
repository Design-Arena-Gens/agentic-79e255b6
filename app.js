const STORAGE_KEYS = {
  contacts: 'oa_contacts_v1',
  templateIndex: 'oa_template_index_v1',
  templates: 'oa_templates_v1',
  target: 'oa_target_v1',
};

const DEFAULT_TEMPLATES = [
  {
    name: 'Concise HR',
    text: "Hi {firstName}, I'm a {yourRole}. Interested in roles at {company}. Would love to connect!",
  },
  {
    name: 'Mutual Context',
    text: "Hi {firstName}, noticed your work in {company}'s team. I'm a {yourRole}. If relevant, happy to share a brief profile. Thanks!",
  },
  {
    name: 'Warm Recruiter',
    text: "Hi {firstName}, I'm exploring roles in {company}. With a background in {mutualContext}, I value connecting with HR/TA leaders.",
  },
];

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const state = {
  contacts: load(STORAGE_KEYS.contacts, []),
  templates: load(STORAGE_KEYS.templates, DEFAULT_TEMPLATES),
  templateIndex: load(STORAGE_KEYS.templateIndex, 0),
  target: load(STORAGE_KEYS.target, 100),
  yourRole: '',
};

// Elements
const els = {
  targetCount: document.getElementById('targetCount'),
  countSent: document.getElementById('countSent'),
  countTarget: document.getElementById('countTarget'),
  progressFill: document.getElementById('progressFill'),
  kpiTotal: document.getElementById('kpiTotal'),
  kpiRequested: document.getElementById('kpiRequested'),
  kpiAccepted: document.getElementById('kpiAccepted'),
  kpiSkipped: document.getElementById('kpiSkipped'),

  addForm: document.getElementById('addForm'),
  name: document.getElementById('name'),
  company: document.getElementById('company'),
  role: document.getElementById('role'),
  url: document.getElementById('url'),

  bulkDialog: document.getElementById('bulkDialog'),
  bulkAddBtn: document.getElementById('bulkAddBtn'),
  bulkText: document.getElementById('bulkText'),
  bulkCancel: document.getElementById('bulkCancel'),
  bulkConfirm: document.getElementById('bulkConfirm'),

  templateSelect: document.getElementById('templateSelect'),
  templateText: document.getElementById('templateText'),
  saveTemplate: document.getElementById('saveTemplate'),

  search: document.getElementById('search'),
  statusFilter: document.getElementById('statusFilter'),
  contactsTable: document.getElementById('contactsTable'),
  contactsBody: document.getElementById('contactsBody'),

  exportJson: document.getElementById('exportJson'),
  exportCsv: document.getElementById('exportCsv'),
  importJson: document.getElementById('importJson'),
  importCsv: document.getElementById('importCsv'),
};

function renderTemplates() {
  els.templateSelect.innerHTML = '';
  state.templates.forEach((t, i) => {
    const opt = document.createElement('option');
    opt.value = String(i);
    opt.textContent = `${t.name}`;
    els.templateSelect.appendChild(opt);
  });
  els.templateSelect.value = String(state.templateIndex);
  els.templateText.value = state.templates[state.templateIndex]?.text ?? '';
}

function setTemplateIndex(idx) {
  state.templateIndex = idx;
  save(STORAGE_KEYS.templateIndex, idx);
  els.templateText.value = state.templates[idx]?.text ?? '';
}

function updateTemplateText(text) {
  state.templates[state.templateIndex].text = text;
  save(STORAGE_KEYS.templates, state.templates);
}

function addContact({ name, company, role, url }) {
  const contact = { id: uid(), name, company, role, url, status: 'none' };
  state.contacts.unshift(contact);
  persistContacts();
  renderContacts();
}

function removeContact(id) {
  state.contacts = state.contacts.filter(c => c.id !== id);
  persistContacts();
  renderContacts();
}

function updateContactStatus(id, status) {
  const c = state.contacts.find(c => c.id === id);
  if (!c) return;
  c.status = status;
  persistContacts();
  renderContacts();
}

function persistContacts() { save(STORAGE_KEYS.contacts, state.contacts); }

function computeStats() {
  const total = state.contacts.length;
  const requested = state.contacts.filter(c => c.status === 'requested').length;
  const accepted = state.contacts.filter(c => c.status === 'accepted').length;
  const skipped = state.contacts.filter(c => c.status === 'skipped').length;
  return { total, requested, accepted, skipped };
}

function renderStats() {
  const { total, requested, accepted, skipped } = computeStats();
  const sent = requested + accepted;
  els.kpiTotal.textContent = String(total);
  els.kpiRequested.textContent = String(requested);
  els.kpiAccepted.textContent = String(accepted);
  els.kpiSkipped.textContent = String(skipped);

  const target = Number(state.target) || 100;
  els.countTarget.textContent = String(target);
  els.countSent.textContent = String(sent);
  const pct = Math.min(100, Math.round((sent / Math.max(1, target)) * 100));
  els.progressFill.style.width = pct + '%';
}

function normalizeText(s) { return (s || '').toLowerCase(); }

function filterContacts(list) {
  const q = normalizeText(els.search.value);
  const status = els.statusFilter.value;
  return list.filter(c => {
    const matchesQ = !q || [c.name, c.company, c.role].some(v => normalizeText(v).includes(q));
    const matchesStatus = !status || c.status === status;
    return matchesQ && matchesStatus;
  });
}

function renderContacts() {
  renderStats();
  els.contactsBody.innerHTML = '';
  const template = document.getElementById('rowTemplate');
  filterContacts(state.contacts).forEach((c) => {
    const node = template.content.firstElementChild.cloneNode(true);
    node.querySelector('.name').textContent = c.name || '';
    node.querySelector('.company').textContent = c.company || '';
    node.querySelector('.role').textContent = c.role || '';
    const profileLink = node.querySelector('.profile a');
    profileLink.href = c.url || '#';
    profileLink.textContent = c.url ? 'Open' : 'Add URL';

    const statusSel = node.querySelector('.status');
    statusSel.value = c.status || 'none';
    statusSel.addEventListener('change', () => updateContactStatus(c.id, statusSel.value));

    node.querySelector('.copy').addEventListener('click', () => copyMessage(c));
    node.querySelector('.remove').addEventListener('click', () => removeContact(c.id));

    els.contactsBody.appendChild(node);
  });
}

function personalize(template, contact) {
  const firstName = (contact.name || '').trim().split(/\s+/)[0] || '';
  return template
    .replaceAll('{firstName}', firstName)
    .replaceAll('{company}', contact.company || '')
    .replaceAll('{role}', contact.role || '')
    .replaceAll('{yourRole}', state.yourRole || 'software engineer')
    .replaceAll('{mutualContext}', 'problem-solving and shipping quickly');
}

async function copyMessage(contact) {
  const tpl = state.templates[state.templateIndex]?.text || '';
  const text = personalize(tpl, contact);
  try {
    await navigator.clipboard.writeText(text);
    toast('Note copied');
    // Mark as requested
    if (contact.status === 'none') {
      updateContactStatus(contact.id, 'requested');
    }
  } catch {
    alert(text); // fallback: show for manual copy
  }
}

// Toasts
let toastTimeout;
function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.style.position = 'fixed';
    el.style.bottom = '18px';
    el.style.left = '50%';
    el.style.transform = 'translateX(-50%)';
    el.style.background = 'rgba(20,28,60,0.9)';
    el.style.border = '1px solid #314070';
    el.style.color = 'white';
    el.style.padding = '10px 14px';
    el.style.borderRadius = '10px';
    el.style.zIndex = '1000';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { el.style.opacity = '0'; }, 1400);
}

// CSV helpers
function toCsvRow(values) {
  return values.map(v => {
    const s = String(v ?? '');
    if (/[",\n]/.test(s)) return '"' + s.replaceAll('"', '""') + '"';
    return s;
  }).join(',');
}
function fromCsv(text) {
  // Simple CSV parser (no multi-line fields)
  const lines = text.split(/\r?\n/).filter(Boolean);
  const rows = [];
  for (const line of lines) {
    const cells = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQ) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') { inQ = false; }
        else { cur += ch; }
      } else {
        if (ch === ',') { cells.push(cur); cur = ''; }
        else if (ch === '"') { inQ = true; }
        else { cur += ch; }
      }
    }
    cells.push(cur);
    rows.push(cells);
  }
  return rows;
}

// Import/Export
function exportJson() {
  const data = {
    contacts: state.contacts,
    templates: state.templates,
    templateIndex: state.templateIndex,
    target: state.target,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'outreach-data.json'; a.click();
  URL.revokeObjectURL(url);
}

function exportCsv() {
  const header = ['Name','Company','Role','URL','Status'];
  const rows = state.contacts.map(c => [c.name, c.company, c.role, c.url, c.status]);
  const csv = [toCsvRow(header), ...rows.map(toCsvRow)].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'outreach-contacts.csv'; a.click();
  URL.revokeObjectURL(url);
}

function importJsonFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result));
      if (data.contacts) state.contacts = data.contacts;
      if (data.templates) state.templates = data.templates;
      if (typeof data.templateIndex === 'number') state.templateIndex = data.templateIndex;
      if (typeof data.target === 'number') state.target = data.target;
      persistContacts();
      save(STORAGE_KEYS.templates, state.templates);
      save(STORAGE_KEYS.templateIndex, state.templateIndex);
      save(STORAGE_KEYS.target, state.target);
      syncTargetInput();
      renderTemplates();
      renderContacts();
      toast('Imported JSON');
    } catch (e) {
      alert('Invalid JSON file');
    }
  };
  reader.readAsText(file);
}

function importCsvFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    const rows = fromCsv(String(reader.result));
    // Detect header
    const [first, ...rest] = rows;
    let dataRows = rows;
    const header = first.map(h => h.trim().toLowerCase());
    const headerJoin = header.join(',');
    const looksHeader = headerJoin.includes('name') && headerJoin.includes('company');
    if (looksHeader) dataRows = rest;

    const added = [];
    for (const r of dataRows) {
      const [name, company, role, url, status] = r;
      if (!name && !company && !role && !url) continue;
      const contact = { id: uid(), name: name || '', company: company || '', role: role || '', url: url || '', status: status || 'none' };
      added.push(contact);
    }
    state.contacts = [...added, ...state.contacts];
    persistContacts();
    renderContacts();
    toast(`Imported ${added.length} contacts`);
  };
  reader.readAsText(file);
}

function syncTargetInput() {
  els.targetCount.value = String(state.target);
  els.countTarget.textContent = String(state.target);
}

function initTemplatesUI() {
  renderTemplates();
  els.templateSelect.addEventListener('change', () => setTemplateIndex(Number(els.templateSelect.value)));
  els.templateText.addEventListener('input', () => updateTemplateText(els.templateText.value));
  els.saveTemplate.addEventListener('click', () => { updateTemplateText(els.templateText.value); toast('Template saved'); });
}

function initAddForm() {
  els.addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = els.name.value.trim();
    const company = els.company.value.trim();
    const role = els.role.value.trim();
    const url = els.url.value.trim();
    if (!name) { els.name.focus(); return; }
    addContact({ name, company, role, url });
    els.addForm.reset();
    els.name.focus();
  });

  els.bulkAddBtn.addEventListener('click', () => els.bulkDialog.showModal());
  els.bulkCancel.addEventListener('click', (e) => { e.preventDefault(); els.bulkDialog.close(); });
  els.bulkConfirm.addEventListener('click', (e) => {
    e.preventDefault();
    const lines = els.bulkText.value.split(/\r?\n/).filter(Boolean);
    let added = 0;
    for (const line of lines) {
      const parts = line.split('|').map(s => s.trim());
      const [name, company, role, url] = [parts[0]||'', parts[1]||'', parts[2]||'', parts[3]||''];
      if (!name && !company && !role && !url) continue;
      addContact({ name, company, role, url });
      added++;
    }
    els.bulkText.value = '';
    els.bulkDialog.close();
    toast(`Added ${added} contacts`);
  });
}

function initFilters() {
  els.search.addEventListener('input', renderContacts);
  els.statusFilter.addEventListener('change', renderContacts);
}

function initTarget() {
  syncTargetInput();
  els.targetCount.addEventListener('change', () => {
    const val = Math.max(1, Number(els.targetCount.value) || 1);
    state.target = val; save(STORAGE_KEYS.target, val);
    renderStats();
  });
}

function initExportImport() {
  els.exportJson.addEventListener('click', exportJson);
  els.exportCsv.addEventListener('click', exportCsv);
  els.importJson.addEventListener('change', (e) => {
    const file = e.target.files?.[0]; if (file) importJsonFile(file);
    els.importJson.value = '';
  });
  els.importCsv.addEventListener('change', (e) => {
    const file = e.target.files?.[0]; if (file) importCsvFile(file);
    els.importCsv.value = '';
  });
}

function initYourRole() {
  // Optional: first-time inline prompt for yourRole for personalization
  const key = 'oa_your_role_v1';
  try {
    state.yourRole = localStorage.getItem(key) || '';
  } catch { /* ignore */ }
  if (!state.yourRole) {
    setTimeout(() => {
      const r = prompt('Your role/title for messages (e.g., Frontend Engineer)?');
      if (r) {
        state.yourRole = r.trim();
        localStorage.setItem(key, state.yourRole);
      }
    }, 300);
  }
}

function init() {
  initTemplatesUI();
  initAddForm();
  initFilters();
  initTarget();
  initExportImport();
  initYourRole();
  renderContacts();
}

init();
