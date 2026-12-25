import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import svgLoader from 'vite-svg-loader';
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(() => ({
    plugins: [
        vue(),
        tailwindcss(),
        svgLoader({
            svgo: true,
            // 关键：配置 svgo 选项，防止 viewBox 被默认删除
            svgoConfig: {
                plugins: [
                    {
                        name: 'preset-default',
                        params: {
                            overrides: {
                                removeViewBox: false, // 必须为 false，确保图标可以随外部容器正常缩放
                            },
                        },
                    },
                ],
            },
        })
    ],
    clearScreen: false,
    server: {
        port: 5188,
        strictPort: true,
        host: "127.0.0.1", // 强制 IPv4
        hmr: {
            protocol: "ws",
            host: "127.0.0.1", // 强制指定热更新的地址
            port: 5189, // 指定独立的 HMR 端口防冲突
        },
        watch: {
            ignored: ["**/src-tauri/**"],
            usePolling: true,
        },
    },
}));