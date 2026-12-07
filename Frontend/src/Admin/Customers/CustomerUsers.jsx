import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, ShieldAlert, UsersRound } from "lucide-react";
import api from "../../api";

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

export default function CustomerUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/api/admin/users");
      if (!Array.isArray(data?.users)) {
        throw new Error("The customer list response was invalid.");
      }
      setUsers(data.users);
    } catch (requestError) {
      setError(requestError.message || "Could not load customer accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadUsers);
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) =>
      [user.name, user.username, user.email, user.phone]
        .some((value) => (value || "").toLowerCase().includes(query)),
    );
  }, [search, users]);

  const activeCount = users.filter((user) => user.status === "Active").length;

  return (
    <div className="space-y-6 pb-6">
      <section className="flex flex-col justify-between gap-5 rounded-3xl bg-gradient-to-br from-[#061844] via-[#082558] to-[#0A5253] p-6 text-white shadow-[0_18px_45px_rgba(8,26,89,0.16)] sm:flex-row sm:items-center sm:p-7">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
            <UsersRound className="h-3.5 w-3.5" />
            Customer accounts
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Customers
          </h1>
          <p className="mt-1.5 text-sm text-blue-100/80">
            View registered customer accounts and their contact details.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadUsers()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </section>

      <section className="grid gap-4 sm:grid-cols-2" aria-label="Customer totals">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Total customers
          </p>
          <p className="mt-2 text-3xl font-black text-[#081A59] tabular-nums">
            {users.length.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Active accounts
          </p>
          <p className="mt-2 text-3xl font-black text-emerald-700 tabular-nums">
            {activeCount.toLocaleString()}
          </p>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <label className="relative block w-full sm:max-w-sm">
            <span className="sr-only">Search customers</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, username, email, or phone"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            />
          </label>
        </div>

        {error ? (
          <div role="alert" className="flex items-center gap-3 p-6 text-sm font-medium text-rose-700">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : loading && users.length === 0 ? (
          <div className="p-12 text-center text-sm font-medium text-slate-500" role="status">
            Loading customer accounts…
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-sm font-medium text-slate-500">
            {search ? "No customers match your search." : "No customer accounts found."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-white">
                  <th scope="col" className="px-5 py-4">Customer</th>
                  <th scope="col" className="px-5 py-4">Username</th>
                  <th scope="col" className="px-5 py-4">Email</th>
                  <th scope="col" className="px-5 py-4">Phone</th>
                  <th scope="col" className="px-5 py-4">Status</th>
                  <th scope="col" className="px-5 py-4">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="text-sm text-slate-700 transition hover:bg-slate-50/80">
                    <td className="px-5 py-4 font-semibold text-slate-900">{user.name || "—"}</td>
                    <td className="px-5 py-4">{user.username || "—"}</td>
                    <td className="px-5 py-4">{user.email || "—"}</td>
                    <td className="px-5 py-4">{user.phone || "—"}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        user.status === "Active"
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                      }`}>
                        {user.status || "Unknown"}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">{formatDate(user.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
