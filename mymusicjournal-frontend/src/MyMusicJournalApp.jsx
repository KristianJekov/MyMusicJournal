// src/MyMusicJournalApp.jsx
import React, { useEffect, useMemo, useState } from "react";

/* =========================
   Config
========================= */
const API_BASE = import.meta?.env?.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const ENDPOINTS = {
  login: `${API_BASE}/api/token/`,
  refresh: `${API_BASE}/api/token/refresh/`,
  me: `${API_BASE}/api/protected/`,
  profile: `${API_BASE}/api/profile/`,
  deleteAccount: `${API_BASE}/api/delete-account/`,
  songs: `${API_BASE}/api/songs/`,
  practice: `${API_BASE}/api/practice-logs/`,
  register: `${API_BASE}/api/register/`,
};

/* =========================
   Token helpers
========================= */
const getToken = () => localStorage.getItem("mmj_access_token") || "";
const setToken = (t) => localStorage.setItem("mmj_access_token", t || "");
const getRefresh = () => localStorage.getItem("mmj_refresh_token") || "";
const setRefresh = (t) => localStorage.setItem("mmj_refresh_token", t || "");
const clearToken = () => {
  localStorage.removeItem("mmj_access_token");
  localStorage.removeItem("mmj_refresh_token");
};
const authHeaders = () => ({
  Authorization: `Bearer ${getToken()}`,
  "Content-Type": "application/json",
});

/* =========================
   UI primitives
========================= */
const Button = ({ as: Tag = "button", className = "", ...props }) => (
  <Tag
    className={`px-4 py-2 rounded-2xl border border-gray-700 bg-[#12161c] hover:bg-[#151a21] shadow-sm transition ${className}`}
    {...props}
  />
);
const Card = ({ className = "", ...props }) => (
  <div
    className={`rounded-2xl border border-gray-800 bg-[#0f141a] p-4 shadow ${className}`}
    {...props}
  />
);

/* =========================
   Tiny router (hash)
========================= */
const useHashRoute = () => {
  const [route, setRoute] = useState(
    () => window.location.hash.replace("#", "") || "/"
  );
  useEffect(() => {
    const onHash = () =>
      setRoute(window.location.hash.replace("#", "") || "/");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const navigate = (p) => {
    window.location.hash = p;
  };
  return { route, navigate };
};

/* =========================
   Error boundary
========================= */
class ErrorBoundary extends React.Component {
  constructor(p) {
    super(p);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(e) {
    return { hasError: true, error: e };
  }
  componentDidCatch(e, i) {
    console.error("UI error", e, i);
  }
  render() {
    return this.state.hasError ? (
      <div className="p-6 text-red-400">
        App error
        <pre className="text-xs whitespace-pre-wrap mt-2">
          {String(this.state.error)}
        </pre>
      </div>
    ) : (
      this.props.children
    );
  }
}

/* =========================
   Auth (login/register)
========================= */
function LoginView({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  // register
  const [email, setEmail] = useState("");
  const [password2, setPassword2] = useState("");

  const doLogin = async (u, p) => {
    const r = await fetch(ENDPOINTS.login, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: u, password: p }),
    });
    if (!r.ok)
      throw new Error(
        r.status === 401 ? "Invalid credentials" : `${r.status} ${r.statusText}`
      );
    const j = await r.json();
    setToken(j.access);
    if (j.refresh) setRefresh(j.refresh);
    onLogin?.();
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (mode === "login") {
        await doLogin(username, password);
        return;
      }
      // register
      if (!email.includes("@")) throw new Error("Enter a valid email.");
      if (password.length < 6)
        throw new Error("Password must be at least 6 characters.");
      if (password !== password2) throw new Error("Passwords do not match.");

      const r = await fetch(ENDPOINTS.register, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password, password2 }),
      });
      if (!r.ok) {
        let msg = `${r.status} ${r.statusText}`;
        try {
          const j = await r.json();
          msg = Object.entries(j)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
            .join("\n");
        } catch {}
        throw new Error(msg);
      }
      await doLogin(username, password);
    } catch (err) {
      setError(err.message || "Action failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center p-6">
      <Card className="w-full max-w-md">
        <h1 className="text-2xl font-semibold mb-4">MyMusicJournal</h1>
        <div className="flex gap-2 mb-4">
          <Button
            className={`${mode === "login" ? "bg-white/10" : "bg-transparent"}`}
            onClick={() => setMode("login")}
            type="button"
          >
            Sign in
          </Button>
          <Button
            className={`${
              mode === "register" ? "bg-white/10" : "bg-transparent"
            }`}
            onClick={() => setMode("register")}
            type="button"
          >
            Create account
          </Button>
        </div>

        <form className="space-y-4" onSubmit={submit}>
          <div>
            <label className="block text-sm mb-1">Username</label>
            <input
              className="w-full border border-gray-700 rounded-xl p-2 bg-[#0b0f14]"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g., grigs"
              required
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-sm mb-1">Email</label>
              <input
                className="w-full border border-gray-700 rounded-xl p-2 bg-[#0b0f14]"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-sm mb-1">Password</label>
            <input
              className="w-full border border-gray-700 rounded-xl p-2 bg-[#0b0f14]"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-sm mb-1">Confirm password</label>
              <input
                className="w-full border border-gray-700 rounded-xl p-2 bg-[#0b0f14]"
                type="password"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
          )}

          {error && (
            <p className="text-red-400 text-sm whitespace-pre-wrap">{error}</p>
          )}

          <Button className="w-full bg-white/10">
            {loading
              ? mode === "login"
                ? "Signing in…"
                : "Creating…"
              : mode === "login"
              ? "Sign in"
              : "Create account"}
          </Button>
        </form>
      </Card>
    </div>
  );
}

/* =========================
   Fetch with refresh + HTML error sanitization
========================= */
function useAuthedFetch() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const doFetch = async (url, opt = {}) => {
    const res = await fetch(url, {
      ...opt,
      headers: { ...(opt.headers || {}), ...authHeaders() },
    });
    if (res.ok) return res;

    if (res.status === 401 && getRefresh()) {
      try {
        const rf = await fetch(ENDPOINTS.refresh, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh: getRefresh() }),
        });
        if (!rf.ok) throw new Error("refresh failed");
        const jj = await rf.json();
        if (!jj.access) throw new Error("no access in refresh");
        setToken(jj.access);
        // retry
        const retry = await fetch(url, {
          ...opt,
          headers: { ...(opt.headers || {}), ...authHeaders() },
        });
        if (retry.ok) return retry;
        throw new Error(`${retry.status} ${retry.statusText}`);
      } catch {
        clearToken();
        throw new Error("Session expired. Please sign in again.");
      }
    }
    return res;
  };

  const req = async (url, opt = {}) => {
    setLoading(true);
    setError("");
    try {
      const res = await doFetch(url, opt);
      const ct = res.headers.get("content-type") || "";

      if (!res.ok) {
        if (ct.includes("application/json")) {
          try {
            const j = await res.json();
            const msg =
              typeof j.detail === "string"
                ? j.detail
                : Object.entries(j)
                    .map(
                      ([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`
                    )
                    .join("\n") || `${res.status} ${res.statusText}`;
            throw new Error(msg);
          } catch {
            throw new Error(`${res.status} ${res.statusText}`);
          }
        } else {
          const html = await res.text();
          const m = html.match(/<title>(.*?)<\/title>/i);
          throw new Error(m ? m[1] : `${res.status} ${res.statusText}`);
        }
      }

      return ct.includes("application/json") ? res.json() : res.text();
    } catch (e) {
      setError(e.message || "Request failed");
      throw e;
    } finally {
      setLoading(false);
    }
  };

  return { req, loading, error };
}

/* =========================
   Tiny sparkline + stats helpers
========================= */
function Sparkline({ data = [], width = 120, height = 28, strokeWidth = 2 }) {
  if (!Array.isArray(data)) data = [];
  const max = Math.max(1, ...data),
    denom = Math.max(1, data.length - 1);
  const pts = data
    .map((v, i) => {
      const x = (i / denom) * width;
      const y = height - (Math.max(0, v) / max) * height;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        points={pts}
      />
    </svg>
  );
}

function summarizePractice(items = []) {
  const m = {};
  for (const p of items) {
    const sid = p.song;
    if (!sid) continue;
    if (!m[sid]) m[sid] = { minutes: 0, series: [] };
    m[sid].minutes += p.duration_minutes || 0;
    m[sid].series.push(p.duration_minutes || 0);
  }
  Object.values(m).forEach((o) => (o.series = o.series.slice(-10)));
  return m;
}

function buildSongStats(items = []) {
  const map = {};
  for (const p of items) {
    const sid = p.song;
    if (!sid) continue;
    const t = Date.parse(p.date || "");
    const ts = Number.isFinite(t) ? t : 0;
    if (!map[sid]) map[sid] = { minutes: 0, sessions: 0, last: 0, series: [] };
    map[sid].minutes += p.duration_minutes || 0;
    map[sid].sessions += 1;
    map[sid].last = Math.max(map[sid].last, ts);
    map[sid].series.push({ ts, v: p.duration_minutes || 0 });
  }
  for (const id in map) {
    map[id].series.sort((a, b) => a.ts - b.ts);
    map[id].series = map[id].series.slice(-10).map((x) => x.v);
  }
  return map;
}

/* =========================
   Songs (CRUD)
========================= */
function SongsView() {
  const { req } = useAuthedFetch();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    title: "",
    artist: "",
    genre: "",
    duration_seconds: "",
    tempo: "",
  });
  const [editingId, setEditingId] = useState(null);
  const [edit, setEdit] = useState({ ...form });

  const GENRES = ["Deathcore", "Nu Metal", "Punk", "Rock", "Hip Hop", "Pop", "Jazz", "Classical" ];
  const TEMPOS = [80, 100, 120, 140, 160];
  const ARTISTS = ["Slaughter to Prevail", "Sum 41", "Linkin Park","Eminem", "Twenty One Pilotes", "Beethoven"];
  const input =
    "border border-gray-700 rounded-xl p-2 bg-[#0b0f14] w-full placeholder:text-gray-500";

  const load = async () => {
    const s = await req(ENDPOINTS.songs);
    setItems(s.results || s || []);
  };

  const validate = (d) => {
    const e = {};
    if (!d.title.trim()) e.t = "t";
    if (!d.artist.trim()) e.a = "a";
    if (!d.genre.trim()) e.g = "g";
    const dur = Number(d.duration_seconds);
    if (
      d.duration_seconds === "" ||
      !Number.isFinite(dur) ||
      dur < 0 ||
      !Number.isInteger(dur)
    )
      e.d = "d";
    const bpm = Number(d.tempo);
    if (
      d.tempo === "" ||
      !Number.isFinite(bpm) ||
      bpm <= 0 ||
      !Number.isInteger(bpm)
    )
      e.b = "b";
    return e;
  };

  const create = async (e) => {
    e.preventDefault();
    if (Object.keys(validate(form)).length)
      return alert("Fill all fields correctly.");
    await req(ENDPOINTS.songs, {
      method: "POST",
      body: JSON.stringify({
        title: form.title,
        artist: form.artist,
        genre: form.genre,
        duration_seconds: Number(form.duration_seconds),
        tempo: Number(form.tempo),
      }),
    });
    setForm({
      title: "",
      artist: "",
      genre: "",
      duration_seconds: "",
      tempo: "",
    });
    await load();
  };

  const beginEdit = (s) => {
    setEditingId(s.id);
    setEdit({
      title: s.title || "",
      artist: s.artist || "",
      genre: s.genre || "",
      duration_seconds: s.duration_seconds ?? "",
      tempo: s.tempo ?? "",
    });
  };

  const saveEdit = async () => {
    if (Object.keys(validate(edit)).length) return alert("Fix fields.");
    await req(`${ENDPOINTS.songs}${editingId}/`, {
      method: "PATCH",
      body: JSON.stringify({
        title: edit.title,
        artist: edit.artist,
        genre: edit.genre,
        duration_seconds: Number(edit.duration_seconds),
        tempo: Number(edit.tempo),
      }),
    });
    setEditingId(null);
    setEdit({
      title: "",
      artist: "",
      genre: "",
      duration_seconds: "",
      tempo: "",
    });
    await load();
  };

  const remove = async (id) => {
    await req(`${ENDPOINTS.songs}${id}/`, { method: "DELETE" });
    await load();
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Songs</h2>
        <Button onClick={load}>Refresh</Button>
      </div>

      <Card>
        <h3 className="text-sm mb-2">Add song</h3>
        <form onSubmit={create} className="grid md:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs mb-1">Title</label>
            <input
              className={input}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Bonebreaker"
              title="Song title"
              required
            />
          </div>

          <div>
            <label className="block text-xs mb-1">Artist</label>
            <input
              className={input}
              list="artist-options"
              value={form.artist}
              onChange={(e) => setForm({ ...form, artist: e.target.value })}
              placeholder="e.g., Slaughter to Prevail"
              title="Artist name"
              required
            />
            <datalist id="artist-options">
              {ARTISTS.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs mb-1">Genre</label>
            <input
              className={input}
              list="genre-options"
              value={form.genre}
              onChange={(e) => setForm({ ...form, genre: e.target.value })}
              placeholder="e.g., Deathcore"
              title="Genre"
              required
            />
            <datalist id="genre-options">
              {GENRES.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
            <div className="flex flex-wrap gap-2 mt-1 text-xs">
            </div>
          </div>

          <div>
            <label className="block text-xs mb-1">Duration (sec)</label>
            <input
              className={input}
              type="number"
              min="0"
              step="1"
              value={form.duration_seconds}
              onChange={(e) =>
                setForm({ ...form, duration_seconds: e.target.value })
              }
              placeholder="e.g., 210"
              title="Total seconds (e.g., 210 = 3:30)"
              required
            />
          </div>

          <div>
            <label className="block text-xs mb-1">Tempo (BPM)</label>
            <input
              className={input}
              type="number"
              min="1"
              step="1"
              value={form.tempo}
              onChange={(e) => setForm({ ...form, tempo: e.target.value })}
              placeholder="e.g., 120"
              title="Beats per minute"
              required
            />
            <div className="flex flex-wrap gap-2 mt-1 text-xs">
              {TEMPOS.map((bpm) => (
                <button
                  type="button"
                  key={bpm}
                  className="px-2 py-1 rounded-full border border-gray-700"
                  onClick={() => setForm({ ...form, tempo: bpm })}
                >
                  {bpm} BPM
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-5">
            <Button className="w-full bg-white/10">Add Song</Button>
          </div>
        </form>
      </Card>

      <div className="grid gap-3">
        {items.map((s) => (
          <Card key={s.id} className="space-y-2">
            {editingId === s.id ? (
              <div className="grid md:grid-cols-5 gap-2">
                <input
                  className={input}
                  value={edit.title}
                  onChange={(e) => setEdit({ ...edit, title: e.target.value })}
                  placeholder="Title"
                />
                <input
                  className={input}
                  value={edit.artist}
                  onChange={(e) =>
                    setEdit({ ...edit, artist: e.target.value })
                  }
                  placeholder="Artist"
                />
                <input
                  className={input}
                  value={edit.genre}
                  onChange={(e) => setEdit({ ...edit, genre: e.target.value })}
                  placeholder="Genre"
                />
                <input
                  className={input}
                  type="number"
                  min="0"
                  step="1"
                  value={edit.duration_seconds}
                  onChange={(e) =>
                    setEdit({ ...edit, duration_seconds: e.target.value })
                  }
                  placeholder="210"
                />
                <input
                  className={input}
                  type="number"
                  min="1"
                  step="1"
                  value={edit.tempo}
                  onChange={(e) => setEdit({ ...edit, tempo: e.target.value })}
                  placeholder="120"
                />
                <div className="md:col-span-5 flex gap-2 justify-end">
                  <Button className="bg-white/10" type="button" onClick={saveEdit}>
                    Save
                  </Button>
                  <Button type="button" onClick={() => setEditingId(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{s.title}</p>
                  <p className="text-sm text-gray-400">
                    {s.artist} — {s.genre || "—"} • {s.duration_seconds}s @{" "}
                    {s.tempo} BPM
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => beginEdit(s)}>Edit</Button>
                  <Button
                    className="border-red-500 text-red-400"
                    onClick={() => remove(s.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

/* =========================
   Practice (CRUD) with trimmed notes suggestions
========================= */
function PracticeView() {
  const { req } = useAuthedFetch();
  const [items, setItems] = useState([]);
  const [songs, setSongs] = useState([]);
  const [summary, setSummary] = useState({});

  const [form, setForm] = useState({
    song: "",
    duration_minutes: 30,
    notes: "",
    tempo: 120,
  });
  const [editingId, setEditingId] = useState(null);
  const [edit, setEdit] = useState({
    song: "",
    duration_minutes: 30,
    notes: "",
    tempo: 120,
  });

  const input =
    "border border-gray-700 rounded-xl p-2 bg-[#0b0f14] w-full placeholder:text-gray-500";

  // Essentials only
  const SUGGESTIONS = [
    "Riff",
    "Speed",
    "Accuracy",
    "Timing",
    "Section: chorus",
    "Warm-up",

  ];

  const songName = (id) => songs.find((s) => s.id === id)?.title || `(song #${id})`;

  const load = async () => {
    const [p, s] = await Promise.all([req(ENDPOINTS.practice), req(ENDPOINTS.songs)]);
    const P = p.results || p || [];
    const S = s.results || s || [];
    setItems(P);
    setSongs(S);
    setSummary(summarizePractice(P));
    if (!form.song && S.length) setForm((x) => ({ ...x, song: S[0].id }));
  };

  const create = async (e) => {
    e.preventDefault();
    if (!form.song) return alert("Choose a song.");
    await req(ENDPOINTS.practice, {
      method: "POST",
      body: JSON.stringify({
        song: Number(form.song),
        duration_minutes: Number(form.duration_minutes),
        notes: form.notes,
        tempo: Number(form.tempo),
      }),
    });
    setForm({
      song: songs[0]?.id || "",
      duration_minutes: 30,
      notes: "",
      tempo: 120,
    });
    await load();
  };

  const beginEdit = (p) => {
    setEditingId(p.id);
    setEdit({
      song: p.song,
      duration_minutes: p.duration_minutes ?? 30,
      notes: p.notes || "",
      tempo: p.tempo ?? 120,
    });
  };

  const saveEdit = async () => {
    await req(`${ENDPOINTS.practice}${editingId}/`, {
      method: "PATCH",
      body: JSON.stringify({
        song: Number(edit.song),
        duration_minutes: Number(edit.duration_minutes),
        notes: edit.notes,
        tempo: Number(edit.tempo),
      }),
    });
    setEditingId(null);
    setEdit({ song: "", duration_minutes: 30, notes: "", tempo: 120 });
    await load();
  };

  const remove = async (id) => {
    await req(`${ENDPOINTS.practice}${id}/`, { method: "DELETE" });
    await load();
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Practice Sessions</h2>
        <Button onClick={load}>Refresh</Button>
      </div>

      {songs.length > 0 && (
        <Card>
          <h3 className="text-sm mb-3">Practice by song (last 10 sessions)</h3>
          <div className="grid md:grid-cols-3 gap-3">
            {songs.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between border border-gray-800 rounded-xl p-3"
              >
                <div className="pr-3">
                  <div className="text-sm font-medium">{s.title}</div>
                  <div className="text-xs text-gray-400">
                    {summary[s.id]?.minutes || 0} min total
                  </div>
                </div>
                <div className="text-gray-500">
                  <Sparkline data={summary[s.id]?.series || []} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <h3 className="text-sm mb-2">Log a practice session</h3>
        <form onSubmit={create} className="grid md:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs mb-1">Song</label>
            <select
              className={input}
              value={form.song}
              onChange={(e) => setForm({ ...form, song: e.target.value })}
              required
            >
              <option value="">Select a song…</option>
              {songs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs mb-1">Duration (min)</label>
            <input
              className={input}
              type="number"
              min="1"
              step="1"
              value={form.duration_minutes}
              onChange={(e) =>
                setForm({ ...form, duration_minutes: Number(e.target.value) })
              }
              placeholder="e.g., 30"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs mb-1">Notes</label>
            <input
              className={input}
              list="note-suggestions"
              placeholder="e.g., Metronome +5 BPM; Section: chorus"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
            <datalist id="note-suggestions">
              {SUGGESTIONS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>

            <div className="flex flex-wrap gap-2 mt-1 text-xs">
              {SUGGESTIONS.map((s) => (
                <button
                  type="button"
                  key={s}
                  className="px-2 py-1 rounded-full border border-gray-700"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      notes: f.notes?.includes(s)
                        ? f.notes
                        : f.notes
                        ? f.notes + `; ${s}`
                        : s,
                    }))
                  }
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs mb-1">Tempo (BPM)</label>
            <input
              className={input}
              type="number"
              min="1"
              step="1"
              value={form.tempo}
              onChange={(e) =>
                setForm({ ...form, tempo: Number(e.target.value) })
              }
              placeholder="e.g., 120"
            />
          </div>

          <div className="md:col-span-5">
            <Button className="w-full bg-white/10">Log Practice</Button>
          </div>
        </form>
      </Card>

      <div className="grid gap-3">
        {items.map((p) => (
          <Card key={p.id} className="space-y-2">
            {editingId === p.id ? (
              <div className="grid md:grid-cols-5 gap-2">
                <select
                  className={input}
                  value={edit.song}
                  onChange={(e) => setEdit({ ...edit, song: e.target.value })}
                >
                  <option value="">Select Song</option>
                  {songs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>

                <input
                  className={input}
                  type="number"
                  min="1"
                  value={edit.duration_minutes}
                  onChange={(e) =>
                    setEdit({
                      ...edit,
                      duration_minutes: Number(e.target.value),
                    })
                  }
                  placeholder="Duration"
                />

                <div className="md:col-span-2">
                  <input
                    className={input}
                    list="note-suggestions"
                    value={edit.notes}
                    onChange={(e) => setEdit({ ...edit, notes: e.target.value })}
                    placeholder="Notes"
                  />
                  <div className="flex flex-wrap gap-2 mt-1 text-xs">
                    {SUGGESTIONS.map((s) => (
                      <button
                        type="button"
                        key={s}
                        className="px-2 py-1 rounded-full border border-gray-700"
                        onClick={() =>
                          setEdit((eu) => ({
                            ...eu,
                            notes: eu.notes?.includes(s)
                              ? eu.notes
                              : eu.notes
                              ? eu.notes + `; ${s}`
                              : s,
                          }))
                        }
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  className={input}
                  type="number"
                  min="1"
                  value={edit.tempo}
                  onChange={(e) =>
                    setEdit({ ...edit, tempo: Number(e.target.value) })
                  }
                  placeholder="Tempo"
                />

                <div className="md:col-span-5 flex gap-2 justify-end">
                  <Button className="bg-white/10" type="button" onClick={saveEdit}>
                    Save
                  </Button>
                  <Button type="button" onClick={() => setEditingId(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{songName(p.song)}</p>
                  <p className="text-sm text-gray-400">
                    {p.duration_minutes} min @ {p.tempo} BPM
                  </p>
                  {p.notes && <p className="text-sm mt-1">{p.notes}</p>}
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => beginEdit(p)}>Edit</Button>
                  <Button
                    className="border-red-500 text-red-400"
                    onClick={() => remove(p.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

/* =========================
   Profile modals (password confirmation)
========================= */
function EditProfileModal({ me, onClose, onSaved }) {
  const [email, setEmail] = useState(me?.email || "");
  const [newPwd, setNewPwd] = useState("");
  const [confirm, setConfirm] = useState("");
  const [currentPwd, setCurrentPwd] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const save = async () => {
    setErr("");
    if (newPwd && newPwd !== confirm) return setErr("New passwords do not match.");
    if (!currentPwd) return setErr("Enter your current password to confirm.");
    setLoading(true);
    try {
      const r = await fetch(ENDPOINTS.profile, {
        method: "PATCH",
        headers: { ...authHeaders() },
        body: JSON.stringify({
          email,
          new_password: newPwd || undefined,
          current_password: currentPwd,
        }),
      });
      if (!r.ok) {
        let msg = `${r.status} ${r.statusText}`;
        try {
          const j = await r.json();
          msg = Object.entries(j)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
            .join("\n");
        } catch {}
        throw new Error(msg);
      }
      const upd = await r.json();
      onSaved?.(upd);
    } catch (e) {
      setErr(e.message || "Failed to update.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 grid place-items-center p-4" onClick={onClose}>
      <div className="bg-[#0f141a] rounded-2xl p-4 w-full max-w-md border border-gray-800" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold mb-3">Edit profile</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Username</label>
            <input className="w-full border border-gray-700 rounded-xl p-2 bg-[#0b0f14]" value={me?.username || "—"} readOnly />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Email</label>
            <input className="w-full border border-gray-700 rounded-xl p-2 bg-[#0b0f14]" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">New password (optional)</label>
            <input className="w-full border border-gray-700 rounded-xl p-2 bg-[#0b0f14]" type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Confirm new password</label>
            <input className="w-full border border-gray-700 rounded-xl p-2 bg-[#0b0f14]" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Current password (required)</label>
            <input className="w-full border border-gray-700 rounded-xl p-2 bg-[#0b0f14]" type="password" value={currentPwd} onChange={(e) => setCurrentPwd(e.target.value)} required />
          </div>
          {err && <p className="text-red-400 text-sm whitespace-pre-wrap">{err}</p>}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button className="bg-white/10" disabled={loading} onClick={save}>
            {loading ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDeleteModal({ onClose, onDeleted }) {
  const [pwd, setPwd] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const del = async () => {
    setErr("");
    if (!pwd) return setErr("Enter your password.");
    setLoading(true);
    try {
      const r = await fetch(ENDPOINTS.deleteAccount, {
        method: "DELETE",
        headers: { ...authHeaders() },
        body: JSON.stringify({ current_password: pwd }),
      });
      if (r.status !== 204) {
        let msg = `${r.status} ${r.statusText}`;
        try {
          const j = await r.json();
          msg = Object.entries(j)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
            .join("\n");
        } catch {}
        throw new Error(msg);
      }
      onDeleted?.();
    } catch (e) {
      setErr(e.message || "Failed to delete.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 grid place-items-center p-4" onClick={onClose}>
      <div className="bg-[#0f141a] rounded-2xl p-4 w-full max-w-md border border-gray-800" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold mb-2 text-red-400">Delete account</h3>
        <p className="text-sm text-gray-400 mb-3">
          This permanently deletes your account and data. Type your password to confirm.
        </p>
        <input
          className="w-full border border-gray-700 rounded-xl p-2 bg-[#0b0f14]"
          type="password"
          value={pwd}
          onChange={(e) => setPwd(e.target.value)}
          placeholder="Current password"
        />
        {err && <p className="text-red-400 text-sm mt-2 whitespace-pre-wrap">{err}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button className="border border-red-500 text-red-400" disabled={loading} onClick={del}>
            {loading ? "Deleting…" : "Delete"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* =========================
   Dashboard (read-only)
========================= */
function Dashboard() {
  const { req, error } = useAuthedFetch();
  const [me, setMe] = useState(null);
  const [songs, setSongs] = useState([]);
  const [practice, setPractice] = useState([]);

  const [sortBy, setSortBy] = useState("most_minutes");
  const [windowDays, setWindowDays] = useState("30");
  const [onlyPracticed, setOnlyPracticed] = useState(false);
  const [query, setQuery] = useState("");

  const load = async () => {
    const [pr, sr, lr] = await Promise.allSettled([
      req(ENDPOINTS.me),
      req(ENDPOINTS.songs),
      req(ENDPOINTS.practice),
    ]);
    if (pr.status === "fulfilled") setMe(pr.value);
    if (sr.status === "fulfilled") setSongs(sr.value.results || sr.value || []);
    if (lr.status === "fulfilled")
      setPractice(lr.value.results || lr.value || []);
  };
  useEffect(() => {
    load();
  }, []);

  const totalMin = practice.reduce((s, x) => s + (x.duration_minutes || 0), 0);
  const totalSess = practice.length;

  const now = Date.now();
  const cutoff = windowDays === "all" ? 0 : now - Number(windowDays) * 86400000;
  const windowed = practice.filter((p) => {
    if (cutoff === 0) return true;
    const t = Date.parse(p.date || "");
    const ts = Number.isFinite(t) ? t : 0;
    return ts >= cutoff;
  });

  const stats = buildSongStats(windowed);

  const display = songs
    .filter((s) => {
      const q = query.toLowerCase().trim();
      if (!q) return true;
      return (
        (s.title || "").toLowerCase().includes(q) ||
        (s.artist || "").toLowerCase().includes(q) ||
        (s.genre || "").toLowerCase().includes(q)
      );
    })
    .filter((s) => (onlyPracticed ? (stats[s.id]?.sessions || 0) > 0 : true))
    .sort((a, b) => {
      const A = stats[a.id] || { minutes: 0, sessions: 0, last: 0 };
      const B = stats[b.id] || { minutes: 0, sessions: 0, last: 0 };
      if (sortBy === "most_minutes") return (B.minutes || 0) - (A.minutes || 0);
      if (sortBy === "last_practiced") return (B.last || 0) - (A.last || 0);
      if (sortBy === "most_sessions")
        return (B.sessions || 0) - (A.sessions || 0);
      return (a.title || "").localeCompare(b.title || "");
    });

  const fmt = (ts) => (ts ? new Date(ts).toISOString().slice(0, 10) : "—");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-xl font-semibold">
          Welcome{me?.username ? `, ${me.username}` : ""} 👋
        </h2>
        <Button onClick={load}>Refresh</Button>
      </div>
      {error && (
        <p className="text-red-400 text-sm whitespace-pre-wrap">{error}</p>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <p className="text-sm text-gray-400">Total Practice Time (all time)</p>
          <p className="text-3xl font-bold">{totalMin} min</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-400">Sessions Logged (all time)</p>
          <p className="text-3xl font-bold">{totalSess}</p>
        </Card>
      </div>

      <Card>
        <div className="grid md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Search</label>
            <input
              className="border border-gray-700 rounded-xl p-2 bg-[#0b0f14] w-full"
              placeholder="title, artist, genre…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Sort by</label>
            <select
              className="border border-gray-700 rounded-xl p-2 bg-[#0b0f14] w-full"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="most_minutes">Most minutes</option>
              <option value="last_practiced">Last practiced</option>
              <option value="most_sessions">Most sessions</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Time window</label>
            <select
              className="border border-gray-700 rounded-xl p-2 bg-[#0b0f14] w-full"
              value={windowDays}
              onChange={(e) => setWindowDays(e.target.value)}
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="all">All time</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <input
              id="only"
              type="checkbox"
              className="h-4 w-4"
              checked={onlyPracticed}
              onChange={(e) => setOnlyPracticed(e.target.checked)}
            />
            <label htmlFor="only" className="text-sm">
              Only practiced
            </label>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="text-sm font-medium mb-3">
          Per-song practice ({windowDays === "all" ? "all time" : `last ${windowDays} days`})
        </h3>
        {display.length === 0 ? (
          <p className="text-sm text-gray-400">No songs match your filters.</p>
        ) : (
          <div className="grid md:grid-cols-3 gap-3">
            {display.map((s) => {
              const st = stats[s.id] || {
                minutes: 0,
                sessions: 0,
                last: 0,
                series: [],
              };
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between border border-gray-800 rounded-xl p-3"
                >
                  <div className="pr-3">
                    <div className="text-sm font-medium">{s.title}</div>
                    <div className="text-xs text-gray-400">
                      {st.minutes} min • {st.sessions} sessions • last {fmt(st.last)}
                    </div>
                  </div>
                  <div className="text-gray-500">
                    <Sparkline data={st.series} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

/* =========================
   Shell with avatar
========================= */
function AppShell({ onLogout }) {
  const { route, navigate } = useHashRoute();
  const [me, setMe] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const tabs = [
    { path: "/", label: "Dashboard", el: <Dashboard /> },
    { path: "/songs", label: "Songs", el: <SongsView /> },
    { path: "/practice", label: "Practice", el: <PracticeView /> },
  ];
  const active = useMemo(
    () => tabs.find((t) => t.path === route) || tabs[0],
    [route]
  );

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(ENDPOINTS.profile, { headers: authHeaders() });
        if (r.ok) setMe(await r.json());
      } catch {}
    })();
  }, []);

  const initials = (me?.username || "?").slice(0, 2).toUpperCase();
  const doLogout = () => {
    clearToken();
    setMenuOpen(false);
    onLogout?.();
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 border-b border-gray-800 bg-[#0b0f14]/80 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-white/10" />
            <h1 className="font-semibold">MyMusicJournal</h1>
          </div>
          <nav className="flex gap-1">
            {tabs.map((t) => (
              <Button
                key={t.path}
                className={`${active.path === t.path ? "bg-white/10" : ""}`}
                onClick={() => navigate(t.path)}
              >
                {t.label}
              </Button>
            ))}
          </nav>
          <div className="relative" tabIndex={0} onBlur={() => setTimeout(() => setMenuOpen(false), 120)}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="w-9 h-9 rounded-full bg-gradient-to-br from-gray-700 to-gray-600 flex items-center justify-center font-semibold"
              title={me?.username || "Profile"}
            >
              {initials}
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-44 bg-[#0f141a] border border-gray-800 rounded-xl shadow-lg z-50">
                <button
                  className="block w-full text-left px-3 py-2 text-sm hover:bg-white/5"
                  onClick={() => {
                    setShowProfile(true);
                    setMenuOpen(false);
                  }}
                >
                  Edit profile
                </button>
                <div className="h-px bg-gray-800 my-1" />
                <button
                  className="block w-full text-left px-3 py-2 text-sm hover:bg-white/5"
                  onClick={doLogout}
                >
                  Log out
                </button>
                <button
                  className="block w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-red-900/20"
                  onClick={() => {
                    setShowDelete(true);
                    setMenuOpen(false);
                  }}
                >
                  Delete profile
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4">{active.el}</main>

      <footer className="max-w-5xl mx-auto px-4 py-6 text-xs text-gray-500">
        <p>
          API base: <code>{API_BASE}</code>
        </p>
      </footer>

      {showProfile && (
        <EditProfileModal
          me={me}
          onClose={() => setShowProfile(false)}
          onSaved={(u) => {
            setMe(u);
            setShowProfile(false);
          }}
        />
      )}
      {showDelete && (
        <ConfirmDeleteModal
          onClose={() => setShowDelete(false)}
          onDeleted={() => {
            setShowDelete(false);
            clearToken();
            onLogout?.();
          }}
        />
      )}
    </div>
  );
}

/* =========================
   App
========================= */
export default function MyMusicJournalApp() {
  const [authed, setAuthed] = useState(!!getToken());

  useEffect(() => {
    let live = true;
    (async () => {
      if (!authed) return;
      try {
        const r = await fetch(ENDPOINTS.me, { headers: authHeaders() });
        if (r.status === 401) {
          clearToken();
          if (live) setAuthed(false);
        }
      } catch {}
    })();
    return () => {
      live = false;
    };
  }, [authed]);

  return (
    <ErrorBoundary>
      {authed ? (
        <AppShell onLogout={() => setAuthed(false)} />
      ) : (
        <LoginView onLogin={() => setAuthed(true)} />
      )}
    </ErrorBoundary>
  );
}
