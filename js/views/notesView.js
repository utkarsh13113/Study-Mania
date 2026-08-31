/**
 * STUDY MANIA — NOTES VIEW CONTROLLER
 * Markdown/plain-text academic notes with subject categorization, search, and session linking.
 */

window.NotesView = {
  allNotes: [],
  allSubjects: [],
  currentSubjectFilter: 'all',
  searchQuery: '',

  async render() {
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      const [notes, subjects] = await Promise.all([
        window.NotesService.getAll(user.id),
        window.SubjectService.getAll(user.id)
      ]);

      this.allNotes = notes;
      this.allSubjects = subjects;

      this.renderSubjectFilterOptions();
      this.renderNotesGrid();
    } catch (err) {
      console.error('Error rendering notes:', err);
      window.App.showToast('Failed to load notes.', 'error');
    }
  },

  renderSubjectFilterOptions() {
    const select = document.getElementById('notes-subject-filter');
    if (!select) return;

    let html = '<option value="all">All Subjects</option>';
    this.allSubjects.forEach((sub) => {
      html += `<option value="${sub.id}">${window.Formatters.escapeHTML(sub.name)}</option>`;
    });
    select.innerHTML = html;
    select.value = this.currentSubjectFilter;
  },

  setSubjectFilter(subjectId) {
    this.currentSubjectFilter = subjectId;
    this.renderNotesGrid();
  },

  setSearch(query) {
    this.searchQuery = query.toLowerCase().trim();
    this.renderNotesGrid();
  },

  renderNotesGrid() {
    const container = document.getElementById('notes-grid-container');
    if (!container) return;

    // Filter
    const filtered = this.allNotes.filter((n) => {
      if (this.currentSubjectFilter !== 'all' && n.subject_id !== this.currentSubjectFilter) {
        return false;
      }
      if (this.searchQuery) {
        const titleMatch = n.title && n.title.toLowerCase().includes(this.searchQuery);
        const contentMatch = n.content && n.content.toLowerCase().includes(this.searchQuery);
        if (!titleMatch && !contentMatch) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
          </div>
          <h4 class="empty-state-title">No Notes Found</h4>
          <p class="empty-state-desc">Create your first note to organize your study reflections and key formulas.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((n) => {
        const subjectBadge = window.Formatters.getSubjectBadge(n.subjects);
        const updatedDate = window.Formatters.formatDate(n.updated_at || n.created_at);
        const sessionTag = n.study_sessions
          ? `<span class="badge" style="background:rgba(16,185,129,0.15); color:#6ee7b7; font-size:0.75rem;">📖 Linked to Session</span>`
          : '';

        return `
          <div class="card note-card" style="display: flex; flex-direction: column; justify-content: space-between; min-height: 180px;">
            <div>
              <div class="flex items-center justify-between mb-2">
                <h4 style="font-size: 1rem; font-weight: 600;">${window.Formatters.escapeHTML(n.title)}</h4>
                ${subjectBadge}
              </div>
              <p style="font-size: 0.875rem; color: var(--text-secondary); white-space: pre-wrap; line-height: 1.5; margin-bottom: 16px;">${window.Formatters.escapeHTML(n.content)}</p>
            </div>
            <div class="flex items-center justify-between" style="border-top: 1px solid var(--border-subtle); padding-top: 12px; margin-top: auto;">
              <div class="flex items-center gap-2">
                <span class="font-mono text-muted" style="font-size: 0.75rem;">${updatedDate}</span>
                ${sessionTag}
              </div>
              <div class="flex items-center gap-2">
                <button type="button" class="btn btn-ghost btn-sm btn-icon" onclick="window.NotesView.openEditModal('${n.id}')" title="Edit Note">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                </button>
                <button type="button" class="btn btn-ghost btn-sm btn-icon text-danger" onclick="window.NotesView.deleteNote('${n.id}')" title="Delete Note">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  },

  openCreateModal() {
    const modal = document.getElementById('note-modal');
    if (!modal) return;

    document.getElementById('note-modal-title').textContent = 'Create Study Note';
    document.getElementById('note-id-input').value = '';
    document.getElementById('note-title-input').value = '';
    document.getElementById('note-content-input').value = '';

    const subSelect = document.getElementById('note-subject-input');
    if (subSelect) {
      subSelect.innerHTML = '<option value="">No Subject (General)</option>' +
        this.allSubjects.map((s) => `<option value="${s.id}">${window.Formatters.escapeHTML(s.name)}</option>`).join('');
    }

    modal.classList.add('open');
  },

  openEditModal(noteId) {
    const note = this.allNotes.find((n) => n.id === noteId);
    if (!note) return;

    const modal = document.getElementById('note-modal');
    if (!modal) return;

    document.getElementById('note-modal-title').textContent = 'Edit Note';
    document.getElementById('note-id-input').value = note.id;
    document.getElementById('note-title-input').value = note.title;
    document.getElementById('note-content-input').value = note.content;

    const subSelect = document.getElementById('note-subject-input');
    if (subSelect) {
      subSelect.innerHTML = '<option value="">No Subject (General)</option>' +
        this.allSubjects.map((s) => `<option value="${s.id}" ${note.subject_id === s.id ? 'selected' : ''}>${window.Formatters.escapeHTML(s.name)}</option>`).join('');
    }

    modal.classList.add('open');
  },

  async saveNoteFromModal(e) {
    if (e) e.preventDefault();
    const user = window.AuthManager.currentUser;
    if (!user) return;

    const noteId = document.getElementById('note-id-input')?.value;
    const title = document.getElementById('note-title-input')?.value.trim();
    const content = document.getElementById('note-content-input')?.value.trim();
    const subject_id = document.getElementById('note-subject-input')?.value || null;

    if (!title || !content) {
      window.App.showToast('Please provide both note title and content.', 'warning');
      return;
    }

    try {
      if (noteId) {
        await window.NotesService.update(noteId, user.id, {
          title,
          content,
          subject_id
        });
        window.App.showToast('Note updated successfully.', 'success');
      } else {
        await window.NotesService.create(user.id, {
          title,
          content,
          subject_id
        });
        window.App.showToast('Note created successfully.', 'success');
      }

      document.getElementById('note-modal')?.classList.remove('open');
      await this.render();
    } catch (err) {
      console.error('Error saving note:', err);
      window.App.showToast('Failed to save note: ' + err.message, 'error');
    }
  },

  async deleteNote(noteId) {
    if (!confirm('Are you sure you want to delete this note?')) return;
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      await window.NotesService.delete(noteId, user.id);
      this.allNotes = this.allNotes.filter((n) => n.id !== noteId);
      this.renderNotesGrid();
      window.App.showToast('Note deleted.', 'info');
    } catch (err) {
      console.error('Error deleting note:', err);
      window.App.showToast('Failed to delete note: ' + err.message, 'error');
    }
  }
};
