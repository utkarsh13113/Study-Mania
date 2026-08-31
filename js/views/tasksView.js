/**
 * STUDY MANIA — TASKS VIEW CONTROLLER
 * Task manager with priority sorting, subject filtering, due dates, completion animation, and modals.
 */

window.TasksView = {
  currentFilter: 'all',
  currentSubjectFilter: 'all',
  currentSort: 'priority',
  searchQuery: '',
  allTasks: [],
  allSubjects: [],

  async render() {
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      const [tasks, subjects] = await Promise.all([
        window.TaskService.getAll(user.id),
        window.SubjectService.getAll(user.id)
      ]);

      this.allTasks = tasks;
      this.allSubjects = subjects;

      this.renderSubjectFilterOptions();
      this.renderTasksList();
    } catch (err) {
      console.error('Error loading tasks:', err);
      window.App.showToast('Failed to load tasks.', 'error');
    }
  },

  renderSubjectFilterOptions() {
    const select = document.getElementById('task-subject-filter-select');
    if (!select) return;

    let html = '<option value="all">All Subjects</option>';
    this.allSubjects.forEach((sub) => {
      html += `<option value="${sub.id}">${window.Formatters.escapeHTML(sub.name)}</option>`;
    });
    select.innerHTML = html;
    select.value = this.currentSubjectFilter;
  },

  setFilter(filter) {
    this.currentFilter = filter;
    document.querySelectorAll('.task-filter-btn').forEach((btn) => {
      if (btn.dataset.filter === filter) btn.classList.add('active');
      else btn.classList.remove('active');
    });
    this.renderTasksList();
  },

  setSubjectFilter(subjectId) {
    this.currentSubjectFilter = subjectId;
    this.renderTasksList();
  },

  setSort(sortKey) {
    this.currentSort = sortKey;
    this.renderTasksList();
  },

  setSearch(query) {
    this.searchQuery = query.toLowerCase().trim();
    this.renderTasksList();
  },

  renderTasksList() {
    const container = document.getElementById('tasks-items-container');
    if (!container) return;

    const now = new Date();
    const todayKey = window.Calculations.getDateKey(now);

    // 1. Filter
    let filtered = this.allTasks.filter((t) => {
      // Search filter
      if (this.searchQuery) {
        const titleMatch = t.title.toLowerCase().includes(this.searchQuery);
        const notesMatch = t.notes && t.notes.toLowerCase().includes(this.searchQuery);
        if (!titleMatch && !notesMatch) return false;
      }

      // Subject filter
      if (this.currentSubjectFilter !== 'all' && t.subject_id !== this.currentSubjectFilter) {
        return false;
      }

      // Status/Date Filter
      if (this.currentFilter === 'today') {
        return !t.completed && t.due_date === todayKey;
      }
      if (this.currentFilter === 'upcoming') {
        return !t.completed && t.due_date && t.due_date > todayKey;
      }
      if (this.currentFilter === 'completed') {
        return t.completed;
      }
      if (this.currentFilter === 'pending') {
        return !t.completed;
      }

      return true; // 'all'
    });

    // 2. Sort
    filtered.sort((a, b) => {
      if (this.currentSort === 'priority') {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (a.priority || 3) - (b.priority || 3);
      }
      if (this.currentSort === 'due_date') {
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date) - new Date(b.due_date);
      }
      if (this.currentSort === 'created') {
        return new Date(b.created_at) - new Date(a.created_at);
      }
      return 0;
    });

    // 3. Render
    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
          </div>
          <h4 class="empty-state-title">You're all caught up!</h4>
          <p class="empty-state-desc">No tasks match your current filter. Add a new task to organize your study schedule.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((t) => {
        const priorityBadge = window.Formatters.getPriorityBadge(t.priority);
        const subjectBadge = window.Formatters.getSubjectBadge(t.subjects);
        const isOverdue = !t.completed && t.due_date && t.due_date < todayKey;
        const dueText = t.due_date
          ? `<span class="font-mono ${isOverdue ? 'text-danger' : 'text-muted'}" style="font-size: 0.75rem;">Due: ${window.Formatters.formatDate(t.due_date, { month: 'short', day: 'numeric' })} ${isOverdue ? '(Overdue)' : ''}</span>`
          : '';

        return `
          <div class="task-item flex items-center justify-between ${t.completed ? 'completed' : ''}" style="padding: 14px 18px; background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); margin-bottom: 10px; transition: all var(--transition-fast);">
            <div class="flex items-center gap-3" style="flex: 1; min-width: 0;">
              <input type="checkbox" ${t.completed ? 'checked' : ''} onchange="window.TasksView.toggleTask('${t.id}', this.checked)" style="width: 18px; height: 18px; cursor: pointer; accent-color: var(--accent-primary);" />
              <div style="flex: 1; min-width: 0;">
                <div class="flex items-center gap-2 flex-wrap">
                  <span style="font-size: 0.9375rem; font-weight: 500; text-decoration: ${t.completed ? 'line-through' : 'none'}; color: ${t.completed ? 'var(--text-muted)' : 'var(--text-primary)'};">${window.Formatters.escapeHTML(t.title)}</span>
                  ${priorityBadge}
                  ${subjectBadge}
                </div>
                ${t.notes ? `<p style="font-size: 0.8125rem; color: var(--text-muted); margin-top: 4px;">${window.Formatters.escapeHTML(t.notes)}</p>` : ''}
              </div>
            </div>
            <div class="flex items-center gap-3">
              ${dueText}
              <button type="button" class="btn btn-ghost btn-sm btn-icon" onclick="window.TasksView.openEditModal('${t.id}')" title="Edit Task">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              </button>
              <button type="button" class="btn btn-ghost btn-sm btn-icon text-danger" onclick="window.TasksView.deleteTask('${t.id}')" title="Delete Task">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              </button>
            </div>
          </div>
        `;
      })
      .join('');
  },

  async toggleTask(taskId, completed) {
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      await window.TaskService.toggleComplete(taskId, user.id, completed);
      const item = this.allTasks.find((t) => t.id === taskId);
      if (item) {
        item.completed = completed;
        item.completed_at = completed ? new Date().toISOString() : null;
      }
      this.renderTasksList();
      window.App.showToast(completed ? 'Task completed!' : 'Task marked pending.', 'success');
    } catch (err) {
      console.error('Error toggling task:', err);
      window.App.showToast('Failed to update task: ' + err.message, 'error');
    }
  },

  openCreateModal() {
    const modal = document.getElementById('task-modal');
    if (!modal) return;

    document.getElementById('task-modal-title').textContent = 'Create New Task';
    document.getElementById('task-id-input').value = '';
    document.getElementById('task-title-input').value = '';
    document.getElementById('task-notes-input').value = '';
    document.getElementById('task-due-input').value = '';
    document.getElementById('task-priority-input').value = '3';

    // Populate Subjects
    const subSelect = document.getElementById('task-subject-input');
    if (subSelect) {
      subSelect.innerHTML = '<option value="">No Subject (General)</option>' +
        this.allSubjects.map((s) => `<option value="${s.id}">${window.Formatters.escapeHTML(s.name)}</option>`).join('');
    }

    modal.classList.add('open');
  },

  openEditModal(taskId) {
    const task = this.allTasks.find((t) => t.id === taskId);
    if (!task) return;

    const modal = document.getElementById('task-modal');
    if (!modal) return;

    document.getElementById('task-modal-title').textContent = 'Edit Task';
    document.getElementById('task-id-input').value = task.id;
    document.getElementById('task-title-input').value = task.title;
    document.getElementById('task-notes-input').value = task.notes || '';
    document.getElementById('task-due-input').value = task.due_date || '';
    document.getElementById('task-priority-input').value = String(task.priority || 3);

    const subSelect = document.getElementById('task-subject-input');
    if (subSelect) {
      subSelect.innerHTML = '<option value="">No Subject (General)</option>' +
        this.allSubjects.map((s) => `<option value="${s.id}" ${task.subject_id === s.id ? 'selected' : ''}>${window.Formatters.escapeHTML(s.name)}</option>`).join('');
    }

    modal.classList.add('open');
  },

  async saveTaskFromModal(e) {
    if (e) e.preventDefault();
    const user = window.AuthManager.currentUser;
    if (!user) return;

    const taskId = document.getElementById('task-id-input')?.value;
    const title = document.getElementById('task-title-input')?.value.trim();
    const subject_id = document.getElementById('task-subject-input')?.value || null;
    const notes = document.getElementById('task-notes-input')?.value.trim() || null;
    const due_date = document.getElementById('task-due-input')?.value || null;
    const priority = parseInt(document.getElementById('task-priority-input')?.value, 10) || 3;

    if (!title) {
      window.App.showToast('Please enter a task title.', 'warning');
      return;
    }

    try {
      if (taskId) {
        // Update
        const updated = await window.TaskService.update(taskId, user.id, {
          title,
          subject_id,
          notes,
          due_date,
          priority
        });
        const idx = this.allTasks.findIndex((t) => t.id === taskId);
        if (idx !== -1) this.allTasks[idx] = updated;
        window.App.showToast('Task updated successfully.', 'success');
      } else {
        // Create
        const created = await window.TaskService.create(user.id, {
          title,
          subject_id,
          notes,
          due_date,
          priority
        });
        this.allTasks.unshift(created);
        window.App.showToast('Task created successfully.', 'success');
      }

      document.getElementById('task-modal')?.classList.remove('open');
      this.renderTasksList();
    } catch (err) {
      console.error('Error saving task:', err);
      window.App.showToast('Failed to save task: ' + err.message, 'error');
    }
  },

  async deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      await window.TaskService.delete(taskId, user.id);
      this.allTasks = this.allTasks.filter((t) => t.id !== taskId);
      this.renderTasksList();
      window.App.showToast('Task deleted.', 'info');
    } catch (err) {
      console.error('Error deleting task:', err);
      window.App.showToast('Failed to delete task: ' + err.message, 'error');
    }
  }
};
