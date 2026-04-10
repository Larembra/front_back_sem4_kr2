import axios from "axios";
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from "./auth.js";

export const api = axios.create({
    baseURL: "http://localhost:3000",
    headers: {
        "Content-Type": "application/json",
        accept: "application/json"
    }
});

api.interceptors.request.use((config) => {
    const token = getAccessToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

api.interceptors.response.use(
    (resp) => resp,
    async (error) => {
        const original = error.config;

        if (error.response?.status === 401 && !original?._retry) {
            original._retry = true;

            const refreshToken = getRefreshToken();
            if (!refreshToken) {
                clearTokens();
                return Promise.reject(error);
            }

            try {
                const refreshResp = await axios.post(
                    "http://localhost:3000/api/auth/refresh",
                    {},
                    { headers: { "x-refresh-token": refreshToken } }
                );

                const { accessToken, refreshToken: newRefresh } = refreshResp.data;
                setTokens({ accessToken, refreshToken: newRefresh });

                original.headers = original.headers || {};
                original.headers.Authorization = `Bearer ${accessToken}`;
                return api(original);
            } catch (refreshErr) {
                clearTokens();
                return Promise.reject(refreshErr);
            }
        }

        return Promise.reject(error);
    }
);