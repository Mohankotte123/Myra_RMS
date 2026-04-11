"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

type StaffRow = {
  _id: string;
  username: string;
  role: string;
  assignedTables: number[];
};

export function StaffManager({ branchSlug, tableCount }: { branchSlug: string; tableCount: number }) {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"WAITER" | "KITCHEN">("WAITER");
  const [tablesPick, setTablesPick] = useState<number[]>(() =>
    Array.from({ length: tableCount }, (_, i) => i + 1),
  );
  const [editId, setEditId] = useState<string | null>(null);
  const [editPassword, setEditPassword] = useState("");
  const [editTables, setEditTables] = useState<number[]>([]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/${branchSlug}/admin/staff`, { cache: "no-store" });
    if (!res.ok) {
      toast.error("Failed to load staff.");
      return;
    }
    const data = await res.json();
    setStaff(data);
    setLoading(false);
  }, [branchSlug]);

  useEffect(() => {
    load();
  }, [load]);

  function toggleTable(t: number, list: number[], setList: (n: number[]) => void) {
    if (list.includes(t)) setList(list.filter((x) => x !== t));
    else setList([...list, t].sort((a, b) => a - b));
  }

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/${branchSlug}/admin/staff`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        password,
        role,
        assignedTables: role === "WAITER" ? tablesPick : [],
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error || "Could not create staff.");
      return;
    }
    toast.success("Staff created.");
    setUsername("");
    setPassword("");
    load();
  }

  async function saveEdit() {
    if (!editId) return;
    const body: Record<string, unknown> = {};
    if (editPassword) body.password = editPassword;
    const row = staff.find((s) => s._id === editId);
    if (row?.role === "WAITER") body.assignedTables = editTables;

    const res = await fetch(`/api/${branchSlug}/admin/staff/${editId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      toast.error("Update failed.");
      return;
    }
    toast.success("Staff updated.");
    setEditId(null);
    setEditPassword("");
    load();
  }

  async function removeStaff(id: string) {
    if (!confirm("Delete this staff member?")) return;
    const res = await fetch(`/api/${branchSlug}/admin/staff/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Delete failed.");
      return;
    }
    toast.success("Removed.");
    load();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form
        onSubmit={addStaff}
        className="space-y-4 rounded-2xl border border-amber-500/25 bg-stone-900/70 p-5 shadow-lg backdrop-blur-sm"
      >
        <h2 className="text-lg font-semibold text-amber-100">Add Waiter / Kitchen</h2>
        <input
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full rounded-xl border border-stone-600 bg-stone-950/80 px-4 py-2.5 text-sm"
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-stone-600 bg-stone-950/80 px-4 py-2.5 text-sm"
          required
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as "WAITER" | "KITCHEN")}
          className="w-full rounded-xl border border-stone-600 bg-stone-950/80 px-4 py-2.5 text-sm"
        >
          <option value="WAITER">Waiter</option>
          <option value="KITCHEN">Kitchen</option>
        </select>
        {role === "WAITER" ? (
          <div>
            <p className="mb-2 text-xs text-stone-400">Assigned tables</p>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: tableCount }, (_, i) => i + 1).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTable(t, tablesPick, setTablesPick)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    tablesPick.includes(t) ? "bg-amber-500 text-stone-950" : "bg-stone-800 text-stone-300"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <button
          type="submit"
          className="w-full rounded-xl bg-gradient-to-r from-amber-600 to-yellow-500 py-2.5 text-sm font-semibold text-stone-950"
        >
          Add staff
        </button>
      </form>

      <div className="rounded-2xl border border-amber-500/25 bg-stone-900/70 p-5 shadow-lg backdrop-blur-sm">
        <h2 className="mb-4 text-lg font-semibold text-amber-100">Team</h2>
        {loading ? (
          <p className="text-sm text-stone-400">Loading…</p>
        ) : (
          <ul className="space-y-3">
            {staff.map((s) => (
              <li
                key={s._id}
                className="flex flex-col gap-2 rounded-xl border border-stone-700/80 bg-stone-950/50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-stone-100">{s.username}</p>
                  <p className="text-xs text-stone-400">
                    {s.role}
                    {s.role === "WAITER" && s.assignedTables?.length
                      ? ` · Tables ${s.assignedTables.join(", ")}`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditId(s._id);
                      setEditTables(s.assignedTables || []);
                      setEditPassword("");
                    }}
                    className="rounded-lg border border-amber-500/40 px-3 py-1 text-xs text-amber-200"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => removeStaff(s._id)}
                    className="rounded-lg border border-red-500/40 px-3 py-1 text-xs text-red-300"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm lg:col-span-2">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-amber-500/30 bg-stone-900 p-6 shadow-2xl">
            <h3 className="font-semibold text-amber-100">Update staff</h3>
            <input
              type="password"
              placeholder="New password (optional)"
              value={editPassword}
              onChange={(e) => setEditPassword(e.target.value)}
              className="w-full rounded-xl border border-stone-600 bg-stone-950 px-4 py-2.5 text-sm"
            />
            {staff.find((x) => x._id === editId)?.role === "WAITER" ? (
              <div>
                <p className="mb-2 text-xs text-stone-400">Tables</p>
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: tableCount }, (_, i) => i + 1).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleTable(t, editTables, setEditTables)}
                      className={`rounded-lg px-3 py-1.5 text-xs ${
                        editTables.includes(t) ? "bg-amber-500 text-stone-950" : "bg-stone-800"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={saveEdit}
                className="flex-1 rounded-xl bg-amber-500 py-2 text-sm font-semibold text-stone-950"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditId(null)}
                className="flex-1 rounded-xl border border-stone-600 py-2 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
