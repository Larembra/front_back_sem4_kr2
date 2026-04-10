import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function ProductCreate() {
    const nav = useNavigate();
    const [form, setForm] = useState({
        title: "",
        category: "",
        description: "",
        price: 0,
        stock: 0
    });
    const [err, setErr] = useState("");

    async function submit(e) {
        e.preventDefault();
        setErr("");
        try {
            await api.post("/api/products", form);
            nav("/products");
        } catch (e2) {
            setErr(e2?.response?.data?.error || e2?.message || "Create failed");
        }
    }

    return (
        <div className="authShell">
            <div className="authCard" style={{ width: "min(520px, calc(100% - 32px))" }}>
                <h2>Добавить товар</h2>

                {err && <div className="errorText">{err}</div>}

                <form className="formGrid" onSubmit={submit}>
                    <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                    <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                    <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                    <input type="number" placeholder="Price" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
                    <input type="number" placeholder="Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />

                    <button className="btn" type="submit">Создать</button>
                    <button className="btn btnGhost" type="button" onClick={() => nav("/products")}>Отмена</button>
                </form>
            </div>
        </div>
    );
}