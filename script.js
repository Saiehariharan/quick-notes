// QuickNotes - Main JavaScript

const STORAGE_KEY = "quickNotesData";

let notes = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let currentFilter = "all";
let editingNoteId = null;

const notesGrid = document.getElementById("notesGrid");
const noteModal = document.getElementById("noteModal");
const noteForm = document.getElementById("noteForm");
const noteTitle = document.getElementById("noteTitle");
const noteContent = document.getElementById("noteContent");
const noteCategory = document.getElementById("noteCategory");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const emptyState = document.getElementById("emptyState");
const toast = document.getElementById("toast");

// Save notes in browser Local Storage
function saveNotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

// Prevent user content from being treated as HTML
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// Show notification
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// Format date
function formatDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

// Display today's date
document.getElementById("todayDate").textContent =
  new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  });

// Update dashboard statistics
function updateStats() {
  document.getElementById("totalNotes").textContent = notes.length;

  document.getElementById("pinnedNotes").textContent =
    notes.filter(note => note.pinned).length;

  document.getElementById("totalCategories").textContent =
    new Set(notes.map(note => note.category)).size;

  document.getElementById("allCount").textContent = notes.length;
}

// Create note card
function createNoteCard(note) {
  const card = document.createElement("article");
  card.className = `note-card ${note.color}`;

  const title = escapeHTML(note.title);
  const content = escapeHTML(note.content);
  const category = escapeHTML(note.category);
  const date = formatDate(note.updatedAt || note.createdAt);

  card.innerHTML = `
    <div class="note-top">
      <span class="category-tag">${category}</span>

      <div class="note-menu">
        <button class="pin-btn" title="${note.pinned ? "Unpin" : "Pin"} note">
          ${note.pinned ? "★" : "☆"}
        </button>
        <button class="edit-btn" title="Edit note">✎</button>
        <button class="delete-btn" title="Delete note">×</button>
      </div>
    </div>

    <h3>${title}</h3>

    <p class="note-content">${content}</p>

    <div class="note-footer">
      <span>${date}</span>
      <span>${note.content.length} characters</span>
    </div>
  `;

  card.querySelector(".pin-btn").addEventListener("click", () => {
    togglePin(note.id);
  });

  card.querySelector(".edit-btn").addEventListener("click", () => {
    editNote(note.id);
  });

  card.querySelector(".delete-btn").addEventListener("click", () => {
    deleteNote(note.id);
  });

  return card;
}

// Render notes
function renderNotes() {
  notesGrid.innerHTML = "";

  const searchTerm = searchInput.value.toLowerCase().trim();

  let filteredNotes = [...notes];

  // Filter notes
  if (currentFilter === "pinned") {
    filteredNotes = filteredNotes.filter(note => note.pinned);
  } else if (currentFilter === "recent") {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    filteredNotes = filteredNotes.filter(note =>
      new Date(note.updatedAt || note.createdAt).getTime() >= sevenDaysAgo
    );
  } else if (currentFilter !== "all") {
    filteredNotes = filteredNotes.filter(note =>
      note.category === currentFilter
    );
  }

  // Search notes
  if (searchTerm) {
    filteredNotes = filteredNotes.filter(note =>
      note.title.toLowerCase().includes(searchTerm) ||
      note.content.toLowerCase().includes(searchTerm) ||
      note.category.toLowerCase().includes(searchTerm)
    );
  }

  // Sort notes
  if (sortSelect.value === "newest") {
    filteredNotes.sort((a, b) =>
      new Date(b.updatedAt || b.createdAt) -
      new Date(a.updatedAt || a.createdAt)
    );
  } else if (sortSelect.value === "oldest") {
    filteredNotes.sort((a, b) =>
      new Date(a.updatedAt || a.createdAt) -
      new Date(b.updatedAt || b.createdAt)
    );
  } else if (sortSelect.value === "az") {
    filteredNotes.sort((a, b) => a.title.localeCompare(b.title));
  }

  // Pinned notes appear first in normal views
  if (currentFilter !== "pinned" && sortSelect.value !== "az") {
    filteredNotes.sort((a, b) =>
      Number(b.pinned) - Number(a.pinned)
    );
  }

  // Display cards
  filteredNotes.forEach(note => {
    notesGrid.appendChild(createNoteCard(note));
  });

  emptyState.style.display = filteredNotes.length === 0 ? "block" : "none";

  document.getElementById("headingCount").textContent =
    filteredNotes.length;

  updateStats();
}

// Open modal
function openModal() {
  noteModal.classList.add("show");
  document.body.style.overflow = "hidden";
  setTimeout(() => noteTitle.focus(), 100);
}

// Close modal
function closeModal() {
  noteModal.classList.remove("show");
  document.body.style.overflow = "";
  noteForm.reset();
  document.getElementById("charCount").textContent = "0 / 3000";
  editingNoteId = null;
}

// Create new note
function createNewNote() {
  editingNoteId = null;
  noteForm.reset();

  document.getElementById("modalTitle").textContent = "Create a Note";

  document.querySelector(
    'input[name="noteColor"][value="lavender"]'
  ).checked = true;

  openModal();
}

// Edit existing note
function editNote(id) {
  const note = notes.find(item => item.id === id);

  if (!note) return;

  editingNoteId = id;

  document.getElementById("modalTitle").textContent = "Edit Your Note";

  noteTitle.value = note.title;
  noteContent.value = note.content;
  noteCategory.value = note.category;

  document.querySelector(
    `input[name="noteColor"][value="${note.color}"]`
  ).checked = true;

  document.getElementById("charCount").textContent =
    `${note.content.length} / 3000`;

  openModal();
}

// Save note
noteForm.addEventListener("submit", function(event) {
  event.preventDefault();

  const title = noteTitle.value.trim();
  const content = noteContent.value.trim();

  if (!title || !content) {
    showToast("Please fill in all required fields.");
    return;
  }

  const selectedColor = document.querySelector(
    'input[name="noteColor"]:checked'
  ).value;

  if (editingNoteId) {
    const note = notes.find(item => item.id === editingNoteId);

    if (!note) return;

    note.title = title;
    note.content = content;
    note.category = noteCategory.value;
    note.color = selectedColor;
    note.updatedAt = new Date().toISOString();

    showToast("Your note has been updated! ✨");
  } else {
    const newNote = {
      id: Date.now().toString(),
      title,
      content,
      category: noteCategory.value,
      color: selectedColor,
      pinned: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    notes.unshift(newNote);
    showToast("New note created successfully! ✨");
  }

  saveNotes();
  closeModal();
  renderNotes();
});

// Pin / Unpin note
function togglePin(id) {
  const note = notes.find(item => item.id === id);

  if (!note) return;

  note.pinned = !note.pinned;
  note.updatedAt = new Date().toISOString();

  saveNotes();
  renderNotes();

  showToast(note.pinned ? "Note pinned! ★" : "Note unpinned.");
}

// Delete note
function deleteNote(id) {
  const confirmed = confirm("Are you sure you want to delete this note?");

  if (!confirmed) return;

  notes = notes.filter(note => note.id !== id);

  saveNotes();
  renderNotes();

  showToast("Note deleted successfully.");
}

// Sidebar navigation
document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    currentFilter = button.dataset.filter;

    const titles = {
      all: "All Notes",
      pinned: "Pinned Notes",
      recent: "Recently Edited",
      Personal: "Personal Notes",
      Work: "Work Notes",
      Study: "Study Notes",
      Ideas: "Ideas"
    };

    document.getElementById("pageTitle").textContent =
      titles[currentFilter];

    document.getElementById("notesHeading").childNodes[0].textContent =
      titles[currentFilter] + " ";

    renderNotes();
  });
});

// Search
searchInput.addEventListener("input", renderNotes);

// Sorting
sortSelect.addEventListener("change", renderNotes);

// Character counter
noteContent.addEventListener("input", () => {
  document.getElementById("charCount").textContent =
    `${noteContent.value.length} / 3000`;
});

// Buttons
document.getElementById("newNoteBtn").addEventListener("click", createNewNote);
document.getElementById("emptyCreateBtn").addEventListener("click", createNewNote);
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);

// Close modal when clicking outside
noteModal.addEventListener("click", event => {
  if (event.target === noteModal) {
    closeModal();
  }
});

// Keyboard shortcuts
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && noteModal.classList.contains("show")) {
    closeModal();
  }

  if (
    event.key === "/" &&
    !noteModal.classList.contains("show") &&
    !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)
  ) {
    event.preventDefault();
    searchInput.focus();
  }

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "n"
  ) {
    event.preventDefault();
    createNewNote();
  }
});

// Initial load
renderNotes();