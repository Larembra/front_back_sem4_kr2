import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";

export default function ProductEdit() {
    const nav = useNavigate();
    const { id } = useParams();
    const [form, setForm] = useState(null);
    const [err, setErr] = useState("");

    useEffect(() => {
        api.get(`/api/products/${id}`)
            .then((r) => setForm(r.data))
            .catch((e) => setErr(e?.response?.data?.error || e?.message || "Load failed"));
    }, [id]);

    async function submit(e) {
        e.preventDefault();
        setErr("");
        try {
            await api.put(`/api/products/${id}`, {
                title: form.title,
                category: form.category,
                description: form.description,
                price: Number(form.price),
                stock: Number(form.stock ?? 0)
            });
            nav("/products");
        } catch (e2) {
            setErr(e2?.response?.data?.error || e2?.message || "Update failed");
        }
    }

    if (!form) {
        return <div style={{ padding: 18 }}>{err ? <div className="errorText">{err}</div> : "Loading..."}</div>;
    }

    return (
        <div className="authShell">
            <div className="authCard" style={{ width: "min(520px, calc(100% - 32px))" }}>
                <h2>Редактировать товар</h2>

                {err && <div className="errorText">{err}</div>}

                <form className="formGrid" onSubmit={submit}>
                    <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                    <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                    <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                    <input type="number" placeholder="Price" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
                    <input type="number" placeholder="Stock" value={form.stock ?? 0} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />

                    <button className="btn" type="submit">Сохранить</button>
                    <button className="btn btnGhost" type="button" onClick={() => nav("/products")}>Отмена</button>
                </form>
            </div>
        </div>
    );
}