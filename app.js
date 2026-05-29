/* app.js - Lógica principal del Bloc de Notas */

/* ----- Config & selectores ----- */
const STORAGE_KEY = 'bloc-notas-v1';
const THEME_KEY = 'bloc-notas-theme';

const notesListEl = document.getElementById('notesList');
const newNoteBtn = document.getElementById('newNoteBtn');
const noteTitleEl = document.getElementById('noteTitle');
const noteBodyEl = document.getElementById('noteBody');
const deleteBtn = document.getElementById('deleteBtn');
const exportBtn = document.getElementById('exportBtn');
const themeToggle = document.getElementById('themeToggle');
const searchInput = document.getElementById('search');
const emptyState = document.getElementById('emptyState');

let notes = [];           // Array de notas {id, title, body, updated}
let activeId = null;      // id de la nota activa
let saveTimer = null;     // temporizador debounce para autoguardado

/* ----- Utilidades ----- */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2,8);
}

function saveToStorage(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function loadFromStorage(){
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    notes = raw ? JSON.parse(raw) : [];
  } catch(e){
    notes = [];
  }
}

/* ----- Renderizado ----- */
function renderNotesList(filter = ''){
  notesListEl.innerHTML = '';
  const filtered = notes
    .slice()
    .sort((a,b)=> b.updated - a.updated)
    .filter(n => (n.title + ' ' + n.body).toLowerCase().includes(filter.toLowerCase()));

  if(filtered.length === 0){
    emptyState.style.display = 'block';
  } else {
    emptyState.style.display = 'none';
  }

  for(const n of filtered){
    const li = document.createElement('li');
    li.className = 'note-item' + (n.id === activeId ? ' active' : '');
    li.dataset.id = n.id;

    const t = document.createElement('p');
    t.className = 'note-title';
    t.textContent = n.title || 'Sin título';

    const p = document.createElement('p');
    p.className = 'note-preview';
    p.textContent = (n.body || '').replace(/\s+/g,' ').trim();

    li.appendChild(t);
    li.appendChild(p);

    li.addEventListener('click', ()=> openNote(n.id));
    notesListEl.appendChild(li);
  }
}

/* ----- Operaciones CRUD ----- */
function createNote(){
  const newNote = { id: uid(), title: '', body: '', updated: Date.now() };
  notes.push(newNote);
  activeId = newNote.id;
  saveToStorage();
  renderNotesList(searchInput.value);
  openNote(activeId);
}

function openNote(id){
  const n = notes.find(x=>x.id===id);
  if(!n) return;
  activeId = id;
  noteTitleEl.value = n.title;
  noteBodyEl.value = n.body;
  renderNotesList(searchInput.value);
  noteTitleEl.focus();
}

function updateActiveNote(){
  if(!activeId) return;
  const n = notes.find(x=>x.id===activeId);
  if(!n) return;
  n.title = noteTitleEl.value;
  n.body = noteBodyEl.value;
  n.updated = Date.now();
  saveToStorage();
  renderNotesList(searchInput.value);
}

/* Debounce para evitar guardados constantes */
function debounceSave(ms = 450){
  if(saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(()=> {
    updateActiveNote();
    saveTimer = null;
  }, ms);
}

/* Eliminar con confirmación */
function deleteActiveNote(){
  if(!activeId) return;
  const n = notes.find(x=>x.id===activeId);
  if(!n) return;
  const ok = confirm('¿Eliminar nota "' + (n.title || 'Sin título') + '"? Esta acción no se puede deshacer.');
  if(!ok) return;
  notes = notes.filter(x=>x.id!==activeId);
  activeId = notes.length ? notes[0].id : null;
  saveToStorage();
  renderNotesList(searchInput.value);
  if(activeId) openNote(activeId);
  else { noteTitleEl.value = ''; noteBodyEl.value = ''; }
}

/* Exportar nota activa como .txt */
function exportActiveNote(){
  if(!activeId) return alert('No hay nota activa para exportar.');
  const n = notes.find(x=>x.id===activeId);
  const blob = new Blob([ (n.title ? n.title + '\n\n' : '') + (n.body || '') ], {type: 'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeTitle = (n.title || 'nota').replace(/[^\w-_ ]+/g,'').slice(0,60) || 'nota';
  a.href = url;
  a.download = safeTitle + '.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ----- Tema (claro/oscuro) ----- */
function applyTheme(theme){
  if(theme === 'dark') document.body.classList.add('dark');
  else document.body.classList.remove('dark');
  localStorage.setItem(THEME_KEY, theme);
}

function toggleTheme(){
  const now = document.body.classList.contains('dark') ? 'light' : 'dark';
  applyTheme(now);
}

/* ----- Inicialización ----- */
function init(){
  loadFromStorage();
  const savedTheme = localStorage.getItem(THEME_KEY) || (window.matchMedia && window.matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);

  if(notes.length === 0){
    // crear nota inicial vacía para buena UX
    createNote();
  } else {
    activeId = notes[0].id;
    renderNotesList();
    openNote(activeId);
  }

  // eventos
  newNoteBtn.addEventListener('click', ()=> createNote());
  noteTitleEl.addEventListener('input', ()=> debounceSave());
  noteBodyEl.addEventListener('input', ()=> debounceSave());
  deleteBtn.addEventListener('click', ()=> deleteActiveNote());
  exportBtn.addEventListener('click', ()=> exportActiveNote());
  themeToggle.addEventListener('click', ()=> toggleTheme());
  searchInput.addEventListener('input', (e)=> renderNotesList(e.target.value));
}

/* Ejecutar */
init();
