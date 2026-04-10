const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { nanoid } = require("nanoid");
const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const app = express();
const PORT = 3000;

// CORS: разрешаем любые localhost порты (чтобы Vite не ломался)
app.use(
    cors({
        origin: (origin, cb) => {
            if (!origin) return cb(null, true);
            if (/^http:\/\/localhost:\d+$/.test(origin)) return cb(null, true);
            return cb(new Error("Not allowed by CORS"), false);
        },
        credentials: false,
    })
);

app.use(express.json());

// logs
app.use((req, res, next) => {
    res.on("finish", () => {
        console.log(
            `[${new Date().toISOString()}] [${req.method}] ${res.statusCode} ${req.path}`
        );
    });
    next();
});

// JWT config
const ACCESS_SECRET = "access_secret";
const REFRESH_SECRET = "refresh_secret";
const ACCESS_EXPIRES_IN = "15m";
const REFRESH_EXPIRES_IN = "7d";

// in-memory storages
let users = []; // {id,email,first_name,last_name,passwordHash,role,blocked,createdAt}
let products = []; // {id,title,category,description,price,stock,createdAt,updatedAt}
const refreshTokens = new Set();

// helpers
function pickUserPublic(u) {
    return {
        id: u.id,
        email: u.email,
        first_name: u.first_name,
        last_name: u.last_name,
        role: u.role,
        blocked: u.blocked,
        createdAt: u.createdAt,
    };
}

function generateAccessToken(user) {
    return jwt.sign(
        { sub: user.id, email: user.email, role: user.role },
        ACCESS_SECRET,
        { expiresIn: ACCESS_EXPIRES_IN }
    );
}

function generateRefreshToken(user) {
    return jwt.sign(
        { sub: user.id, email: user.email, role: user.role },
        REFRESH_SECRET,
        { expiresIn: REFRESH_EXPIRES_IN }
    );
}

function authMiddleware(req, res, next) {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res
            .status(401)
            .json({ error: "Missing or invalid Authorization header" });
    }
    try {
        const payload = jwt.verify(token, ACCESS_SECRET);
        req.user = payload;
        next();
    } catch {
        return res.status(401).json({ error: "Invalid or expired token" });
    }
}

function roleMiddleware(allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ error: "Forbidden" });
        }
        next();
    };
}

function findProductOr404(id, res) {
    const p = products.find((x) => x.id === id);
    if (!p) {
        res.status(404).json({ error: "Product not found" });
        return null;
    }
    return p;
}

function findUserOr404(id, res) {
    const u = users.find((x) => x.id === id);
    if (!u) {
        res.status(404).json({ error: "User not found" });
        return null;
    }
    return u;
}

function seedProductsIfEmpty() {
    if (products.length) return;
    const now = new Date().toISOString();

    const make = (title, category, description, price, stock) => ({
        id: nanoid(8),
        title,
        category,
        description,
        price,
        stock,
        createdAt: now,
        updatedAt: now,
    });

    products = [
        make("AI Server", "GPU", "эконом", 999, 3),
        make("AI Server", "GPU", "дорогой", 9999999, 2),
        make("a", "b", "c", 4, 5),
        make("d", "e", "f", 4, 5),
        make("g", "h", "i", 4, 5),
        make("j", "k", "l", 4, 5),
        make("o", "l", "m", 4, 5),
        make("o", "p", "q", 4, 5),
        make("r", "s", "t", 4, 5),
        make("y", "v", "w", 4, 5),
    ];
}
seedProductsIfEmpty();

// swagger
const swaggerOptions = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "practiceskr2 API",
            version: "1.0.0",
            description: "Auth JWT access/refresh, Products RBAC, Users admin block",
        },
        servers: [{ url: `http://localhost:${PORT}` }],
    },
    apis: ["./app.js"],
};
const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 */

// --- AUTH ---
app.post("/api/auth/register", async (req, res) => {
    const { email, first_name, last_name, password, role } = req.body;

    if (!email || !first_name || !last_name || !password) {
        return res.status(400).json({
            error: "email, first_name, last_name, password are required",
        });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (users.some((u) => u.email === normalizedEmail)) {
        return res.status(409).json({ error: "email already exists" });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    const user = {
        id: nanoid(8),
        email: normalizedEmail,
        first_name: String(first_name).trim(),
        last_name: String(last_name).trim(),
        passwordHash,
        role: role && ["user", "seller", "admin"].includes(role) ? role : "user",
        blocked: false,
        createdAt: new Date().toISOString(),
    };

    users.push(user);
    return res.status(201).json(pickUserPublic(user));
});

app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: "email and password are required" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = users.find((u) => u.email === normalizedEmail);
    if (!user) return res.status(401).json({ error: "Invalid credentials" });
    if (user.blocked) return res.status(401).json({ error: "User is blocked" });

    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    refreshTokens.add(refreshToken);

    return res.json({ accessToken, refreshToken });
});

app.post("/api/auth/refresh", (req, res) => {
    const refreshToken = req.headers["x-refresh-token"];
    if (!refreshToken) {
        return res
            .status(400)
            .json({ error: "x-refresh-token header is required" });
    }
    if (!refreshTokens.has(refreshToken)) {
        return res.status(401).json({ error: "Invalid refresh token" });
    }

    try {
        const payload = jwt.verify(refreshToken, REFRESH_SECRET);
        const user = users.find((u) => u.id === payload.sub);
        if (!user) return res.status(401).json({ error: "User not found" });
        if (user.blocked) return res.status(401).json({ error: "User is blocked" });

        refreshTokens.delete(refreshToken);
        const newAccessToken = generateAccessToken(user);
        const newRefreshToken = generateRefreshToken(user);
        refreshTokens.add(newRefreshToken);

        return res.json({
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
        });
    } catch {
        return res.status(401).json({ error: "Invalid or expired refresh token" });
    }
});

app.get("/api/auth/me", authMiddleware, (req, res) => {
    const user = users.find((u) => u.id === req.user.sub);
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json(pickUserPublic(user));
});

// --- USERS (admin) ---
app.get(
    "/api/users",
    authMiddleware,
    roleMiddleware(["admin"]),
    (req, res) => {
        return res.json(users.map(pickUserPublic));
    }
);

app.get(
    "/api/users/:id",
    authMiddleware,
    roleMiddleware(["admin"]),
    (req, res) => {
        const user = findUserOr404(req.params.id, res);
        if (!user) return;
        return res.json(pickUserPublic(user));
    }
);

app.put(
    "/api/users/:id",
    authMiddleware,
    roleMiddleware(["admin"]),
    (req, res) => {
        const user = findUserOr404(req.params.id, res);
        if (!user) return;

        const { email, first_name, last_name, role, blocked } = req.body;

        if (!email || !first_name || !last_name) {
            return res.status(400).json({
                error: "email, first_name, last_name are required",
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const emailTaken = users.some(
            (u) => u.id !== user.id && u.email === normalizedEmail
        );
        if (emailTaken) {
            return res.status(409).json({ error: "email already exists" });
        }

        user.email = normalizedEmail;
        user.first_name = String(first_name).trim();
        user.last_name = String(last_name).trim();
        if (role && ["user", "seller", "admin"].includes(role)) {
            user.role = role;
        }
        if (typeof blocked === "boolean") {
            user.blocked = blocked;
        }

        return res.json(pickUserPublic(user));
    }
);

app.delete(
    "/api/users/:id",
    authMiddleware,
    roleMiddleware(["admin"]),
    (req, res) => {
        const user = findUserOr404(req.params.id, res);
        if (!user) return;
        user.blocked = true;
        return res.json(pickUserPublic(user));
    }
);

// --- PRODUCTS ---
// public
app.get("/api/products", (req, res) => res.json(products));
app.get("/api/products/:id", (req, res) => {
    const p = findProductOr404(req.params.id, res);
    if (!p) return;
    res.json(p);
});

// seller/admin
app.post(
    "/api/products",
    authMiddleware,
    roleMiddleware(["seller", "admin"]),
    (req, res) => {
        const { title, category, description, price, stock } = req.body;
        if (!title || !category || !description || price === undefined) {
            return res.status(400).json({
                error: "title, category, description, price are required",
            });
        }

        const now = new Date().toISOString();
        const product = {
            id: nanoid(8),
            title: String(title).trim(),
            category: String(category).trim(),
            description: String(description).trim(),
            price: Number(price),
            stock: stock === undefined ? 0 : Number(stock),
            createdAt: now,
            updatedAt: now,
        };

        products.push(product);
        return res.status(201).json(product);
    }
);

app.put(
    "/api/products/:id",
    authMiddleware,
    roleMiddleware(["seller", "admin"]),
    (req, res) => {
        const p = findProductOr404(req.params.id, res);
        if (!p) return;

        const { title, category, description, price, stock } = req.body;
        if (!title || !category || !description || price === undefined) {
            return res.status(400).json({
                error: "title, category, description, price are required",
            });
        }

        p.title = String(title).trim();
        p.category = String(category).trim();
        p.description = String(description).trim();
        p.price = Number(price);
        if (stock !== undefined) p.stock = Number(stock);
        p.updatedAt = new Date().toISOString();

        return res.json(p);
    }
);

// admin
app.delete(
    "/api/products/:id",
    authMiddleware,
    roleMiddleware(["admin"]),
    (req, res) => {
        const exists = products.some((x) => x.id === req.params.id);
        if (!exists) return res.status(404).json({ error: "Product not found" });
        products = products.filter((x) => x.id !== req.params.id);
        return res.status(204).send();
    }
);

// 404 / error
app.use((req, res) => res.status(404).json({ error: "Not found" }));
app.use((err, req, res, next) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`Swagger: http://localhost:${PORT}/api-docs`);
});