import React from "react";
import { X } from "lucide-react";

const inputBaseClass =
  "w-full h-11 bg-white border border-stone-200 rounded-xl px-4 outline-none transition-all font-bold text-stone-900 placeholder:text-stone-300 placeholder:font-medium focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10";

export function AdminFormShell({
  title,
  subtitle,
  onClose,
  children,
  error,
  saving,
  onCancel,
  onSubmit,
  submitLabel = "ذخیره",
  maxWidthClassName = "max-w-3xl",
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  error?: string | null;
  saving?: boolean;
  onCancel: () => void;
  onSubmit: () => void;
  submitLabel?: string;
  maxWidthClassName?: string;
}) {
  return (
    <div className="animate-in fade-in slide-in-from-left-4 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-2xl font-black text-stone-800 tracking-tight">
            {title}
          </h3>
          {subtitle ? (
            <p className="text-stone-400 text-sm mt-1.5 leading-relaxed">
              {subtitle}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2.5 text-stone-400 hover:text-stone-700 rounded-xl hover:bg-stone-100 transition-colors shrink-0"
          title="بستن"
        >
          <X size={18} />
        </button>
      </div>

      <div
        className={`${maxWidthClassName} rounded-2xl border border-stone-200/80 bg-gradient-to-b from-white to-stone-50/60 shadow-sm shadow-stone-100/80 overflow-visible`}
      >
        <div className="p-6 md:p-8 space-y-6 overflow-visible">{children}</div>

        {error ? (
          <div className="px-6 md:px-8 pb-2">
            <p className="text-sm text-rose-700 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
              {error}
            </p>
          </div>
        ) : null}

        <div className="flex justify-end gap-3 px-6 md:px-8 py-4 bg-stone-50/80 border-t border-stone-100 rounded-b-2xl">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl font-bold text-sm text-stone-600 hover:bg-white hover:border-stone-200 border border-transparent transition-colors disabled:opacity-60"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={saving}
            className="px-7 py-2.5 bg-amber-600 text-white rounded-xl font-bold text-sm shadow-md shadow-amber-200/70 hover:bg-amber-700 transition-all disabled:opacity-60"
          >
            {saving ? "در حال ذخیره..." : submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminFormGrid({
  children,
  cols = 2,
}: {
  children: React.ReactNode;
  cols?: 1 | 2;
}) {
  return (
    <div
      className={`grid grid-cols-1 gap-x-6 gap-y-5 ${
        cols === 2 ? "md:grid-cols-2" : ""
      }`}
    >
      {children}
    </div>
  );
}

export function AdminFormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  min,
  max,
  maxLength,
  dir,
  mono = false,
  className = "",
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  min?: number;
  max?: number;
  maxLength?: number;
  dir?: "ltr" | "rtl";
  mono?: boolean;
  className?: string;
  hint?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label className="block text-xs font-bold text-stone-500 mr-0.5">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        min={min}
        max={max}
        maxLength={maxLength}
        dir={dir}
        inputMode={
          type === "number" || mono ? "decimal" : undefined
        }
        className={`${inputBaseClass} ${mono ? "font-mono text-left" : ""}`}
      />
      {hint ? (
        <p className="text-[11px] text-stone-400 px-0.5">{hint}</p>
      ) : null}
    </div>
  );
}

export function AdminFormSelectField({
  label,
  children,
  className = "",
  hint,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
  hint?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label className="block text-xs font-bold text-stone-500 mr-0.5">
        {label}
      </label>
      {children}
      {hint ? (
        <p className="text-[11px] text-stone-400 px-0.5">{hint}</p>
      ) : null}
    </div>
  );
}

export const adminFormControlClass = inputBaseClass;
