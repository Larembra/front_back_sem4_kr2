import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AppRouter from "./router.jsx";

import { api } from "./api.js";
import { clearTokens, getAccessToken, getMe, setMe } from "./auth.js";

export default function App() {
    const nav = useNavigate();
    const [me, setMeState] = useState(() => getMe());

    async function loadMe() {
        const token = getAccessToken();
        if (!token) {
            setMeState(null);
            return;
        }
        try {
            const r = await api.get("/api/auth/me");
            setMe(r.data);
            setMeState(r.data);
        } catch {
            clearTokens();
            setMeState(null);
        }
    }

    useEffect(() => {
        loadMe();
    }, []);

    const role = me?.role || null;
    const isAdmin = useMemo(() => role === "admin", [role]);

    function logout() {
        clearTokens();
        setMeState(null);
        nav("/products");
    }

    return (
        <div style={{ minHeight: "100vh" }}>
            <div className="topbar">
                <div className="container topbarInner">
                    <div className="navLeft">
                        <span className="brand">ИИ серверы</span>
                        <Link to="/products">Товары</Link>
                        {isAdmin && <Link to="/users">юзеры</Link>}
                    </div>

                    <div className="navRight">
                        {me ? (
                            <>
                <span className="userBadge" title="Вы авторизованы">
                    {me.email} ({me.role})
                </span>
                                <button className="btn btnGhost" onClick={logout}>
                                    Выйти
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/login">Login</Link>
                                <Link to="/register">Register</Link>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <div className="container">
                <AppRouter me={me} onAuthChanged={loadMe} />
            </div>
        </div>
    );
}