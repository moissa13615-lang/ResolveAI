import './App.css';
import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import {
  Routes,
  Route,
  Link,
  useLocation,
  Navigate
} from 'react-router-dom';

import Sidebar from './components/Sidebar';
import ComingSoon from './pages/ComingSoon';

type Ticket = {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  submitted_by: number;
  assigned_to: number | null;
  created_at: string;
  updated_at: string;
};

type User = {
  id: number;
  name: string;
  role: string;
};

const API_URL = 'http://127.0.0.1:8000';

const STATUSES = [
  'Open',
  'In Progress',
  'Pending',
  'Resolved',
  'Closed'
];

const PRIORITIES = [
  'Low',
  'Medium',
  'High',
  'Critical'
];

const CATEGORIES = [
  'Hardware',
  'Software',
  'Network',
  'Security',
  'Account Access',
  'Other'
];

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  submitted_by: ''
};

const EMPTY_EDIT = {
  status: '',
  priority: '',
  assigned_to: ''
};

function App() {
  const { pathname } = useLocation();
  const isDashboard = pathname === '/';

  const pageNames: Record<string, string> = {
    '/': 'Dashboard',
    '/tickets': 'Tickets',
    '/knowledge-base': 'Knowledge Base',
    '/analytics': 'Analytics',
    '/settings': 'Settings'
  };

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<Ticket[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(false);

  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');

  const [selectedTicketId, setSelectedTicketId] =
    useState<number | null>(null);

  const [selectedTicket, setSelectedTicket] =
    useState<Ticket | null>(null);

  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [notification, setNotification] = useState('');
  const [notificationTitle, setNotificationTitle] =
    useState('Success');

  const [refreshKey, setRefreshKey] = useState(0);

  const [editForm, setEditForm] = useState(EMPTY_EDIT);
  const [savingChanges, setSavingChanges] = useState(false);
  const [editError, setEditError] = useState('');

  const technicians = users.filter(
    user => user.role === 'IT Technician'
  );

  const hasChanges = selectedTicket !== null && (
    editForm.status !== selectedTicket.status ||
    editForm.priority !== selectedTicket.priority ||
    editForm.assigned_to !==
      String(selectedTicket.assigned_to ?? '')
  );

  useEffect(() => {
    const controller = new AbortController();

    setStatsLoading(true);
    setStatsError(false);

    fetch(`${API_URL}/tickets`, {
      signal: controller.signal
    })
      .then(response => {
        if (!response.ok) {
          throw new Error('Unable to retrieve tickets');
        }

        return response.json();
      })
      .then(data => setTickets(data))
      .catch(error => {
        if (error.name !== 'AbortError') {
          setStatsError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setStatsLoading(false);
        }
      });

    return () => controller.abort();
  }, [refreshKey]);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_URL}/users`, {
      signal: controller.signal
    })
      .then(response => {
        if (!response.ok) {
          throw new Error('Unable to retrieve users');
        }

        return response.json();
      })
      .then(data => setUsers(data))
      .catch(error => {
        if (error.name !== 'AbortError') {
          setUsersError(
            'Unable to load users. Refresh the page to try again.'
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setUsersLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError('');

    const params = new URLSearchParams();

    if (search.trim()) {
      params.append('search', search.trim());
    }

    if (status) {
      params.append('status', status);
    }

    if (priority) {
      params.append('priority', priority);
    }

    const timer = setTimeout(() => {
      fetch(`${API_URL}/tickets?${params.toString()}`, {
        signal: controller.signal
      })
        .then(response => {
          if (!response.ok) {
            throw new Error('Unable to retrieve tickets');
          }

          return response.json();
        })
        .then(data => setFilteredTickets(data))
        .catch(error => {
          if (error.name !== 'AbortError') {
            setError('Unable to retrieve tickets.');
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        });
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, status, priority, refreshKey]);

  useEffect(() => {
    if (selectedTicketId === null) return;

    const controller = new AbortController();

    setSelectedTicket(null);
    setDetailLoading(true);
    setDetailError('');
    setEditError('');

    fetch(`${API_URL}/tickets/${selectedTicketId}`, {
      signal: controller.signal
    })
      .then(response => {
        if (!response.ok) {
          throw new Error('Unable to retrieve ticket details');
        }

        return response.json();
      })
      .then((data: Ticket) => {
        setSelectedTicket(data);

        setEditForm({
          status: data.status,
          priority: data.priority,
          assigned_to: String(data.assigned_to ?? '')
        });
      })
      .catch(error => {
        if (error.name !== 'AbortError') {
          setDetailError('Unable to load ticket details.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setDetailLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedTicketId]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (showCreateForm) {
          if (!submitting) {
            setShowCreateForm(false);
          }
        } else if (!savingChanges) {
          setSelectedTicketId(null);
        }
      }
    }

    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, [showCreateForm, submitting, savingChanges]);

  useEffect(() => {
    if (!notification) return;

    const timer = setTimeout(() => {
      setNotification('');
    }, 5000);

    return () => clearTimeout(timer);
  }, [notification]);

  function clearFilters() {
    setSearch('');
    setStatus('');
    setPriority('');
  }

  function openTicket(id: number) {
    if (savingChanges || selectedTicketId === id) return;

    setSelectedTicket(null);
    setDetailLoading(true);
    setDetailError('');
    setEditError('');
    setSelectedTicketId(id);
  }

  function closeTicket() {
    if (!savingChanges) {
      setSelectedTicketId(null);
    }
  }

  function getUserName(id: number | null) {
    if (id === null || id === undefined) {
      return 'Unassigned';
    }

    const user = users.find(user => user.id === id);

    return user ? user.name : `User #${id}`;
  }

  function formatDate(value: string) {
    if (!value) return 'Not available';

    const normalized = value.replace(' ', 'T');

    const date = new Date(
      /Z$|[+-]\d{2}:\d{2}$/.test(normalized)
        ? normalized
        : `${normalized}Z`
    );

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString();
  }

  function showSuccess(title: string, message: string) {
    setNotificationTitle(title);
    setNotification(message);
  }

  function openCreateForm() {
    if (savingChanges) return;

    setSelectedTicketId(null);
    setForm({ ...EMPTY_FORM });
    setFormError('');
    setShowCreateForm(true);
  }

  function closeCreateForm() {
    if (!submitting) {
      setShowCreateForm(false);
    }
  }

  function resetEditForm() {
    if (!selectedTicket) return;

    setEditForm({
      status: selectedTicket.status,
      priority: selectedTicket.priority,
      assigned_to: String(selectedTicket.assigned_to ?? '')
    });

    setEditError('');
  }

  async function createTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setFormError('');

    if (
      !form.title.trim() ||
      !form.description.trim() ||
      !form.category ||
      !form.submitted_by
    ) {
      setFormError('Please complete all required fields.');
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          submitted_by: Number(form.submitted_by)
        })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);

        throw new Error(
          typeof data?.detail === 'string'
            ? data.detail
            : 'Unable to create ticket.'
        );
      }

      const newTicket = await response.json();

      setShowCreateForm(false);
      setForm({ ...EMPTY_FORM });

      clearFilters();

      setRefreshKey(previous => previous + 1);

      showSuccess(
        'Ticket Created',
        `Ticket #${String(newTicket.id).padStart(4, '0')} created successfully.`
      );

    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Something went wrong while creating the ticket.'
      );

    } finally {
      setSubmitting(false);
    }
  }

  async function patchTicket(
    ticketId: number,
    endpoint: string,
    body: Record<string, string | number | null>
  ): Promise<Ticket> {
    const response = await fetch(
      `${API_URL}/tickets/${ticketId}/${endpoint}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      }
    );

    if (!response.ok) {
      const data = await response.json().catch(() => null);

      throw new Error(
        typeof data?.detail === 'string'
          ? data.detail
          : `Unable to update ticket ${endpoint}.`
      );
    }

    return response.json();
  }

  async function saveTicketChanges() {
    if (!selectedTicket || !hasChanges || savingChanges) {
      return;
    }

    setSavingChanges(true);
    setEditError('');

    const ticketId = selectedTicket.id;
    let updatedTicket = selectedTicket;
    let completedUpdates = 0;

    try {
      if (editForm.status !== updatedTicket.status) {
        updatedTicket = await patchTicket(
          ticketId,
          'status',
          { status: editForm.status }
        );

        completedUpdates++;
        setSelectedTicket(updatedTicket);
      }

      if (editForm.priority !== updatedTicket.priority) {
        updatedTicket = await patchTicket(
          ticketId,
          'priority',
          { priority: editForm.priority }
        );

        completedUpdates++;
        setSelectedTicket(updatedTicket);
      }

      const assignedTo =
        editForm.assigned_to === ''
          ? null
          : Number(editForm.assigned_to);

      if (assignedTo !== updatedTicket.assigned_to) {
        updatedTicket = await patchTicket(
          ticketId,
          'assign',
          { assigned_to: assignedTo }
        );

        completedUpdates++;
        setSelectedTicket(updatedTicket);
      }

      setEditForm({
        status: updatedTicket.status,
        priority: updatedTicket.priority,
        assigned_to: String(updatedTicket.assigned_to ?? '')
      });

      showSuccess(
        'Ticket Updated',
        `Ticket #${String(ticketId).padStart(4, '0')} updated successfully.`
      );

    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to save changes.';

      let verified = false;

      try {
        const response = await fetch(
          `${API_URL}/tickets/${ticketId}`
        );

        if (response.ok) {
          updatedTicket = await response.json();
          verified = true;
        }
      } catch {
        // Keep the last confirmed ticket information.
      }

      setSelectedTicket(updatedTicket);

      setEditError(
        `${completedUpdates > 0
          ? 'Some changes were saved. '
          : ''}${message} ${
          verified
            ? 'Review the remaining changes and try again.'
            : 'The latest ticket state could not be verified. Reopen the ticket before retrying.'
        }`
      );

      if (!verified) {
        setDetailError(
          'Unable to verify the latest ticket state. Close and reopen this ticket.'
        );
      }

    } finally {
      setRefreshKey(previous => previous + 1);
      setSavingChanges(false);
    }
  }

  const ticketPage = (
    <>
      <div className="page-heading heading-with-action">
        <div>
          <h1>
            {isDashboard
              ? 'Ticket Dashboard'
              : 'Ticket Management'}
          </h1>

          <p>
            {isDashboard
              ? 'Monitor your IT support operations.'
              : 'Search and manage all support requests.'}
          </p>
        </div>

        <button
          className="primary-button"
          onClick={openCreateForm}
        >
          <span className="button-plus">+</span>
          New Ticket
        </button>
      </div>

      {isDashboard && (
        <div className="stats-grid">
          <div className="stat-card total">
            <h3>Total Tickets</h3>
            <h2>
              {statsLoading || statsError ? '—' : tickets.length}
            </h2>
            <span>All support requests</span>
          </div>

          <div className="stat-card open">
            <h3>Open Tickets</h3>
            <h2>
              {statsLoading || statsError
                ? '—'
                : tickets.filter(t => t.status === 'Open').length}
            </h2>
            <span>Awaiting action</span>
          </div>

          <div className="stat-card progress">
            <h3>In Progress</h3>
            <h2>
              {statsLoading || statsError
                ? '—'
                : tickets.filter(t => t.status === 'In Progress').length}
            </h2>
            <span>Currently being handled</span>
          </div>

          <div className="stat-card resolved">
            <h3>Resolved</h3>
            <h2>
              {statsLoading || statsError
                ? '—'
                : tickets.filter(t => t.status === 'Resolved').length}
            </h2>
            <span>Successfully resolved</span>
          </div>
        </div>
      )}

      <section className="ticket-panel">
        <div className="panel-header">
          <div>
            <h2>
              {isDashboard ? 'Recent Tickets' : 'Support Tickets'}
            </h2>

            <p>
              {isDashboard
                ? 'Latest support requests.'
                : 'Overview of submitted IT support requests.'}
            </p>
          </div>

          <span className="ticket-count">
            {isDashboard
              ? (statsLoading || statsError
                ? '—'
                : Math.min(tickets.length, 5))
              : (loading || error
                ? '—'
                : filteredTickets.length)} tickets
          </span>
        </div>

        {!isDashboard && (
          <div className="filter-bar">
            <div className="search-field">
              <input
                type="text"
                aria-label="Search tickets"
                placeholder="Search tickets..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              aria-label="Filter by status"
              value={status}
              onChange={e => setStatus(e.target.value)}
            >
              <option value="">All Statuses</option>

              {STATUSES.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={priority}
              onChange={e => setPriority(e.target.value)}
            >
              <option value="">All Priorities</option>

              {PRIORITIES.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <button
              className="clear-button"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          </div>
        )}

        {(isDashboard ? statsLoading : loading) ? (
          <p className="message">Loading tickets...</p>
        ) : (isDashboard ? statsError : error) ? (
          <p className="message error">
            {isDashboard ? 'Unable to retrieve tickets.' : error}
          </p>
        ) : (isDashboard ? tickets : filteredTickets).length === 0 ? (
          <div className="empty-state">
            <h3>No tickets found</h3>

            <p>
              {isDashboard
                ? 'No support requests yet.'
                : 'Try changing your search or filters.'}
            </p>

            {!isDashboard && (
              <button
                className="clear-button"
                onClick={clearFilters}
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="ticket-table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Subject</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                </tr>
              </thead>

              <tbody>
                {(isDashboard
                  ? [...tickets]
                    .sort((a, b) => b.id - a.id)
                    .slice(0, 5)
                  : filteredTickets
                ).map(ticket => (
                  <tr
                    key={ticket.id}
                    className="clickable-ticket"
                    onClick={() => openTicket(ticket.id)}
                  >
                    <td className="ticket-id">
                      #{String(ticket.id).padStart(4, '0')}
                    </td>

                    <td className="ticket-title">
                      <button
                        className="ticket-link"
                        onClick={event => {
                          event.stopPropagation();
                          openTicket(ticket.id);
                        }}
                      >
                        {ticket.title}
                      </button>
                    </td>

                    <td>{ticket.category}</td>

                    <td>
                      <span className={`tag priority-${ticket.priority.toLowerCase()}`}>
                        {ticket.priority}
                      </span>
                    </td>

                    <td>
                      <span className={`tag status-${ticket.status.toLowerCase().replace(/\s+/g, '-')}`}>
                        {ticket.status}
                      </span>
                    </td>

                    <td>
                      {getUserName(ticket.assigned_to)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isDashboard && (
          <div className="view-all-row">
            <Link to="/tickets">
              View all tickets →
            </Link>
          </div>
        )}
      </section>
    </>
  );

  return (
    <div className="app-layout">
      <Sidebar onNewTicket={openCreateForm} />

      <main className="main-content">
        <header className="topbar">
          <span>
            Workspace / {pageNames[pathname] ?? 'Dashboard'}
          </span>

          <span className="environment">
            Development
          </span>
        </header>

        <Routes>
          <Route
            path="/"
            element={ticketPage}
          />

          <Route
            path="/tickets"
            element={ticketPage}
          />

          <Route
            path="/knowledge-base"
            element={
              <ComingSoon
                title="Knowledge Base"
                description="Find troubleshooting guidance and support articles."
                phase="Phase 7 — Knowledge Base"
                features={[
                  'Searchable support articles',
                  'AI-powered knowledge search',
                  'Troubleshooting recommendations'
                ]}
              />
            }
          />

          <Route
            path="/analytics"
            element={
              <ComingSoon
                title="Analytics"
                description="Monitor IT support performance and operational trends."
                phase="Phase 9 — Reporting & Analytics"
                features={[
                  'Power BI dashboards',
                  'Ticket volume and resolution trends',
                  'Technician workload analysis',
                  'SLA performance monitoring'
                ]}
              />
            }
          />

          <Route
            path="/settings"
            element={
              <ComingSoon
                title="Settings"
                description="Manage account and system preferences."
                phase="Phase 5 and later — Authentication & Settings"
                features={[
                  'User profiles',
                  'Role-based access control',
                  'System configuration'
                ]}
              />
            }
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </main>

      {selectedTicketId !== null && (
        <div
          className="drawer-overlay"
          onClick={closeTicket}
        >
          <aside
            className="ticket-drawer"
            role="dialog"
            aria-label="Ticket details"
            onClick={event => event.stopPropagation()}
          >
            <div className="drawer-top">
              <span>
                TICKET #{String(selectedTicketId).padStart(4, '0')}
              </span>

              <button
                className="drawer-close"
                aria-label="Close ticket details"
                onClick={closeTicket}
                disabled={savingChanges}
                autoFocus
              >
                ×
              </button>
            </div>

            {detailLoading ? (
              <p className="message">
                Loading ticket details...
              </p>
            ) : detailError ? (
              <p className="message error">
                {detailError}
              </p>
            ) : selectedTicket && (
              <>
                <div className="drawer-heading">
                  <h1>{selectedTicket.title}</h1>

                  <div className="drawer-tags">
                    <span className={`tag status-${selectedTicket.status.toLowerCase().replace(/\s+/g, '-')}`}>
                      {selectedTicket.status}
                    </span>

                    <span className={`tag priority-${selectedTicket.priority.toLowerCase()}`}>
                      {selectedTicket.priority} Priority
                    </span>
                  </div>
                </div>

                <div className="drawer-body">
                  <section className="detail-section">
                    <h3>Description</h3>

                    <p className="ticket-description">
                      {selectedTicket.description}
                    </p>
                  </section>

                  <section className="detail-section">
                    <h3>Ticket Information</h3>

                    <div className="detail-grid">
                      <div className="detail-item">
                        <span>Category</span>
                        <strong>
                          {selectedTicket.category}
                        </strong>
                      </div>

                      <div className="detail-item">
                        <span>Submitted By</span>
                        <strong>
                          {getUserName(selectedTicket.submitted_by)}
                        </strong>
                      </div>

                      <div className="detail-item">
                        <span>Assigned Technician</span>
                        <strong>
                          {getUserName(selectedTicket.assigned_to)}
                        </strong>
                      </div>

                      <div className="detail-item">
                        <span>Current Status</span>
                        <strong>
                          {selectedTicket.status}
                        </strong>
                      </div>

                      <div className="detail-item">
                        <span>Created At</span>
                        <strong>
                          {formatDate(selectedTicket.created_at)}
                        </strong>
                      </div>

                      <div className="detail-item">
                        <span>Last Updated</span>
                        <strong>
                          {formatDate(selectedTicket.updated_at)}
                        </strong>
                      </div>
                    </div>
                  </section>

                  <section className="management-panel">
                    <div className="management-header">
                      <h3>Manage Ticket</h3>

                      <p>
                        Update ticket status, priority and technician.
                      </p>
                    </div>

                    <fieldset
                      className="management-fields"
                      disabled={savingChanges}
                    >
                      <div className="management-grid">
                        <div className="form-field">
                          <label htmlFor="edit-status">
                            Status
                          </label>

                          <select
                            id="edit-status"
                            value={editForm.status}
                            onChange={e => {
                              setEditForm(previous => ({
                                ...previous,
                                status: e.target.value
                              }));

                              setEditError('');
                            }}
                          >
                            {STATUSES.map(item => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-field">
                          <label htmlFor="edit-priority">
                            Priority
                          </label>

                          <select
                            id="edit-priority"
                            value={editForm.priority}
                            onChange={e => {
                              setEditForm(previous => ({
                                ...previous,
                                priority: e.target.value
                              }));

                              setEditError('');
                            }}
                          >
                            {PRIORITIES.map(item => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="form-field">
                        <label htmlFor="edit-technician">
                          Assigned Technician
                        </label>

                        <select
                          id="edit-technician"
                          value={editForm.assigned_to}
                          disabled={usersLoading || !!usersError}
                          onChange={e => {
                            setEditForm(previous => ({
                              ...previous,
                              assigned_to: e.target.value
                            }));

                            setEditError('');
                          }}
                        >
                          <option value="">
                            Unassigned
                          </option>

                          {editForm.assigned_to !== '' &&
                            !technicians.some(
                              user =>
                                String(user.id) === editForm.assigned_to
                            ) && (
                              <option value={editForm.assigned_to}>
                                {getUserName(Number(editForm.assigned_to))}
                              </option>
                            )}

                          {technicians.map(user => (
                            <option
                              key={user.id}
                              value={user.id}
                            >
                              {user.name}
                            </option>
                          ))}
                        </select>

                        <span className="field-hint">
                          {usersLoading
                            ? 'Loading technicians...'
                            : usersError
                              ? usersError
                              : 'Only IT technicians can be assigned tickets.'}
                        </span>
                      </div>
                    </fieldset>

                    {editError && (
                      <div className="form-error" role="alert">
                        {editError}
                      </div>
                    )}

                    <div className="management-actions">
                      <span className={
                        hasChanges
                          ? 'change-indicator unsaved'
                          : 'change-indicator'
                      }>
                        {hasChanges
                          ? 'Unsaved changes'
                          : 'No unsaved changes'}
                      </span>

                      <div className="management-buttons">
                        <button
                          className="clear-button"
                          onClick={resetEditForm}
                          disabled={!hasChanges || savingChanges}
                        >
                          Reset
                        </button>

                        <button
                          className="primary-button"
                          onClick={saveTicketChanges}
                          disabled={!hasChanges || savingChanges}
                        >
                          {savingChanges
                            ? 'Saving...'
                            : 'Save Changes'}
                        </button>
                      </div>
                    </div>
                  </section>

                  <section className="ai-preview">
                    <div className="ai-preview-header">
                      <span className="ai-icon">✦</span>

                      <h3>ResolveAI Assistant</h3>

                      <span className="coming-soon">
                        Coming Soon
                      </span>
                    </div>

                    <p>
                      AI-powered ticket summaries, troubleshooting
                      recommendations and intelligent prioritization
                      will be available in a future update.
                    </p>
                  </section>
                </div>

                <div className="drawer-footer">
                  <button
                    className="clear-button"
                    onClick={closeTicket}
                    disabled={savingChanges}
                  >
                    Close Ticket
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {showCreateForm && (
        <div
          className="modal-overlay"
          onClick={closeCreateForm}
        >
          <section
            className="create-modal"
            role="dialog"
            aria-label="Create new ticket"
            onClick={event => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>Create New Ticket</h2>
                <p>Submit a new IT support request.</p>
              </div>

              <button
                className="drawer-close"
                aria-label="Close form"
                onClick={closeCreateForm}
                disabled={submitting}
              >
                ×
              </button>
            </div>

            <form onSubmit={createTicket}>
              <fieldset
                className="ticket-form-fields"
                disabled={submitting}
              >
                <div className="form-field">
                  <label htmlFor="ticket-subject">
                    Ticket Subject <span>*</span>
                  </label>

                  <input
                    id="ticket-subject"
                    type="text"
                    placeholder="Briefly describe your issue"
                    value={form.title}
                    onChange={e =>
                      setForm({
                        ...form,
                        title: e.target.value
                      })
                    }
                    required
                    autoFocus
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="ticket-category">
                    Category <span>*</span>
                  </label>

                  <select
                    id="ticket-category"
                    value={form.category}
                    onChange={e =>
                      setForm({
                        ...form,
                        category: e.target.value
                      })
                    }
                    required
                  >
                    <option value="">
                      Select a category
                    </option>

                    {CATEGORIES.map(item => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="ticket-description">
                    Description <span>*</span>
                  </label>

                  <textarea
                    id="ticket-description"
                    placeholder="Provide details about the issue you're experiencing..."
                    rows={5}
                    value={form.description}
                    onChange={e =>
                      setForm({
                        ...form,
                        description: e.target.value
                      })
                    }
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="ticket-submitter">
                    Submitted By <span>*</span>
                  </label>

                  <select
                    id="ticket-submitter"
                    value={form.submitted_by}
                    onChange={e =>
                      setForm({
                        ...form,
                        submitted_by: e.target.value
                      })
                    }
                    disabled={usersLoading || !!usersError}
                    required
                  >
                    <option value="">
                      {usersLoading
                        ? 'Loading users...'
                        : 'Select a user'}
                    </option>

                    {users.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} — {user.role}
                      </option>
                    ))}
                  </select>
                </div>

                {usersError && (
                  <div className="form-error" role="alert">
                    {usersError}
                  </div>
                )}

                <div className="form-info">
                  <span className="info-icon">i</span>

                  <p>
                    New tickets default to Open status and Medium
                    priority. An IT technician can update these later.
                  </p>
                </div>

                {formError && (
                  <div className="form-error" role="alert">
                    {formError}
                  </div>
                )}
              </fieldset>

              <div className="modal-footer">
                <button
                  type="button"
                  className="clear-button"
                  onClick={closeCreateForm}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={
                    submitting ||
                    usersLoading ||
                    !!usersError ||
                    users.length === 0
                  }
                >
                  {submitting
                    ? 'Creating Ticket...'
                    : 'Create Ticket'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {notification && (
        <div className="success-toast" role="status">
          <span className="toast-icon">✓</span>

          <div>
            <strong>{notificationTitle}</strong>
            <p>{notification}</p>
          </div>

          <button
            aria-label="Dismiss notification"
            onClick={() => setNotification('')}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

export default App;