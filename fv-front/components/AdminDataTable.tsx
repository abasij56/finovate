import React from "react";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
} from "lucide-react";
import { toPersianDigits } from "../types";

export const ADMIN_PAGE_SIZE = 25;

export type AdminSortOrder = "asc" | "desc";

export interface AdminTableColumn<T> {
  id: string;
  header: string;
  sortable?: boolean;
  /** Field passed to onSort; defaults to id */
  sortKey?: string;
  align?: "right" | "left" | "center";
  className?: string;
  headerClassName?: string;
  cell: (row: T) => React.ReactNode;
}

export interface AdminDataTableProps<T> {
  columns: AdminTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  emptyTitle?: string;
  emptyAction?: React.ReactNode;
  sortBy?: string;
  sortOrder?: AdminSortOrder;
  onSort?: (sortKey: string) => void;
  page: number;
  totalPages: number;
  total: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  actions?: (row: T) => React.ReactNode;
  minWidthClassName?: string;
}

const alignClass = {
  right: "text-right",
  left: "text-left",
  center: "text-center",
} as const;

export function AdminEditButton({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-8 h-8 flex items-center justify-center rounded-lg bg-stone-100/80 text-stone-500 hover:bg-amber-600 hover:text-white transition-all"
      title="ویرایش"
    >
      <Pencil size={14} />
    </button>
  );
}

export function AdminDeleteButton({
  onClick,
  disabled = false,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-8 h-8 flex items-center justify-center rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-600 hover:text-white transition-all disabled:opacity-40 disabled:pointer-events-none"
      title="حذف"
    >
      <Trash2 size={14} />
    </button>
  );
}

function AdminDataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error = null,
  emptyTitle = "موردی یافت نشد.",
  emptyAction,
  sortBy,
  sortOrder = "asc",
  onSort,
  page,
  totalPages,
  total,
  pageSize = ADMIN_PAGE_SIZE,
  onPageChange,
  actions,
  minWidthClassName = "min-w-[640px]",
}: AdminDataTableProps<T>) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  if (error) {
    return (
      <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
        {error}
      </p>
    );
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-stone-200/80 bg-white py-20 text-center shadow-sm shadow-stone-100/60">
        <p className="text-stone-500 text-sm font-medium">در حال بارگذاری...</p>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="py-20 text-center bg-gradient-to-b from-stone-50 to-white rounded-2xl border border-dashed border-stone-200">
        <p className="text-stone-400 font-bold mb-4">{emptyTitle}</p>
        {emptyAction}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm shadow-stone-100/80">
        <div className="overflow-x-auto">
          <table className={`w-full text-right ${minWidthClassName}`}>
            <thead>
              <tr className="bg-gradient-to-l from-stone-50 via-stone-50/90 to-amber-50/40 border-b border-stone-200/70">
                <th className="py-3.5 pr-4 pl-2 w-14 text-center text-[11px] font-black text-stone-400 tracking-wide">
                  ردیف
                </th>
                {columns.map((col) => {
                  const key = col.sortKey ?? col.id;
                  const active = sortBy === key;
                  const align = col.align ?? "right";
                  return (
                    <th
                      key={col.id}
                      className={`py-3.5 px-3 text-[11px] font-black tracking-wide ${alignClass[align]} ${col.headerClassName ?? ""}`}
                    >
                      {col.sortable && onSort ? (
                        <button
                          type="button"
                          onClick={() => onSort(key)}
                          className={`inline-flex items-center gap-1.5 transition-colors ${
                            active
                              ? "text-amber-700"
                              : "text-stone-500 hover:text-stone-800"
                          } ${align === "left" ? "flex-row-reverse" : ""}`}
                        >
                          <span>{col.header}</span>
                          <ArrowUpDown
                            size={12}
                            className={active ? "opacity-100" : "opacity-35"}
                          />
                          {active && (
                            <span className="text-[10px] font-bold text-amber-600/80 normal-case">
                              {sortOrder === "asc" ? "↑" : "↓"}
                            </span>
                          )}
                        </button>
                      ) : (
                        <span className="text-stone-500">{col.header}</span>
                      )}
                    </th>
                  );
                })}
                {actions ? (
                  <th className="py-3.5 pl-4 pr-2 text-center text-[11px] font-black text-stone-500 tracking-wide w-28">
                    عملیات
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const rowNumber = (page - 1) * pageSize + index + 1;
                return (
                  <tr
                    key={rowKey(row)}
                    className="border-b border-stone-100 last:border-b-0 hover:bg-amber-50/30 transition-colors"
                  >
                    <td className="py-3 pr-4 pl-2 text-center">
                      <span className="inline-flex min-w-[1.75rem] justify-center text-xs font-bold text-stone-400 tabular-nums">
                        {toPersianDigits(rowNumber)}
                      </span>
                    </td>
                    {columns.map((col) => {
                      const align = col.align ?? "right";
                      return (
                        <td
                          key={col.id}
                          className={`py-3 px-3 text-sm ${alignClass[align]} ${col.className ?? ""}`}
                        >
                          {col.cell(row)}
                        </td>
                      );
                    })}
                    {actions ? (
                      <td className="py-3 pl-4 pr-2">
                        <div className="flex justify-center gap-1.5">
                          {actions(row)}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-1">
        <p className="text-xs text-stone-500 font-medium">
          نمایش {toPersianDigits(from)} تا {toPersianDigits(to)} از{" "}
          {toPersianDigits(total)} مورد
          <span className="text-stone-400">
            {" "}
            (هر صفحه {toPersianDigits(pageSize)})
          </span>
        </p>
        <div className="flex items-center gap-1.5 self-end sm:self-auto">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 hover:border-amber-300 hover:text-amber-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            title="صفحه قبل"
          >
            <ChevronRight size={16} />
          </button>
          <span className="min-w-[5.5rem] text-center text-xs font-bold text-stone-600 tabular-nums px-2">
            {toPersianDigits(page)} / {toPersianDigits(Math.max(totalPages, 1))}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 hover:border-amber-300 hover:text-amber-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            title="صفحه بعد"
          >
            <ChevronLeft size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminDataTable;
