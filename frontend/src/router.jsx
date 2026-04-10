import React, { useMemo } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Products from "./pages/Products.jsx";
import ProductCreate from "./pages/ProductCreate.jsx";
import ProductEdit from "./pages/ProductEdit.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Users from "./pages/Users.jsx";
import UserEdit from "./pages/UserEdit.jsx";

export default function AppRouter({ me, onAuthChanged }) {
    const role = me?.role || null;

    const canManageProducts = useMemo(
        () => role === "admin" || role === "seller",
        [role]
    );
    const canDeleteProducts = useMemo(() => role === "admin", [role]);
    const isAdmin = useMemo(() => role === "admin", [role]);

    return (
        <Routes>
            <Route path="/" element={<Navigate to="/products" replace />} />

            <Route path="/login" element={<Login onAuthChanged={onAuthChanged} />} />
            <Route path="/register" element={<Register />} />

            <Route
                path="/products"
                element={
                    <Products
                        canManageProducts={canManageProducts}
                        canDeleteProducts={canDeleteProducts}
                    />
                }
            />

            <Route
                path="/products/new"
                element={
                    canManageProducts ? <ProductCreate /> : <Navigate to="/login" replace />
                }
            />
            <Route
                path="/products/:id/edit"
                element={
                    canManageProducts ? <ProductEdit /> : <Navigate to="/login" replace />
                }
            />

            <Route
                path="/users"
                element={isAdmin ? <Users /> : <Navigate to="/products" replace />}
            />
            <Route
                path="/users/:id/edit"
                element={isAdmin ? <UserEdit /> : <Navigate to="/products" replace />}
            />

            <Route path="*" element={<div>Not found</div>} />
        </Routes>
    );
}