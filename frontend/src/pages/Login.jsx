import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { setTokens } from "../auth.js";

export default function Login({ onAuthChanged }) {
    const nav = useNavigate();
    const [form, setForm] = useState({ email: "", password: "" });
    const [err, setErr] = useState("");

    async function submit(e) {
        e.preventDefault();
        setErr("");

        try {
            const r = await api.post("/api/auth/login", form);
            setTokens(r.data);
            await onAuthChanged?.();
            nav("/products");
        } catch (e2) {
            setErr(e2?.response?.data?.error || e2?.message || "Login failed");
        }
    }

    return (
        <div className="authShell">
            <div className="authCard">
                <h2>Login</h2>

                {err && <div className="errorText">{err}</div>}

                <form className="formGrid" onSubmit={submit}>
                    <input
                        placeholder="Email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />

                    <button className="btn" type="submit">
                        Login
                    </button>
                </form>

                <div className="hint">
                    No account? <Link to="/register">Register</Link>
                </div>
            </div>
        </div>
    );
}