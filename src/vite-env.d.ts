// src/vite-env.d.ts — Vite 客户端类型与 *.vue 模块声明

/// <reference types="vite/client" />

declare module "*.vue" {
    import type { DefineComponent } from "vue";
    const component: DefineComponent<{}, {}, any>;
    export default component;
}

// SVG Loader：将 SVG 作为 Vue 组件导入
declare module "*.svg" {
    import type { DefineComponent } from "vue";
    const component: DefineComponent<{}, {}, any>;
    export default component;
}