import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Plus,
  ExternalLink,
  Pencil,
  Trash2,
  Play,
  History,
  Eye,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { Modal, ConfirmDialog } from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { formatDateShort, validateUrl } from '../utils/validators';

const APP_TYPES = ['Website', 'Web Application', 'REST API'];

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { projects, testRuns, addProject, updateProject, deleteProject } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState({
    name: '',
    websiteUrl: '',
    description: '',
    appType: 'Web Application',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', websiteUrl: '', description: '', appType: 'Web Application' });
    setModalOpen(true);
  };

  const openEdit = (project) => {
    setEditing(project);
    setForm({
      name: project.name,
      websiteUrl: project.websiteUrl,
      description: project.description,
      appType: project.appType || 'Web Application',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Project Name is required.');
      return;
    }
    const urlCheck = validateUrl(form.websiteUrl);
    if (!urlCheck.valid) {
      toast.error(urlCheck.error);
      return;
    }

    if (editing) {
      updateProject(editing.id, {
        name: form.name.trim(),
        websiteUrl: urlCheck.normalized,
        description: form.description.trim(),
        appType: form.appType,
      });
      toast.success('Project updated.');
    } else {
      addProject({ ...form, websiteUrl: urlCheck.normalized });
      toast.success('Project created.');
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Projects</h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Organize target applications locally in your browser for repeatable AI testing.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> Add Project
        </button>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project to save your application URL, description, and type for one-click AI test launches."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> Create First Project
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((proj) => {
            const linkedRuns = testRuns.filter((r) => r.projectId === proj.id);
            return (
              <div
                key={proj.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        {proj.appType}
                      </span>
                      <h3 className="mt-2 truncate text-base font-bold text-slate-900 dark:text-white">{proj.name}</h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setViewing(proj)}
                        title="View Project"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(proj)}
                        title="Edit Project"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-amber-600 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(proj)}
                        title="Delete Project"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <a
                    href={proj.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-xs text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {proj.websiteUrl} <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>

                  <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {proj.description || 'No description provided.'}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="mb-3 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Created {formatDateShort(proj.createdAt)}</span>
                    <span>{linkedRuns.length} test runs</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/new-test?projectId=${proj.id}`)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                    >
                      <Play className="h-3.5 w-3.5" /> Start Testing
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/history?projectId=${proj.id}`)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <History className="h-3.5 w-3.5" /> Previous Tests
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Project' : 'Add New Project'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Project Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g., Customer Billing Portal"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Website URL *</label>
            <input
              type="url"
              required
              value={form.websiteUrl}
              onChange={(e) => setForm((f) => ({ ...f, websiteUrl: e.target.value }))}
              placeholder="https://example.com"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Application Type</label>
            <select
              value={form.appType}
              onChange={(e) => setForm((f) => ({ ...f, appType: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {APP_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Core features, modules, and QA scope..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {editing ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Project Modal */}
      <Modal
        isOpen={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.name || ''}
        subtitle={viewing ? `${viewing.appType} • Created ${formatDateShort(viewing.createdAt)}` : ''}
      >
        {viewing && (
          <div className="space-y-4 text-sm">
            <div>
              <h4 className="text-xs font-semibold uppercase text-slate-500">Application URL</h4>
              <a
                href={viewing.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
              >
                {viewing.websiteUrl} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase text-slate-500">Description</h4>
              <p className="mt-1 text-slate-700 dark:text-slate-300">{viewing.description || '—'}</p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteProject(deleteTarget.id);
          toast.success('Project deleted.');
        }}
        title="Delete Project"
        message={`Are you sure you want to delete project "${deleteTarget?.name}"? Existing test history runs remain accessible in Test History.`}
        confirmLabel="Delete Project"
      />
    </div>
  );
}
