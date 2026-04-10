import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function Register() {
    const nav = useNavigate();
    const [form, setForm] = useState({
        email: "",
        first_name: "",
        last_name: "",
        password: "",
        role: "user"
    });
    const [err, setErr] = useState("");
    const [ok, setOk] = useState("");

    async function submit(e) {
        e.preventDefault();
        setErr("");
        setOk("");

        try {
            await api.post("/api/auth/register", form);
            setOk("Регистрация успешна. Теперь выполните вход.");
            setTimeout(() => nav("/login"), 600);
        } catch (e2) {
            setErr(e2?.response?.data?.error || e2?.message || "Register failed");
        }
    }

    return (
        <div className="authShell">
            <div className="authCard">
                <h2>Register</h2>

                {err && <div className="errorText">{err}</div>}
                {ok && <div style={{ marginTop: 10, color: "rgba(100,255,218,.9)" }}>{ok}</div>}

                <form className="formGrid" onSubmit={submit}>
                    <input
                        placeholder="Email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                    <input
                        placeholder="First name"
                        value={form.first_name}
                        onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    />
                    <input
                        placeholder="Last name"
                        value={form.last_name}
                        onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />

                    <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                        <option value="user">user (только просмотр)</option>
                        <option value="seller">seller (может добавлять/редактировать)</option>
                        <option value="admin">admin (может всё)</option>
                    </select>

                    <button className="btn" type="submit">
                        Create account
                    </button>
                </form>

                <div className="hint">
                    Уже есть аккаунт? <Link to="/login">Login</Link>
                </div>
            </div>
        </div>
    );
}