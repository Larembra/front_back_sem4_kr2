import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { useNavigate } from "react-router-dom";

function formatPriceRub(value) {
    const n = Number(value || 0);
    return `${n.toLocaleString("ru-RU")} ₽`;
}

export default function Products({ canManageProducts, canDeleteProducts }) {
    const nav = useNavigate();
    const [items, setItems] = useState([]);
    const [err, setErr] = useState("");

    async function load() {
        setErr("");
        try {
            const r = await api.get("/api/products");
            setItems(Array.isArray(r.data) ? r.data : []);
        } catch (e) {
            setErr(e?.response?.data?.error || e?.message || "Failed to load products");
        }
    }

    useEffect(() => {
        load();
    }, []);

    const title = useMemo(() => `Товары (${items.length})`, [items.length]);

    async function removeProduct(id) {
        if (!confirm("Удалить товар?")) return;
        try {
            await api.delete(`/api/products/${id}`);
            await load();
        } catch (e) {
            alert(e?.response?.data?.error || e?.message || "Delete failed");
        }
    }

    return (
        <div style={{ width: "100%" }}>
            <div className="pageHeader">
                <h1>{title}</h1>
                <div style={{ marginLeft: "auto" }}>
                    {canManageProducts ? (
                        <button className="btn" onClick={() => nav("/products/new")}>
                            + Добавить товар
                        </button>
                    ) : null}
                </div>
            </div>

            {err && <div className="errorText">{err}</div>}

            <div className="productsList">
                {items.map((p) => (
                    <div className="productRow" key={p.id}>
                        <div className="productId">#{String(p.id).slice(0, 4)}</div>

                        <div className="productMain">
                            <div className="productTitle">{p.title}</div>
                            <span className="chip">{p.category}</span>
                        </div>

                        <div className="productPrice">{formatPriceRub(p.price)}</div>

                        <div className="productStock">
                            В наличии: <b>{p.stock ?? 0}</b>
                        </div>

                        <div className="productDesc">{p.description}</div>

                        <div className="productActions">
                            {canManageProducts && (
                                <button className="btn btnGhost" onClick={() => nav(`/products/${p.id}/edit`)}>
                                    Редактировать
                                </button>
                            )}

                            {canDeleteProducts && (
                                <button className="btn btnDanger" onClick={() => removeProduct(p.id)}>
                                    Удалить
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}