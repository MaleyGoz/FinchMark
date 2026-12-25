// src/export/index.ts 导出HTML、PDF功能的统一接口

export {
    exportCurrentDocToHtml,
    registerHtmlExportViewGetter,
} from "./exportHTML";
export { exportCurrentDocToPdf } from "./exportPDF";