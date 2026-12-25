// src/composables/tableActions.ts — 表格右上方编辑工具栏
import type { EditorView } from "@milkdown/kit/prose/view";
import type {
    Fragment,
    Node as PmNode,
    ResolvedPos,
} from "@milkdown/kit/prose/model";
import { Selection, TextSelection } from "@milkdown/kit/prose/state";
import type {
    TableMatrixCell,
    TableMatrixData,
} from "./clipboardSerializer";

export type TableColumnAlign = "left" | "center" | "right" | null;

export type TableActionId =
    | "alignLeft"
    | "alignCenter"
    | "alignRight"
    | "insertRowAbove"
    | "insertRowBelow"
    | "insertColumnLeft"
    | "insertColumnRight"
    | "moveRowUp"
    | "moveRowDown"
    | "moveColumnLeft"
    | "moveColumnRight"
    | "deleteColumn"
    | "deleteRow"
    | "deleteTable";

export interface TableActionMeta {
    id: TableActionId;
    labelKey: string;
    iconName: string;
    danger?: boolean;
}

export const TABLE_ACTION_META: Record<TableActionId, TableActionMeta> = {
    alignLeft: {
        id: "alignLeft",
        labelKey: "editor.tableAlignLeft",
        iconName: "alignLeft",
    },
    alignCenter: {
        id: "alignCenter",
        labelKey: "editor.tableAlignCenter",
        iconName: "alignCenter",
    },
    alignRight: {
        id: "alignRight",
        labelKey: "editor.tableAlignRight",
        iconName: "alignRight",
    },
    insertRowAbove: {
        id: "insertRowAbove",
        labelKey: "editor.tableInsertRowAbove",
        iconName: "insertRowAbove",
    },
    insertRowBelow: {
        id: "insertRowBelow",
        labelKey: "editor.tableInsertRowBelow",
        iconName: "insertRowBelow",
    },
    insertColumnLeft: {
        id: "insertColumnLeft",
        labelKey: "editor.tableInsertColumnLeft",
        iconName: "insertColumnLeft",
    },
    insertColumnRight: {
        id: "insertColumnRight",
        labelKey: "editor.tableInsertColumnRight",
        iconName: "insertColumnRight",
    },
    moveRowUp: {
        id: "moveRowUp",
        labelKey: "editor.tableMoveRowUp",
        iconName: "moveRowUp",
    },
    moveRowDown: {
        id: "moveRowDown",
        labelKey: "editor.tableMoveRowDown",
        iconName: "moveRowDown",
    },
    moveColumnLeft: {
        id: "moveColumnLeft",
        labelKey: "editor.tableMoveColumnLeft",
        iconName: "moveColumnLeft",
    },
    moveColumnRight: {
        id: "moveColumnRight",
        labelKey: "editor.tableMoveColumnRight",
        iconName: "moveColumnRight",
    },
    deleteColumn: {
        id: "deleteColumn",
        labelKey: "editor.tableDeleteColumn",
        iconName: "deleteColumn",
        danger: true,
    },
    deleteRow: {
        id: "deleteRow",
        labelKey: "editor.tableDeleteRow",
        iconName: "deleteRow",
        danger: true,
    },
    deleteTable: {
        id: "deleteTable",
        labelKey: "editor.tableDeleteTable",
        iconName: "delete",
        danger: true,
    },
};

interface TableLocation {
    tableNode: PmNode;
    tablePos: number; // table 节点在 doc 中的起始位置
    rowIndex: number; // 当前行在 tableNode 中的索引（0 为表头）
    colIndex: number; // 当前列在行中的逻辑索引
    rowCount: number;
    colCount: number;
}

const ROW_NODE_NAMES = new Set([
    "table_row",
    "table_header_row",
    "tablerow",
    "tr",
]);

const CELL_NODE_NAMES = new Set([
    "table_cell",
    "table_header",
    "tablecell",
    "tableheader",
    "td",
    "th",
]);

function isTableNode(node: PmNode): boolean {
    return node.type.name === "table";
}

function isRowNode(node: PmNode): boolean {
    return ROW_NODE_NAMES.has(node.type.name);
}

function isCellNode(node: PmNode): boolean {
    return CELL_NODE_NAMES.has(node.type.name);
}

/**
 * 定位当前选区所在的表格、行、列信息
 */
function findTableLocation($pos: ResolvedPos): TableLocation | null {
    let tableDepth = -1;
    let rowDepth = -1;
    let cellDepth = -1;

    for (let d = $pos.depth; d > 0; d--) {
        const node = $pos.node(d);
        if (cellDepth === -1 && isCellNode(node)) {
            cellDepth = d;
        } else if (rowDepth === -1 && isRowNode(node)) {
            rowDepth = d;
        } else if (tableDepth === -1 && isTableNode(node)) {
            tableDepth = d;
            break;
        }
    }

    if (tableDepth === -1 || rowDepth === -1) {
        return null;
    }

    const tableNode = $pos.node(tableDepth);
    const tablePos = $pos.before(tableDepth);
    const rowParentDepth = rowDepth - 1;
    const rawRowIndex =
        rowParentDepth === tableDepth
            ? $pos.index(tableDepth)
            : Math.max(0, $pos.before(rowDepth) - (tablePos + 1) >= 0 ? $pos.index(rowParentDepth) : 0);
    const rowIndex = Math.max(0, Math.min(rawRowIndex, Math.max(0, tableNode.childCount - 1)));
    const rowNode = tableNode.child(rowIndex);

    let colIndex = 0;
    if (cellDepth !== -1 && rowNode) {
        colIndex = Math.max(0, Math.min($pos.index(rowDepth), Math.max(0, rowNode.childCount - 1)));
    }

    const rowCount = tableNode.childCount;
    const colCount = rowNode ? rowNode.childCount : 0;

    return {
        tableNode,
        tablePos,
        rowIndex,
        colIndex,
        rowCount,
        colCount,
    };
}

/**
 * 收集当前表格中所有带有 .selectedCell 的单元格对应的 TableLocation
 */
function collectSelectedCellLocations(
    view: EditorView,
    loc: TableLocation,
): TableLocation[] {
    const tableDom = view.nodeDOM(loc.tablePos);
    const rootDom =
        tableDom instanceof HTMLElement
            ? tableDom
            : (tableDom as Node | null)?.parentElement?.closest("table") ?? null;

    if (!rootDom) return [];

    const selectedEls = Array.from(
        rootDom.querySelectorAll("td.selectedCell, th.selectedCell"),
    ) as HTMLElement[];

    if (selectedEls.length === 0) return [];

    const results: TableLocation[] = [];
    for (const el of selectedEls) {
        try {
            const pos = view.posAtDOM(el, 1);
            const cellLoc = findTableLocation(view.state.doc.resolve(pos));
            if (cellLoc && cellLoc.tablePos === loc.tablePos) {
                results.push(cellLoc);
            }
        } catch {
            // 忽略无法映射的 DOM 节点
        }
    }
    return results;
}

/**
 * 收集选区涉及的列索引集合（单光标返回单列，跨单元格选区返回覆盖到的所有列）
 */
function resolveTargetColumns(view: EditorView, loc: TableLocation): number[] {
    const selectedCells = collectSelectedCellLocations(view, loc);
    if (selectedCells.length > 0) {
        const cols = new Set<number>();
        for (const cellLoc of selectedCells) {
            cols.add(cellLoc.colIndex);
        }
        return Array.from(cols).sort((a, b) => a - b);
    }

    const { from, to, empty } = view.state.selection;
    if (empty) {
        return [Math.max(0, Math.min(loc.colIndex, loc.colCount - 1))];
    }

    const cols = new Set<number>();

    // 先用 nodesBetween 遍历所有被选区覆盖的 cell。
    // 对 CellSelection（多选单元格）来说，from/to 落在 cell 边界，
    // 此时 doc.resolve(from) 的 $pos 停在 row 层而不进入 cell 内部，
    // findTableLocation($from) 的 cellDepth = -1 → colIndex 走默认值 0，
    // 直接拿它会把第 0 列错误加入结果集 → 全表混乱。
    view.state.doc.nodesBetween(from, to, (node, pos) => {
        if (!isCellNode(node)) return undefined;
        const $cell = view.state.doc.resolve(pos + 1);
        const cellLoc = findTableLocation($cell);
        if (cellLoc && cellLoc.tablePos === loc.tablePos) {
            cols.add(cellLoc.colIndex);
        }
        return false;
    });

    // nodesBetween 没覆盖任何 cell 时（TextSelection 在某 cell 内部段落里），
    // 用 start/end 位置的 cell 定位。此时 from/to 就在 cell 内，colIndex 正确。
    if (cols.size === 0) {
        const startLoc = findTableLocation(view.state.doc.resolve(from));
        const endLoc = findTableLocation(view.state.doc.resolve(to));

        if (startLoc && startLoc.tablePos === loc.tablePos) {
            cols.add(startLoc.colIndex);
        }
        if (endLoc && endLoc.tablePos === loc.tablePos) {
            cols.add(endLoc.colIndex);
        }
    }

    if (cols.size === 0) {
        cols.add(Math.max(0, Math.min(loc.colIndex, loc.colCount - 1)));
    }

    return Array.from(cols).sort((a, b) => a - b);
}

/**
 * 收集选区涉及的行索引集合（单光标返回单行，跨单元格选区返回覆盖到的所有行）
 */
function resolveTargetRows(view: EditorView, loc: TableLocation): number[] {
    const selectedCells = collectSelectedCellLocations(view, loc);
    if (selectedCells.length > 0) {
        const rows = new Set<number>();
        for (const cellLoc of selectedCells) {
            rows.add(cellLoc.rowIndex);
        }
        return Array.from(rows).sort((a, b) => a - b);
    }

    const { from, to, empty } = view.state.selection;
    if (empty) {
        return [Math.max(0, Math.min(loc.rowIndex, loc.rowCount - 1))];
    }

    const rows = new Set<number>();

    // 与 resolveTargetColumns 相同：CellSelection 时 from/to 落在 cell 边界，
    // doc.resolve(from) 不进 cell 内部 → rowIndex 走默认值 0，
    // 直接加会把第 0 行错误加入 → 删除/移动行时误伤表头。
    view.state.doc.nodesBetween(from, to, (node, pos) => {
        if (!isCellNode(node)) return undefined;
        const $cell = view.state.doc.resolve(pos + 1);
        const cellLoc = findTableLocation($cell);
        if (cellLoc && cellLoc.tablePos === loc.tablePos) {
            rows.add(cellLoc.rowIndex);
        }
        return false;
    });

    if (rows.size === 0) {
        const startLoc = findTableLocation(view.state.doc.resolve(from));
        const endLoc = findTableLocation(view.state.doc.resolve(to));

        if (startLoc && startLoc.tablePos === loc.tablePos) {
            rows.add(startLoc.rowIndex);
        }
        if (endLoc && endLoc.tablePos === loc.tablePos) {
            rows.add(endLoc.rowIndex);
        }
    }

    if (rows.size === 0) {
        rows.add(Math.max(0, Math.min(loc.rowIndex, loc.rowCount - 1)));
    }

    return Array.from(rows).sort((a, b) => a - b);
}

/**
 * 能否安全执行表格编辑命令（避开只读、输入法组字期、非表格选区）
 */
export function canRunTableAction(view: EditorView | null): boolean {
    if (!view || view.isDestroyed) return false;
    if (!view.editable) return false;
    return Boolean(findTableLocation(view.state.selection.$from));
}

export function isCursorInTable(view: EditorView | null): boolean {
    if (!view || view.isDestroyed) return false;
    return Boolean(findTableLocation(view.state.selection.$from));
}

/**
 * 将光标定位到指定行列的单元格内
 */
function focusCellAt(
    view: EditorView,
    tablePos: number,
    targetRow: number,
    targetCol: number,
): boolean {
    const { doc } = view.state;
    const tableNode = doc.nodeAt(tablePos);
    if (!tableNode || !isTableNode(tableNode)) return false;

    const safeRow = Math.max(0, Math.min(targetRow, tableNode.childCount - 1));
    let offset = tablePos + 1;

    for (let r = 0; r < safeRow; r++) {
        offset += tableNode.child(r).nodeSize;
    }

    const rowNode = tableNode.child(safeRow);
    const safeCol = Math.max(0, Math.min(targetCol, rowNode.childCount - 1));
    offset += 1; // 进入 row 内部

    for (let c = 0; c < safeCol; c++) {
        offset += rowNode.child(c).nodeSize;
    }

    const cellNode = rowNode.child(safeCol);
    // 定位到单元格内第一个文本/段落末尾位置
    const targetPos = Math.min(
        doc.content.size,
        Math.max(0, offset + Math.max(1, cellNode.nodeSize - 2)),
    );

    try {
        const $target = doc.resolve(targetPos);
        const sel = Selection.near($target);
        view.dispatch(view.state.tr.setSelection(sel).scrollIntoView());
        view.focus();
        return true;
    } catch {
        return false;
    }
}

/**
 * 创建一个与同列对齐/节点类型兼容的空单元格
 */
function createEmptyCellLike(sourceCell: PmNode): PmNode {
    const alignAttrKey =
        "align" in sourceCell.attrs
            ? "align"
            : "alignment" in sourceCell.attrs
                ? "alignment"
                : null;
    const nextAttrs: Record<string, unknown> = { ...sourceCell.attrs };
    if (alignAttrKey) {
        nextAttrs[alignAttrKey] = sourceCell.attrs[alignAttrKey] ?? null;
    }
    return sourceCell.type.createAndFill(nextAttrs) ?? sourceCell.type.create(nextAttrs);
}

/**
 * 设置当前列或选中多列的对齐方式（左对齐 / 居中 / 右对齐）
 */
export function setTableColumnAlign(
    view: EditorView | null,
    align: Exclude<TableColumnAlign, null>,
): boolean {
    if (!canRunTableAction(view) || !view) return false;
    const loc = findTableLocation(view.state.selection.$from);
    if (!loc) return false;

    const targetCols = new Set(resolveTargetColumns(view, loc));
    if (targetCols.size === 0) return false;

    const { tr, doc } = view.state;
    const tableNode = doc.nodeAt(loc.tablePos);
    if (!tableNode) return false;

    let changed = false;
    let currentOffset = loc.tablePos + 1;

    for (let r = 0; r < tableNode.childCount; r++) {
        const rowNode = tableNode.child(r);
        let cellOffset = currentOffset + 1;

        for (let c = 0; c < rowNode.childCount; c++) {
            const cellNode = rowNode.child(c);
            if (targetCols.has(c)) {
                const attrKey =
                    "align" in cellNode.attrs
                        ? "align"
                        : "alignment" in cellNode.attrs
                            ? "alignment"
                            : null;

                if (attrKey) {
                    if (cellNode.attrs[attrKey] !== align) {
                        tr.setNodeMarkup(cellOffset, undefined, {
                            ...cellNode.attrs,
                            [attrKey]: align,
                        });
                        changed = true;
                    }
                }
            }
            cellOffset += cellNode.nodeSize;
        }

        currentOffset += rowNode.nodeSize;
    }

    if (!changed) return true;

    type CellSelCtor = {
        new(anchor: unknown, head: unknown): unknown;
        create?: (doc: unknown, a: number, b: number) => unknown;
    };
    const prevSel = view.state.selection as unknown as {
        $anchorCell?: { pos: number };
        $headCell?: { pos: number };
        constructor?: CellSelCtor;
    };
    const Ctor = prevSel?.constructor;
    const anchorPos = prevSel?.$anchorCell?.pos;
    const headPos = prevSel?.$headCell?.pos;

    const tryMakeCellSel = (
        targetDoc: PmNode,
        a: number,
        b: number,
    ): unknown | null => {
        if (!Ctor) return null;
        // 优先用 new 直接构造（绕过 create 的 isInTable 检查）
        try {
            const $a = targetDoc.resolve(a);
            const $b = targetDoc.resolve(b);
            return new Ctor($a, $b);
        } catch {
            // fall through
        }
        try {
            if (typeof Ctor.create === "function") {
                return Ctor.create(targetDoc, a, b);
            }
        } catch {
            // fall through
        }
        return null;
    };

    if (anchorPos !== undefined && headPos !== undefined && Ctor) {
        let newSel: unknown = null;
        for (const off of [0, 1, -1]) {
            newSel = tryMakeCellSel(tr.doc, anchorPos + off, headPos + off);
            if (newSel) break;
        }
        if (newSel) {
            try {
                tr.setSelection(newSel as typeof view.state.selection);
            } catch {
                // ignore
            }
        }
        view.dispatch(tr);

        // rAF 检查一次，应对异步 selectionchange 覆盖
        requestAnimationFrame(() => {
            if (view.isDestroyed) return;
            const cur = view.state.selection as unknown as {
                $anchorCell?: unknown;
                $headCell?: unknown;
            };
            if (cur?.$anchorCell && cur?.$headCell) return;
            let restored: unknown = null;
            for (const off of [0, 1, -1]) {
                restored = tryMakeCellSel(
                    view.state.doc,
                    anchorPos + off,
                    headPos + off,
                );
                if (restored) break;
            }
            if (restored) {
                try {
                    view.dispatch(
                        view.state.tr.setSelection(
                            restored as typeof view.state.selection,
                        ),
                    );
                } catch {
                    // ignore
                }
            }
        });
    } else {
        view.dispatch(tr);
    }

    return true;
}

/**
 * 插入行（上方或下方）
 */
export function insertTableRow(
    view: EditorView | null,
    position: "above" | "below",
): boolean {
    if (!canRunTableAction(view) || !view) return false;
    const loc = findTableLocation(view.state.selection.$from);
    if (!loc) return false;

    const { doc } = view.state;
    const tableNode = doc.nodeAt(loc.tablePos);
    if (!tableNode || tableNode.childCount === 0) return false;

    // 参考行：若在表头(0)上方插行，仍按表头结构兜底；数据行则按数据行结构创建
    const refRowIndex =
        position === "above"
            ? Math.max(1, Math.min(loc.rowIndex, tableNode.childCount - 1))
            : Math.max(0, Math.min(loc.rowIndex, tableNode.childCount - 1));
    const refRow = tableNode.child(refRowIndex);
    const rowType =
        tableNode.childCount > 1 && loc.rowIndex === 0 && position === "below"
            ? tableNode.child(1).type
            : refRow.type;

    const newCells: PmNode[] = [];
    for (let c = 0; c < refRow.childCount; c++) {
        const baseCell =
            tableNode.childCount > 1 && loc.rowIndex === 0 && position === "below"
                ? tableNode.child(1).child(c)
                : refRow.child(c);
        newCells.push(createEmptyCellLike(baseCell));
    }

    const newRow = rowType.create(refRow.attrs, newCells);
    const insertRowIndex =
        position === "above" ? loc.rowIndex : loc.rowIndex + 1;

    let insertPos = loc.tablePos + 1;
    for (let r = 0; r < insertRowIndex; r++) {
        insertPos += tableNode.child(r).nodeSize;
    }

    const tr = view.state.tr.insert(insertPos, newRow);
    view.dispatch(tr);
    focusCellAt(view, loc.tablePos, insertRowIndex, loc.colIndex);
    return true;
}

/**
 * 插入列（左侧或右侧）
 */
export function insertTableColumn(
    view: EditorView | null,
    position: "left" | "right",
): boolean {
    if (!canRunTableAction(view) || !view) return false;
    const loc = findTableLocation(view.state.selection.$from);
    if (!loc) return false;

    const { doc } = view.state;
    const tableNode = doc.nodeAt(loc.tablePos);
    if (!tableNode) return false;

    const insertColIndex =
        position === "left" ? loc.colIndex : loc.colIndex + 1;

    const nextRows: PmNode[] = [];
    for (let r = 0; r < tableNode.childCount; r++) {
        const rowNode = tableNode.child(r);
        const refCol = Math.max(0, Math.min(loc.colIndex, rowNode.childCount - 1));
        const sourceCell = rowNode.child(refCol);
        const newCell = createEmptyCellLike(sourceCell);

        const cells: PmNode[] = [];
        for (let c = 0; c < rowNode.childCount; c++) {
            if (c === insertColIndex) {
                cells.push(newCell);
            }
            cells.push(rowNode.child(c));
        }
        if (insertColIndex >= rowNode.childCount) {
            cells.push(newCell);
        }

        nextRows.push(rowNode.type.create(rowNode.attrs, cells));
    }

    const nextTable = tableNode.type.create(tableNode.attrs, nextRows);
    const tr = view.state.tr.replaceWith(
        loc.tablePos,
        loc.tablePos + tableNode.nodeSize,
        nextTable,
    );
    view.dispatch(tr);
    focusCellAt(view, loc.tablePos, loc.rowIndex, insertColIndex);
    return true;
}

/**
 * 删除当前行（至少保留 1 行）
 */
export function deleteTableRow(view: EditorView | null): boolean {
    if (!canRunTableAction(view) || !view) return false;
    const loc = findTableLocation(view.state.selection.$from);
    if (!loc || loc.rowCount <= 1) return false;

    const { doc } = view.state;
    const tableNode = doc.nodeAt(loc.tablePos);
    if (!tableNode) return false;

    const candidateRows = resolveTargetRows(view, loc).filter(
        (r) => r >= 0 && r < tableNode.childCount,
    );
    const targetRows =
        candidateRows.length > 0 ? candidateRows : [loc.rowIndex];

    // 全选所有行 → 删整张表格
    if (targetRows.length >= tableNode.childCount) {
        return deleteCurrentTable(view);
    }

    const rowSet = new Set(targetRows);
    const remainingRows: PmNode[] = [];
    for (let r = 0; r < tableNode.childCount; r++) {
        if (!rowSet.has(r)) {
            remainingRows.push(tableNode.child(r));
        }
    }

    const nextTable = tableNode.type.create(tableNode.attrs, remainingRows);
    const tr = view.state.tr.replaceWith(
        loc.tablePos,
        loc.tablePos + tableNode.nodeSize,
        nextTable,
    );
    view.dispatch(tr);

    const firstRemoved = Math.min(...targetRows);
    const nextRow = Math.min(firstRemoved, remainingRows.length - 1);
    focusCellAt(view, loc.tablePos, Math.max(0, nextRow), loc.colIndex);
    return true;
}

/**
 * 删除当前列（至少保留 1 列）
 */
export function deleteTableColumn(view: EditorView | null): boolean {
    if (!canRunTableAction(view) || !view) return false;
    const loc = findTableLocation(view.state.selection.$from);
    if (!loc || loc.colCount <= 1) return false;

    const { doc } = view.state;
    const tableNode = doc.nodeAt(loc.tablePos);
    if (!tableNode) return false;

    const candidateCols = resolveTargetColumns(view, loc).filter(
        (c) => c >= 0 && c < loc.colCount,
    );
    const targetCols =
        candidateCols.length > 0 ? candidateCols : [loc.colIndex];

    // 全选所有列 → 删整张表格
    if (targetCols.length >= loc.colCount) {
        return deleteCurrentTable(view);
    }

    const colSet = new Set(targetCols);
    const nextRows: PmNode[] = [];
    for (let r = 0; r < tableNode.childCount; r++) {
        const rowNode = tableNode.child(r);
        const cells: PmNode[] = [];
        for (let c = 0; c < rowNode.childCount; c++) {
            if (!colSet.has(c)) {
                cells.push(rowNode.child(c));
            }
        }
        nextRows.push(rowNode.type.create(rowNode.attrs, cells));
    }

    const nextTable = tableNode.type.create(tableNode.attrs, nextRows);
    const tr = view.state.tr.replaceWith(
        loc.tablePos,
        loc.tablePos + tableNode.nodeSize,
        nextTable,
    );
    view.dispatch(tr);

    const firstRemoved = Math.min(...targetCols);
    const remainingColCount = loc.colCount - targetCols.length;
    const nextCol = Math.min(firstRemoved, remainingColCount - 1);
    focusCellAt(view, loc.tablePos, loc.rowIndex, Math.max(0, nextCol));
    return true;
}
/**
 * 移动行（上移 / 下移；表头行索引 0 不参与与普通数据行互移）
 */
export function moveTableRow(
    view: EditorView | null,
    direction: "up" | "down",
): boolean {
    if (!canRunTableAction(view) || !view) return false;
    const loc = findTableLocation(view.state.selection.$from);
    if (!loc) return false;

    const targetRowIndex =
        direction === "up" ? loc.rowIndex - 1 : loc.rowIndex + 1;

    // 保护第 0 行表头：表头不动，且普通行不能上移进第 0 行
    if (loc.rowIndex === 0 || targetRowIndex <= 0 || targetRowIndex >= loc.rowCount) {
        return false;
    }

    const { doc } = view.state;
    const tableNode = doc.nodeAt(loc.tablePos);
    if (!tableNode) return false;

    const rows: PmNode[] = [];
    for (let r = 0; r < tableNode.childCount; r++) {
        rows.push(tableNode.child(r));
    }

    const temp = rows[loc.rowIndex];
    rows[loc.rowIndex] = rows[targetRowIndex];
    rows[targetRowIndex] = temp;

    const nextTable = tableNode.type.create(tableNode.attrs, rows);
    const tr = view.state.tr.replaceWith(
        loc.tablePos,
        loc.tablePos + tableNode.nodeSize,
        nextTable,
    );
    view.dispatch(tr);
    focusCellAt(view, loc.tablePos, targetRowIndex, loc.colIndex);
    return true;
}

/**
 * 移动列（左移 / 右移）
 */
export function moveTableColumn(
    view: EditorView | null,
    direction: "left" | "right",
): boolean {
    if (!canRunTableAction(view) || !view) return false;
    const loc = findTableLocation(view.state.selection.$from);
    if (!loc) return false;

    const targetColIndex =
        direction === "left" ? loc.colIndex - 1 : loc.colIndex + 1;

    if (targetColIndex < 0 || targetColIndex >= loc.colCount) {
        return false;
    }

    const { doc } = view.state;
    const tableNode = doc.nodeAt(loc.tablePos);
    if (!tableNode) return false;

    const nextRows: PmNode[] = [];
    for (let r = 0; r < tableNode.childCount; r++) {
        const rowNode = tableNode.child(r);
        const cells: PmNode[] = [];
        for (let c = 0; c < rowNode.childCount; c++) {
            cells.push(rowNode.child(c));
        }
        const temp = cells[loc.colIndex];
        cells[loc.colIndex] = cells[targetColIndex];
        cells[targetColIndex] = temp;
        nextRows.push(rowNode.type.create(rowNode.attrs, cells));
    }

    const nextTable = tableNode.type.create(tableNode.attrs, nextRows);
    const tr = view.state.tr.replaceWith(
        loc.tablePos,
        loc.tablePos + tableNode.nodeSize,
        nextTable,
    );
    view.dispatch(tr);
    focusCellAt(view, loc.tablePos, loc.rowIndex, targetColIndex);
    return true;
}

/**
 * 删除整张表格
 */
export function deleteCurrentTable(view: EditorView | null): boolean {
    if (!canRunTableAction(view) || !view) return false;
    const loc = findTableLocation(view.state.selection.$from);
    if (!loc) return false;

    const { doc } = view.state;
    const tableNode = doc.nodeAt(loc.tablePos);
    if (!tableNode) return false;

    const from = loc.tablePos;
    const to = Math.min(doc.content.size, loc.tablePos + tableNode.nodeSize);
    let tr = view.state.tr.delete(from, to);

    const safePos = Math.max(0, Math.min(from, tr.doc.content.size));
    try {
        tr = tr.setSelection(TextSelection.near(tr.doc.resolve(safePos)));
    } catch {
        tr = tr.setSelection(Selection.atStart(tr.doc));
    }

    view.dispatch(tr.scrollIntoView());
    view.focus();
    return true;
}

/**
 * 统一动作分发入口（供表格工具栏、右键菜单或外部调用）
 */
export function runTableAction(
    view: EditorView | null,
    actionId: TableActionId,
): boolean {
    switch (actionId) {
        case "alignLeft":
            return setTableColumnAlign(view, "left");
        case "alignCenter":
            return setTableColumnAlign(view, "center");
        case "alignRight":
            return setTableColumnAlign(view, "right");
        case "insertRowAbove":
            return insertTableRow(view, "above");
        case "insertRowBelow":
            return insertTableRow(view, "below");
        case "insertColumnLeft":
            return insertTableColumn(view, "left");
        case "insertColumnRight":
            return insertTableColumn(view, "right");
        case "moveRowUp":
            return moveTableRow(view, "up");
        case "moveRowDown":
            return moveTableRow(view, "down");
        case "moveColumnLeft":
            return moveTableColumn(view, "left");
        case "moveColumnRight":
            return moveTableColumn(view, "right");
        case "deleteColumn":
            return deleteTableColumn(view);
        case "deleteRow":
            return deleteTableRow(view);
        case "deleteTable":
            return deleteCurrentTable(view);
        default:
            return false;
    }
}

/**
 * 多选/单元格粘贴：把矩阵逐格覆盖进当前表格。
 * 只替换目标单元格内容（保留目标 th/td 类型、alignment、colspan/rowspan）；
 * 源多余单元格丢弃。
 */
export function pasteTableMatrixIntoTable(
    view: EditorView | null,
    matrix: TableMatrixData,
): boolean {
    if (!canRunTableAction(view) || !view) return false;
    const loc = findTableLocation(view.state.selection.$from);
    if (!loc) return false;

    const { doc, schema } = view.state;
    const tableNode = doc.nodeAt(loc.tablePos);
    if (!tableNode || !isTableNode(tableNode)) return false;

    let startRow = loc.rowIndex;
    let startCol = loc.colIndex;

    const domSelected = Array.from(
        view.dom.querySelectorAll("td.selectedCell, th.selectedCell"),
    ) as HTMLElement[];
    if (domSelected.length > 0) {
        const tableEl = domSelected[0].closest(
            "table",
        ) as HTMLTableElement | null;
        if (tableEl) {
            const allRows = Array.from(tableEl.rows);
            let minR = Infinity;
            let minC = Infinity;
            for (const el of domSelected) {
                const trEl = el.parentElement as HTMLTableRowElement | null;
                if (!trEl) continue;
                const rIdx = allRows.indexOf(trEl);
                const cIdx = Array.from(trEl.cells).indexOf(
                    el as HTMLTableCellElement,
                );
                if (rIdx >= 0) minR = Math.min(minR, rIdx);
                if (cIdx >= 0) minC = Math.min(minC, cIdx);
            }
            if (Number.isFinite(minR) && Number.isFinite(minC)) {
                startRow = minR;
                startCol = minC;
            }
        }
    }

    const replacements: Array<{
        from: number;
        to: number;
        content: Fragment | PmNode;
    }> = [];

    let srcR = 0;
    let srcC = 0;
    const nextSourceCell = (): TableMatrixCell | null => {
        while (srcR < matrix.rows.length) {
            const row = matrix.rows[srcR];
            if (srcC < row.length) {
                return row[srcC++];
            }
            srcR++;
            srcC = 0;
        }
        return null;
    };

    let currentOffset = loc.tablePos + 1;
    let done = false;
    for (let r = 0; r < tableNode.childCount && !done; r++) {
        const rowNode = tableNode.child(r);
        let cellOffset = currentOffset + 1;
        for (let c = 0; c < rowNode.childCount && !done; c++) {
            const cellNode = rowNode.child(c);
            if (r >= startRow && (r > startRow || c >= startCol)) {
                const src = nextSourceCell();
                if (!src) {
                    done = true;
                    break;
                }
                const contentStart = cellOffset + 1;
                const contentEnd = cellOffset + cellNode.nodeSize - 1;
                if (contentStart < contentEnd) {
                    let content: Fragment | PmNode;
                    if (src.content.size > 0) {
                        content = src.content;
                    } else {
                        const paragraphType = schema.nodes.paragraph;
                        if (!paragraphType) {
                            cellOffset += cellNode.nodeSize;
                            continue;
                        }
                        content =
                            paragraphType.createAndFill() ??
                            paragraphType.create();
                    }
                    replacements.push({
                        from: contentStart,
                        to: contentEnd,
                        content,
                    });
                }
            }
            cellOffset += cellNode.nodeSize;
        }
        currentOffset += rowNode.nodeSize;
    }

    if (replacements.length === 0) return false;

    let tr = view.state.tr;
    replacements.sort((a, b) => b.from - a.from);
    for (const rep of replacements) {
        try {
            tr = tr.replaceWith(rep.from, rep.to, rep.content);
        } catch {
            // 忽略单个失败
        }
    }

    if (tr.docChanged) {
        tr.setMeta("addToHistory", true).scrollIntoView();
        view.dispatch(tr);
    }
    return true;
}

/**
 * 粘贴到表格外：按“不破坏现有块”规则插入新表格。
 * 行首 → 当前顶层块之前；行中/行尾/块内 → 当前顶层块之后。
 * 无表头来源 M1：第一行提升为表头，丢弃对齐。
 */
export function insertTableMatrixAtCursor(
    view: EditorView | null,
    matrix: TableMatrixData,
): boolean {
    if (!view || view.isDestroyed || !view.editable) return false;
    if (matrix.rows.length === 0) return false;

    const schema = view.state.schema;
    const tableType = schema.nodes.table;
    const rowType = schema.nodes.table_row;
    const headerRowType = schema.nodes.table_header_row ?? rowType;
    const cellType = schema.nodes.table_cell;
    const headerCellType = schema.nodes.table_header;
    const paragraphType = schema.nodes.paragraph;
    if (!tableType || !rowType || !cellType || !headerCellType) return false;

    const makeCellNode = (
        cellData: TableMatrixCell | undefined,
        isHeader: boolean,
        preserveAlign: boolean,
    ): PmNode => {
        const type = isHeader ? headerCellType : cellType;
        const alignment =
            preserveAlign && cellData ? cellData.alignment : null;
        const attrs: Record<string, unknown> = {
            colspan: 1,
            rowspan: 1,
            colwidth: null,
            alignment,
        };
        const content =
            cellData && cellData.content.size > 0
                ? cellData.content
                : paragraphType
                    ? (paragraphType.createAndFill() ?? paragraphType.create())
                    : undefined;
        return (
            type.createAndFill(attrs, content) ?? type.create(attrs, content)
        );
    };

    const rowNodes: PmNode[] = matrix.rows.map((row, rIdx) => {
        // 情况 1：有无表头，行 0 都作为表头行（无表头 = M1 提升第一行）
        const isHeaderRow = rIdx === 0;
        const preserveAlign = matrix.hasHeader; // 无表头 M1 丢弃对齐
        const rowNodeType = isHeaderRow ? headerRowType : rowType;
        const cells: PmNode[] = [];
        for (let c = 0; c < matrix.colCount; c++) {
            cells.push(
                makeCellNode(row[c], isHeaderRow, preserveAlign),
            );
        }
        return rowNodeType.create(null, cells);
    });

    const tableNode = tableType.create(null, rowNodes);

    const { state } = view;
    const { doc, selection } = state;
    const $from = selection.$from;
    if ($from.depth < 1) return false;

    const topIndex = Math.max(
        0,
        Math.min($from.index(0), doc.childCount - 1),
    );
    const isLastTopBlock = topIndex === doc.childCount - 1;
    let blockStart = 0;
    for (let i = 0; i < topIndex; i++) {
        blockStart += doc.child(i).nodeSize;
    }
    const currentBlock = doc.child(topIndex);
    const blockEnd = blockStart + currentBlock.nodeSize;
    const hasContentInLine = currentBlock.content.size > 0;
    const isAtLineStart = $from.parentOffset === 0;
    const isEmptyLineAtEnd = !hasContentInLine && isLastTopBlock;

    let insertPos = blockEnd;
    if (isEmptyLineAtEnd) {
        insertPos = blockStart;
    } else if (hasContentInLine && isAtLineStart) {
        insertPos = blockStart;
    }

    let tr = state.tr.insert(insertPos, tableNode);
    try {
        const firstCellPos = Math.min(insertPos + 3, tr.doc.content.size);
        tr = tr.setSelection(
            TextSelection.near(tr.doc.resolve(firstCellPos)),
        );
    } catch {
        // ignore
    }
    tr.setMeta("addToHistory", true).scrollIntoView();
    view.dispatch(tr);
    return true;
}