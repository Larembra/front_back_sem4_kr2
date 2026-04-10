import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function Users() {
    const [items, setItems] = useState([]);
    const [err, setErr] = useState("");
    const nav = useNavigate();

    async function load() {
        setErr("");
        try {
            const r = await api.get("/api/users");
            setItems(Array.isArray(r.data) ? r.data : []);
        } catch (e) {
            setErr(e?.response?.data?.error || e?.message || "Failed to load users");
        }
    }

    useEffect(() => {
        load();
    }, []);

    async function blockUser(id) {
        if (!confirm("Заблокировать пользователя?")) return;
        try {
            await api.delete(`/api/users/${id}`);
            await load();
        } catch (e) {
            alert(e?.response?.data?.error || e?.message || "Block failed");
        }
    }

    return (
        <div>
            <div className="pageHeader">
                <h1>Пользователи ({items.length})</h1>
            </div>

            {err && <div className="errorText">{err}</div>}

            <div className="productsList">
                {items.map((u) => (
                    <div
                        className="productRow"
                        key={u.id}
                        style={{ gridTemplateColumns: "86px 1.4fr 160px 160px 1fr auto" }}
                    >
                        <div className="productId">#{String(u.id).slice(0, 4)}</div>

                        <div>
                            <div className="productTitle">{u.email}</div>
                            <div className="productDesc">
                                {u.first_name} {u.last_name}
                            </div>
                        </div>

                        <div>
                            <span className="chip">{u.role}</span>
                        </div>

                        <div
                            style={{
                                color: u.blocked
                                    ? "var(--danger)"
                                    : "rgba(234,240,255,.85)"
                            }}
                        >
                            {u.blocked ? "blocked" : "active"}
                        </div>



                        <div className="productActions">
                            <button
                                className="btn"
                                type="button"
                                onClick={() => nav(`/users/${u.id}/edit`)}
                            >
                                Редактировать
                            </button>

                            {!u.blocked && (
                                <button
                                    className="btn btnDanger"
                                    type="button"
                                    onClick={() => blockUser(u.id)}
                                >
                                    Заблокировать
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}