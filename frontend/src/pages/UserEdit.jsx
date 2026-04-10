import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";

export default function UserEdit() {
    const nav = useNavigate();
    const { id } = useParams();
    const [form, setForm] = useState(null);
    const [err, setErr] = useState("");

    useEffect(() => {
        api.get("/api/users")
            .then((r) => {
                const list = Array.isArray(r.data) ? r.data : [];
                const u = list.find((x) => x.id === id);
                if (!u) {
                    setErr("User not found");
                    return;
                }
                setForm({
                    id: u.id,
                    email: u.email,
                    first_name: u.first_name || "",
                    last_name: u.last_name || "",
                    role: u.role || "user",
                    blocked: !!u.blocked
                });
            })
            .catch((e) => {
                setErr(e?.response?.data?.error || e?.message || "Load failed");
            });
    }, [id]);

    async function submit(e) {
        e.preventDefault();
        setErr("");
        try {
            await api.put(`/api/users/${id}`, {
                email: form.email,
                first_name: form.first_name,
                last_name: form.last_name,
                role: form.role,
                blocked: form.blocked
            });
            nav("/users");
        } catch (e2) {
            setErr(e2?.response?.data?.error || e2?.message || "Update failed");
        }
    }

    if (!form) {
        return (
            <div style={{ padding: 18 }}>
                {err ? <div className="errorText">{err}</div> : "Loading..."}
            </div>
        );
    }

    return (
        <div className="authShell">
            <div className="authCard" style={{ width: "min(520px, calc(100% - 32px))" }}>
                <h2>Редактировать пользователя</h2>

                {err && <div className="errorText">{err}</div>}

                <form className="formGrid" onSubmit={submit}>
                    <input
                        placeholder="Email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                    <input
                        placeholder="Имя"
                        value={form.first_name}
                        onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    />
                    <input
                        placeholder="Фамилия"
                        value={form.last_name}
                        onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    />
                    <select
                        value={form.role}
                        onChange={(e) => setForm({ ...form, role: e.target.value })}
                    >
                        <option value="user">user</option>
                        <option value="seller">seller</option>
                        <option value="admin">admin</option>
                    </select>

                    <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input
                            type="checkbox"
                            checked={form.blocked}
                            onChange={(e) => setForm({ ...form, blocked: e.target.checked })}
                            style={{ width: 16, height: 16 }}
                        />
                        <span>Заблокирован</span>
                    </label>

                    <button className="btn" type="submit">
                        Сохранить
                    </button>
                    <button
                        className="btn btnGhost"
                        type="button"
                        onClick={() => nav("/users")}
                    >
                        Отмена
                    </button>
                </form>
            </div>
        </div>
    );
}