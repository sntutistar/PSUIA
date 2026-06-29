"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  Clock,
  IdCard,
  ListChecks,
  LogIn,
  LogOut,
  Loader2,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  X
} from "lucide-react";

type AgendaItem = {
  _id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  category: string;
  completed: boolean;
};

type FormState = {
  title: string;
  description: string;
  date: string;
  time: string;
  category: string;
};

type AuthMode = "login" | "register";

type AuthUser = {
  username: string;
  documentNumber: string;
};

type AuthFormState = {
  username: string;
  password: string;
  documentNumber: string;
};

type UrgencySort = "none" | "nearest" | "latest";

const emptyForm: FormState = {
  title: "",
  description: "",
  date: new Date().toISOString().slice(0, 10),
  time: "",
  category: "Personal"
};

const emptyAuthForm: AuthFormState = {
  username: "",
  password: "",
  documentNumber: ""
};

const filters = [
  { label: "Todo", value: "all" },
  { label: "Pendiente", value: "pending" },
  { label: "Completado", value: "done" }
];

const categories = ["Personal", "Trabajo", "Estudio", "Salud", "Familia"];

export default function Home() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authForm, setAuthForm] = useState<AuthFormState>(emptyAuthForm);
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [items, setItems] = useState<AgendaItem[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [urgencySort, setUrgencySort] = useState<UrgencySort>("none");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadItems = useCallback(async () => {
    if (!currentUser) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        userDocumentNumber: currentUser.documentNumber
      });
      const response = await fetch(`/api/events?${params.toString()}`, {
        cache: "no-store"
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message ?? "No se pudo cargar la agenda.");
      }

      setItems(data);
    } catch (currentError) {
      setError(
        currentError instanceof Error
          ? currentError.message
          : "No se pudo cargar la agenda."
      );
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      loadItems();
    }
  }, [currentUser, loadItems]);

  const visibleItems = useMemo(() => {
    const filteredItems = items.filter((item) => {
      const matchesStatus =
        filter === "pending" ? !item.completed : filter === "done" ? item.completed : true;
      const matchesDate = dateFilter ? item.date === dateFilter : true;

      return matchesStatus && matchesDate;
    });

    if (urgencySort === "none") {
      return filteredItems;
    }

    return [...filteredItems].sort((firstItem, secondItem) => {
      const firstTime = firstItem.time || "99:99";
      const secondTime = secondItem.time || "99:99";
      const direction = urgencySort === "nearest" ? 1 : -1;

      return firstTime.localeCompare(secondTime) * direction;
    });
  }, [dateFilter, filter, items, urgencySort]);

  const pendingCount = items.filter((item) => !item.completed).length;
  const doneCount = items.length - pendingCount;
  const todayCount = items.filter(
    (item) => item.date === new Date().toISOString().slice(0, 10)
  ).length;

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function resetAgendaFilters() {
    setFilter("all");
    setDateFilter("");
    setUrgencySort("none");
  }

  function switchAuthMode(mode: AuthMode) {
    setAuthMode(mode);
    setAuthForm(emptyAuthForm);
    setAuthMessage("");
  }

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthLoading(true);
    setAuthMessage("");

    const endpoint = authMode === "login" ? "/api/auth/login" : "/api/users";
    const body =
      authMode === "login"
        ? {
            username: authForm.username,
            password: authForm.password
          }
        : authForm;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message ?? "No se pudo completar la solicitud.");
      }

      if (authMode === "register") {
        setAuthMessage("Usuario creado correctamente. Ya puedes iniciar sesion.");
        setAuthMode("login");
        setAuthForm({
          username: authForm.username,
          password: "",
          documentNumber: ""
        });
        return;
      }

      setCurrentUser(data.user);
      setAuthForm(emptyAuthForm);
    } catch (currentError) {
      setAuthMessage(
        currentError instanceof Error
          ? currentError.message
          : "No se pudo completar la solicitud."
      );
    } finally {
      setAuthLoading(false);
    }
  }

  function logout() {
    setCurrentUser(null);
    setItems([]);
    setLoading(true);
    resetForm();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!currentUser) {
      return;
    }

    setSaving(true);
    setError("");

    const endpoint = editingId ? `/api/events/${editingId}` : "/api/events";
    const method = editingId ? "PATCH" : "POST";

    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          userDocumentNumber: currentUser.documentNumber
        })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message ?? "No se pudo guardar el evento.");
      }

      await loadItems();
      resetForm();
    } catch (currentError) {
      setError(
        currentError instanceof Error
          ? currentError.message
          : "No se pudo guardar el evento."
      );
    } finally {
      setSaving(false);
    }
  }

  function startEdit(item: AgendaItem) {
    setEditingId(item._id);
    setForm({
      title: item.title,
      description: item.description,
      date: item.date,
      time: item.time,
      category: item.category
    });
  }

  async function toggleDone(item: AgendaItem) {
    if (!currentUser) {
      return;
    }

    await fetch(`/api/events/${item._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        completed: !item.completed,
        userDocumentNumber: currentUser.documentNumber
      })
    });
    await loadItems();
  }

  async function deleteItem(id: string) {
    if (!currentUser) {
      return;
    }

    const params = new URLSearchParams({
      userDocumentNumber: currentUser.documentNumber
    });
    await fetch(`/api/events/${id}?${params.toString()}`, { method: "DELETE" });
    await loadItems();
  }

  if (!currentUser) {
    return (
      <main className="auth-shell">
        <section className="auth-panel" aria-label="Acceso a la agenda">
          <div className="auth-copy">
            <div className="brand">
              <div className="brand-mark" aria-hidden="true">
                <CalendarDays size={24} />
              </div>
              <div>
                <p className="eyebrow">Agenda virtual</p>
                <strong>Personal</strong>
              </div>
            </div>

            <div className="auth-heading">
              <ShieldCheck size={34} />
              <h1>Accede a tu agenda personal.</h1>
              <p className="muted">
                Inicia sesion para gestionar tus actividades o crea un usuario
                nuevo con tu numero de documento.
              </p>
            </div>
          </div>

          <form className="auth-form" onSubmit={handleAuthSubmit}>
            <div className="auth-tabs" aria-label="Tipo de acceso">
              <button
                className={`auth-tab ${authMode === "login" ? "active" : ""}`}
                type="button"
                onClick={() => switchAuthMode("login")}
              >
                <LogIn size={17} />
                Iniciar sesion
              </button>
              <button
                className={`auth-tab ${authMode === "register" ? "active" : ""}`}
                type="button"
                onClick={() => switchAuthMode("register")}
              >
                <UserPlus size={17} />
                Crear usuario
              </button>
            </div>

            <div>
              <p className="eyebrow">
                {authMode === "login" ? "Bienvenido" : "Registro"}
              </p>
              <h2>{authMode === "login" ? "Iniciar sesion" : "Crear usuario"}</h2>
            </div>

            {authMessage ? <div className="error">{authMessage}</div> : null}

            <label className="field">
              <span>Usuario</span>
              <input
                required
                autoComplete="username"
                value={authForm.username}
                onChange={(event) =>
                  setAuthForm({ ...authForm, username: event.target.value })
                }
                placeholder="Ej. maria"
              />
            </label>

            <label className="field">
              <span>Contrasena</span>
              <input
                required
                autoComplete={
                  authMode === "login" ? "current-password" : "new-password"
                }
                type="password"
                value={authForm.password}
                onChange={(event) =>
                  setAuthForm({ ...authForm, password: event.target.value })
                }
                placeholder="Tu contrasena"
              />
            </label>

            {authMode === "register" ? (
              <label className="field">
                <span>Numero de documento</span>
                <input
                  required
                  inputMode="numeric"
                  value={authForm.documentNumber}
                  onChange={(event) =>
                    setAuthForm({
                      ...authForm,
                      documentNumber: event.target.value
                    })
                  }
                  placeholder="Ej. 123456789"
                />
              </label>
            ) : null}

            <button className="btn btn-primary" disabled={authLoading} type="submit">
              {authLoading ? (
                <Loader2 size={18} />
              ) : authMode === "login" ? (
                <LogIn size={18} />
              ) : (
                <UserPlus size={18} />
              )}
              {authMode === "login" ? "Entrar" : "Crear usuario"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <CalendarDays size={24} />
          </div>
          <div>
            <p className="eyebrow">Agenda virtual</p>
            <strong>Personal</strong>
          </div>
        </div>
        <div className="session-box">
          <span>
            <IdCard size={16} />
            {currentUser.username}
          </span>
          <button className="btn btn-ghost" type="button" onClick={logout}>
            <LogOut size={17} />
            Salir
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Organizacion diaria</p>
          <h1>Planifica tus pendientes, citas y recordatorios en un solo lugar.</h1>
          <p className="muted">
            Registra actividades, marca avances y filtra tu agenda para enfocarte
            en lo que toca ahora.
          </p>
        </div>

        <div className="stats-panel" aria-label="Resumen de agenda">
          <div className="stat">
            <span className="muted">Pendientes</span>
            <strong>{pendingCount}</strong>
          </div>
          <div className="stat">
            <span className="muted">Completados</span>
            <strong>{doneCount}</strong>
          </div>
          <div className="stat">
            <span className="muted">Hoy</span>
            <strong>{todayCount}</strong>
          </div>
        </div>
      </section>

      <section className="workspace" aria-label="Gestion de agenda">
        <form className="agenda-form" onSubmit={handleSubmit}>
          <div className="form-title">
            <h2>{editingId ? "Editar evento" : "Nuevo evento"}</h2>
            {editingId ? (
              <button
                className="icon-btn"
                title="Cancelar edicion"
                type="button"
                onClick={resetForm}
              >
                <X size={18} />
              </button>
            ) : null}
          </div>

          {error ? <div className="error">{error}</div> : null}

          <label className="field">
            <span>Titulo</span>
            <input
              required
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Ej. Cita medica"
            />
          </label>

          <label className="field">
            <span>Descripcion</span>
            <textarea
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              placeholder="Detalles importantes"
            />
          </label>

          <label className="field">
            <span>Fecha</span>
            <input
              required
              type="date"
              value={form.date}
              onChange={(event) => setForm({ ...form, date: event.target.value })}
            />
          </label>

          <label className="field">
            <span>Hora</span>
            <input
              type="time"
              value={form.time}
              onChange={(event) => setForm({ ...form, time: event.target.value })}
            />
          </label>

          <label className="field">
            <span>Categoria</span>
            <select
              value={form.category}
              onChange={(event) =>
                setForm({ ...form, category: event.target.value })
              }
            >
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>

          <div className="button-row">
            <button className="btn btn-primary" disabled={saving} type="submit">
              {saving ? <Loader2 size={18} /> : <Plus size={18} />}
              {editingId ? "Actualizar" : "Guardar"}
            </button>
            <button className="btn btn-ghost" type="button" onClick={resetForm}>
              Limpiar
            </button>
          </div>
        </form>

        <div className="agenda-list">
          <div className="list-header">
            <div>
              <p className="eyebrow">Mis actividades</p>
              <h2>Agenda</h2>
            </div>
            <div className="agenda-controls">
              <div className="filters" aria-label="Filtros">
                {filters.map((currentFilter) => (
                  <button
                    className={`filter ${
                      filter === currentFilter.value ? "active" : ""
                    }`}
                    key={currentFilter.value}
                    type="button"
                    onClick={() => setFilter(currentFilter.value)}
                  >
                    {currentFilter.label}
                  </button>
                ))}
              </div>

              <div className="filter-tools" aria-label="Filtros por fecha y urgencia">
                <label className="compact-field">
                  <span>Fecha</span>
                  <input
                    type="date"
                    value={dateFilter}
                    onChange={(event) => setDateFilter(event.target.value)}
                  />
                </label>

                <label className="compact-field">
                  <span>Urgencia</span>
                  <select
                    value={urgencySort}
                    onChange={(event) =>
                      setUrgencySort(event.target.value as UrgencySort)
                    }
                  >
                    <option value="none">Sin ordenar</option>
                    <option value="nearest">Mas urgente</option>
                    <option value="latest">Menos urgente</option>
                  </select>
                </label>

                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={resetAgendaFilters}
                >
                  <X size={17} />
                  Limpiar
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">Cargando agenda...</div>
          ) : visibleItems.length ? (
            <div className="items">
              {visibleItems.map((item) => (
                <article className="agenda-item" key={item._id}>
                  <div className="item-main">
                    <div className="item-title-row">
                      <h3>{item.title}</h3>
                      <span className="badge">{item.category}</span>
                      {item.completed ? (
                        <span className="badge done-badge">Completado</span>
                      ) : null}
                    </div>
                    {item.description ? (
                      <p className="muted">{item.description}</p>
                    ) : null}
                    <div className="meta">
                      <span>
                        <CalendarDays size={16} />
                        {item.date}
                      </span>
                      {item.time ? (
                        <span>
                          <Clock size={16} />
                          {item.time}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="item-actions">
                    <button
                      className="icon-btn"
                      title={item.completed ? "Marcar pendiente" : "Completar"}
                      type="button"
                      onClick={() => toggleDone(item)}
                    >
                      {item.completed ? <ListChecks size={18} /> : <Check size={18} />}
                    </button>
                    <button
                      className="icon-btn"
                      title="Editar"
                      type="button"
                      onClick={() => startEdit(item)}
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      className="icon-btn"
                      title="Eliminar"
                      type="button"
                      onClick={() => deleteItem(item._id)}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No hay actividades para este filtro.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
