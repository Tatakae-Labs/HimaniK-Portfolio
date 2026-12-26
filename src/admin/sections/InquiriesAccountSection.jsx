import { useEffect, useState } from 'react';
import { Check, Trash2, UserPlus, Search, Edit3, Plus } from 'lucide-react';
import { apiRequest } from '../api';
import { Badge, BulkActionBar, Field, Modal, btnPrimaryCls, btnSecondaryCls, inputCls } from '../components/AdminUI';

export default function InquiriesAccountSection({ user, onUserUpdate, notify, confirm }) {
  const [subTab, setSubTab] = useState('inquiries');
  const [inquiries, setInquiries] = useState([]);
  const [inqFilter, setInqFilter] = useState('all');
  const [editingInquiry, setEditingInquiry] = useState(null);
  const [selectedInqIds, setSelectedInqIds] = useState([]);
  const [selectedLogIds, setSelectedLogIds] = useState([]);

  const [profile, setProfile] = useState({
    name: user?.name || '',
    avatar_url: user?.avatar_url || '',
    currentPassword: '',
    newPassword: '',
  });

  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'editor' });
  const [editingUser, setEditingUser] = useState(null);

  const [logs, setLogs] = useState([]);
  const [logSearch, setLogSearch] = useState('');

  const loadInquiries = async () => {
    const q = inqFilter === 'all' ? '' : `?status=${inqFilter}`;
    const d = await apiRequest(`/api/admin/inquiries${q}`);
    setInquiries(d.inquiries || []);
  };

  const loadUsers = async () => {
    if (user?.role !== 'admin') return;
    const d = await apiRequest('/api/admin/users');
    setUsers(d.users || []);
  };

  const loadLogs = async () => {
    const q = logSearch.trim() ? `?q=${encodeURIComponent(logSearch.trim())}` : '';
    const d = await apiRequest(`/api/admin/logs${q}`);
    setLogs(d.logs || []);
  };

  useEffect(() => {
    if (subTab === 'inquiries') loadInquiries().catch((e) => notify(e.message, 'error'));
    if (subTab === 'users') loadUsers().catch((e) => notify(e.message, 'error'));
    if (subTab === 'logs') loadLogs().catch((e) => notify(e.message, 'error'));
  }, [subTab, inqFilter]);

  const setInquiryStatus = async (id, status) => {
    await apiRequest(`/api/admin/inquiries/${id}`, { method: 'PUT', body: { status } });
    notify(`Marked inquiry as ${status}.`);
    loadInquiries();
  };

  const saveInquiry = async (e) => {
    e.preventDefault();
    try {
      if (editingInquiry.id) {
        await apiRequest(`/api/admin/inquiries/${editingInquiry.id}`, {
          method: 'PUT',
          body: editingInquiry,
        });
        notify('Inquiry updated.');
      } else {
        await apiRequest('/api/admin/inquiries', {
          method: 'POST',
          body: editingInquiry,
        });
        notify('Inquiry created.');
      }
      setEditingInquiry(null);
      loadInquiries();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteInquiry = (id) => {
    confirm({
      title: 'Delete Inquiry',
      message: 'Remove this inquiry permanently?',
      danger: true,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await apiRequest(`/api/admin/inquiries/${id}`, { method: 'DELETE' });
        notify('Inquiry deleted.');
        loadInquiries();
      },
    });
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const d = await apiRequest('/api/admin/profile', { method: 'PUT', body: profile });
      if (onUserUpdate) onUserUpdate(d.user);
      setProfile((p) => ({ ...p, currentPassword: '', newPassword: '' }));
      notify('Profile updated.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const createUser = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/users', { method: 'POST', body: newUser });
      setNewUser({ name: '', email: '', password: '', role: 'editor' });
      notify('User created.');
      loadUsers();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const saveEditedUser = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/admin/users/${editingUser.id}`, {
        method: 'PUT',
        body: editingUser,
      });
      setEditingUser(null);
      notify('User updated.');
      loadUsers();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteLogEntry = async (id) => {
    try {
      await apiRequest(`/api/admin/logs/${id}`, { method: 'DELETE' });
      notify('Log entry deleted.');
      loadLogs();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleInq = (id) =>
    setSelectedInqIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const runInqBulk = async (action) => {
    if (!selectedInqIds.length) return;
    const exec = async () => {
      try {
        const res = await apiRequest('/api/admin/inquiries/bulk', {
          method: 'POST',
          body: { ids: selectedInqIds, action },
        });
        notify(`Updated ${res.affected} inquiry(ies).`);
        setSelectedInqIds([]);
        loadInquiries();
      } catch (err) {
        notify(err.message, 'error');
      }
    };
    if (action === 'delete') {
      confirm({
        title: 'Delete Selected Inquiries',
        message: `Delete ${selectedInqIds.length} selected inquiry(ies)?`,
        danger: true,
        confirmLabel: 'Delete All',
        onConfirm: exec,
      });
    } else {
      await exec();
    }
  };

  const toggleLog = (id) =>
    setSelectedLogIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const runLogsBulkDelete = () => {
    if (!selectedLogIds.length) return;
    confirm({
      title: 'Delete Selected Logs',
      message: `Delete ${selectedLogIds.length} selected log entries?`,
      danger: true,
      confirmLabel: 'Delete Selected',
      onConfirm: async () => {
        try {
          const res = await apiRequest('/api/admin/logs/bulk', {
            method: 'POST',
            body: { ids: selectedLogIds },
          });
          notify(`Deleted ${res.affected} log(s).`);
          setSelectedLogIds([]);
          loadLogs();
        } catch (err) {
          notify(err.message, 'error');
        }
      },
    });
  };

  const clearAllLogs = () => {
    confirm({
      title: 'Clear Audit Logs',
      message: 'Delete all audit log entries? This cannot be undone.',
      danger: true,
      confirmLabel: 'Clear All',
      onConfirm: async () => {
        try {
          await apiRequest('/api/admin/logs', { method: 'DELETE' });
          notify('Audit logs cleared.');
          loadLogs();
        } catch (err) {
          notify(err.message, 'error');
        }
      },
    });
  };

  const deleteUser = (u) => {
    confirm({
      title: 'Delete User',
      message: `Remove account ${u.email}?`,
      danger: true,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        try {
          await apiRequest(`/api/admin/users/${u.id}`, { method: 'DELETE' });
          notify('User removed.');
          loadUsers();
        } catch (err) {
          notify(err.message, 'error');
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#262626] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#888888]">Operations</p>
          <h2 className="mt-1 font-display text-2xl font-medium text-white sm:text-3xl">
            Inquiries, Account &amp; Logs
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'inquiries', label: 'Inquiries' },
            { id: 'profile', label: 'My Account' },
            ...(user?.role === 'admin' ? [{ id: 'users', label: 'Team / RBAC' }] : []),
            { id: 'logs', label: 'Audit Logs' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`border px-3 py-2 text-xs uppercase tracking-[0.12em] ${
                subTab === t.id
                  ? 'border-white bg-white text-[#0A0A0A]'
                  : 'border-[#2A2A2A] bg-[#141414] text-[#A3A3A3] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* INQUIRIES */}
      {subTab === 'inquiries' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 border border-[#2A2A2A] px-2.5 py-1.5 text-[11px] text-[#A3A3A3]">
                <input
                  type="checkbox"
                  checked={inquiries.length > 0 && inquiries.every((i) => selectedInqIds.includes(i.id))}
                  onChange={(e) => setSelectedInqIds(e.target.checked ? inquiries.map((i) => i.id) : [])}
                />
                All
              </label>
              {['all', 'new', 'resolved'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setInqFilter(s)}
                  className={`border px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] ${
                    inqFilter === s ? 'border-white text-white' : 'border-[#2A2A2A] text-[#888888]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingInquiry({
                  name: '',
                  email: '',
                  project_type: 'Commercial',
                  message: '',
                  status: 'new',
                })
              }
              className={btnPrimaryCls}
            >
              <Plus className="h-3.5 w-3.5" /> Add Inquiry
            </button>
          </div>

          <BulkActionBar count={selectedInqIds.length} onClear={() => setSelectedInqIds([])}>
            <button type="button" onClick={() => runInqBulk('resolve')} className={btnSecondaryCls}>Resolve</button>
            <button type="button" onClick={() => runInqBulk('reopen')} className={btnSecondaryCls}>Reopen</button>
            <button
              type="button"
              onClick={() => runInqBulk('delete')}
              className="border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs uppercase tracking-[0.12em] text-red-200 hover:bg-red-500/25"
            >
              Delete
            </button>
          </BulkActionBar>

          {inquiries.length === 0 ? (
            <div className="border border-[#262626] bg-[#141414] py-12 text-center text-xs text-[#666666]">
              No inquiries found.
            </div>
          ) : (
            <div className="space-y-3">
              {inquiries.map((inq) => {
                const isSelected = selectedInqIds.includes(inq.id);
                return (
                <div key={inq.id} className={`border p-5 ${isSelected ? 'border-white bg-[#1A1A1A]' : 'border-[#262626] bg-[#141414]'}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleInq(inq.id)}
                        />
                        <h4 className="font-medium text-white">{inq.name}</h4>
                        <Badge tone={inq.status === 'new' ? 'amber' : 'green'}>{inq.status}</Badge>
                        <Badge>{inq.project_type}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-[#888888]">
                        {inq.email} · {inq.created_at}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingInquiry({ ...inq })}
                        className="border border-[#2A2A2A] p-2 text-[#888888] hover:border-white hover:text-white"
                        title="Edit inquiry"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setInquiryStatus(inq.id, inq.status === 'new' ? 'resolved' : 'new')
                        }
                        className={btnSecondaryCls}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {inq.status === 'new' ? 'Resolve' : 'Reopen'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteInquiry(inq.id)}
                        className="border border-[#2A2A2A] p-2 text-[#888888] hover:border-red-500/40 hover:text-red-400"
                        title="Delete inquiry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm text-[#D4D4D4]">{inq.message}</p>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PROFILE */}
      {subTab === 'profile' && (
        <form onSubmit={saveProfile} className="max-w-xl space-y-4 border border-[#262626] bg-[#141414] p-6">
          <div className="flex items-center justify-between border-b border-[#262626] pb-3">
            <span className="text-sm font-medium text-white">{user?.email}</span>
            <Badge tone="blue">{user?.role}</Badge>
          </div>
          <Field label="Display Name">
            <input
              className={inputCls}
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
          </Field>
          <Field label="Current Password (only to change password)">
            <input
              type="password"
              className={inputCls}
              value={profile.currentPassword}
              onChange={(e) => setProfile({ ...profile, currentPassword: e.target.value })}
            />
          </Field>
          <Field label="New Password (min 8 characters)">
            <input
              type="password"
              className={inputCls}
              value={profile.newPassword}
              onChange={(e) => setProfile({ ...profile, newPassword: e.target.value })}
            />
          </Field>
          <button type="submit" className={btnPrimaryCls}>
            Update Account
          </button>
        </form>
      )}

      {/* USERS / RBAC */}
      {subTab === 'users' && user?.role === 'admin' && (
        <div className="space-y-6">
          <form onSubmit={createUser} className="grid grid-cols-1 gap-3 border border-[#262626] bg-[#141414] p-5 md:grid-cols-5">
            <input
              required
              placeholder="Full name"
              className={inputCls}
              value={newUser.name}
              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            />
            <input
              required
              type="email"
              placeholder="Email"
              className={inputCls}
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            />
            <input
              required
              type="password"
              placeholder="Password (8+)"
              className={inputCls}
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            />
            <select
              className={inputCls}
              value={newUser.role}
              onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
            >
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
            <button type="submit" className={btnPrimaryCls}>
              <UserPlus className="h-3.5 w-3.5" /> Create
            </button>
          </form>

          <div className="divide-y divide-[#1F1F1F] border border-[#262626] bg-[#141414]">
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between px-5 py-3 text-xs">
                <div>
                  <p className="font-medium text-white">{u.name}</p>
                  <p className="text-[#888888]">{u.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={u.role === 'admin' ? 'blue' : 'neutral'}>{u.role}</Badge>
                  <button
                    type="button"
                    onClick={() => setEditingUser({ ...u, password: '' })}
                    className="text-[#888888] hover:text-white"
                    title="Edit user"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  {u.id !== user.id && (
                    <button type="button" onClick={() => deleteUser(u)} className="text-[#888888] hover:text-red-400" title="Delete user">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AUDIT LOGS */}
      {subTab === 'logs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#666666]" />
              <input
                className="w-full border border-[#2A2A2A] bg-[#141414] py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-white"
                placeholder="Search logs by action, email, or details…"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadLogs()}
              />
            </div>
            <button type="button" onClick={loadLogs} className={btnSecondaryCls}>
              Search
            </button>
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={clearAllLogs}
                className="inline-flex items-center gap-1.5 border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs uppercase tracking-[0.12em] text-red-200 hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear All
              </button>
            )}
          </div>
          {user?.role === 'admin' && (
            <BulkActionBar count={selectedLogIds.length} onClear={() => setSelectedLogIds([])}>
              <button
                type="button"
                onClick={runLogsBulkDelete}
                className="border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs uppercase tracking-[0.12em] text-red-200 hover:bg-red-500/25"
              >
                Delete Selected
              </button>
            </BulkActionBar>
          )}
          <div className="overflow-x-auto border border-[#262626] bg-[#141414]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#262626] bg-[#0E0E0E] text-[10px] uppercase tracking-[0.16em] text-[#888888]">
                <tr>
                  {user?.role === 'admin' && (
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={logs.length > 0 && logs.every((l) => selectedLogIds.includes(l.id))}
                        onChange={(e) => setSelectedLogIds(e.target.checked ? logs.map((l) => l.id) : [])}
                      />
                    </th>
                  )}
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Details</th>
                  {user?.role === 'admin' && <th className="px-4 py-3 text-right">Delete</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F1F1F]">
                {logs.map((l) => (
                  <tr key={l.id} className={selectedLogIds.includes(l.id) ? 'bg-[#1D1D1D]' : ''}>
                    {user?.role === 'admin' && (
                      <td className="px-4 py-2.5">
                        <input
                          type="checkbox"
                          checked={selectedLogIds.includes(l.id)}
                          onChange={() => toggleLog(l.id)}
                        />
                      </td>
                    )}
                    <td className="whitespace-nowrap px-4 py-2.5 text-[#666666]">{l.created_at}</td>
                    <td className="px-4 py-2.5 text-[#A3A3A3]">{l.user_email}</td>
                    <td className="px-4 py-2.5">
                      <Badge>{l.action}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-[#D4D4D4]">{l.details}</td>
                    {user?.role === 'admin' && (
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => deleteLogEntry(l.id)}
                          className="text-[#888888] hover:text-red-400"
                          title="Delete log"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INQUIRY CREATE / EDIT MODAL */}
      <Modal
        open={Boolean(editingInquiry)}
        title={editingInquiry?.id ? 'Edit Inquiry' : 'New Inquiry'}
        onClose={() => setEditingInquiry(null)}
        maxWidth="max-w-lg"
      >
        {editingInquiry && (
          <form onSubmit={saveInquiry} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Name">
                <input
                  required
                  className={inputCls}
                  value={editingInquiry.name}
                  onChange={(e) => setEditingInquiry({ ...editingInquiry, name: e.target.value })}
                />
              </Field>
              <Field label="Email">
                <input
                  required
                  type="email"
                  className={inputCls}
                  value={editingInquiry.email}
                  onChange={(e) => setEditingInquiry({ ...editingInquiry, email: e.target.value })}
                />
              </Field>
              <Field label="Project Type">
                <select
                  className={inputCls}
                  value={editingInquiry.project_type}
                  onChange={(e) =>
                    setEditingInquiry({ ...editingInquiry, project_type: e.target.value })
                  }
                >
                  <option value="Commercial">Commercial</option>
                  <option value="Feature Film">Feature Film</option>
                  <option value="Web Series">Web Series</option>
                  <option value="Collaboration">Collaboration</option>
                  <option value="Other">Other</option>
                </select>
              </Field>
              <Field label="Status">
                <select
                  className={inputCls}
                  value={editingInquiry.status}
                  onChange={(e) => setEditingInquiry({ ...editingInquiry, status: e.target.value })}
                >
                  <option value="new">New</option>
                  <option value="resolved">Resolved</option>
                </select>
              </Field>
            </div>
            <Field label="Message">
              <textarea
                required
                rows={4}
                className={inputCls}
                value={editingInquiry.message}
                onChange={(e) => setEditingInquiry({ ...editingInquiry, message: e.target.value })}
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingInquiry(null)}
                className={btnSecondaryCls}
              >
                Cancel
              </button>
              <button type="submit" className={btnPrimaryCls}>
                Save Inquiry
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* USER EDIT MODAL */}
      <Modal
        open={Boolean(editingUser)}
        title="Edit User Account"
        onClose={() => setEditingUser(null)}
        maxWidth="max-w-md"
      >
        {editingUser && (
          <form onSubmit={saveEditedUser} className="space-y-4">
            <Field label="Name">
              <input
                required
                className={inputCls}
                value={editingUser.name}
                onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
              />
            </Field>
            <Field label="Email">
              <input
                required
                type="email"
                className={inputCls}
                value={editingUser.email}
                onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
              />
            </Field>
            <Field label="Role">
              <select
                className={inputCls}
                value={editingUser.role}
                onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
              >
                <option value="editor">Editor</option>
                <option value="admin">Admin</option>
              </select>
            </Field>
            <Field label="Reset Password (optional, min 8 chars)">
              <input
                type="password"
                className={inputCls}
                placeholder="Leave blank to keep current password"
                value={editingUser.password || ''}
                onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingUser(null)} className={btnSecondaryCls}>
                Cancel
              </button>
              <button type="submit" className={btnPrimaryCls}>
                Save User
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
