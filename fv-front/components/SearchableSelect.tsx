import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search } from "lucide-react";

/** بیش از این تعداد، فیلد جستجو نمایش داده می‌شود */
export const SEARCHABLE_SELECT_THRESHOLD = 5;

export interface SearchableSelectOption {
  value: string;
  label: string;
}

export type SearchableSelectVariant = "form" | "filter" | "inline";

export interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder?: string;
  allowEmpty?: boolean;
  emptyLabel?: string;
  disabled?: boolean;
  id?: string;
  variant?: SearchableSelectVariant;
  className?: string;
}

const variantTriggerClass: Record<SearchableSelectVariant, string> = {
  form: "w-full h-11 bg-stone-50 border-2 border-stone-100 rounded-2xl px-5 text-sm font-bold text-stone-900 transition-all focus-visible:ring-4 focus-visible:ring-amber-500/10 focus-visible:border-amber-500",
  filter:
    "w-full h-9 bg-stone-50 border border-stone-200 rounded-lg px-3 text-sm font-medium text-stone-900 transition-all focus-visible:ring-2 focus-visible:ring-amber-500/30 focus-visible:border-amber-500",
  inline:
    "w-full min-w-48 h-9 bg-white border border-slate-200 rounded-xl px-4 text-sm font-medium text-slate-700 transition-all focus-visible:ring-2 focus-visible:ring-blue-500",
};

const variantSelectedTextClass: Record<SearchableSelectVariant, string> = {
  form: "text-stone-900",
  filter: "text-stone-900",
  inline: "text-slate-700",
};

const variantPlaceholderTextClass: Record<SearchableSelectVariant, string> = {
  form: "text-stone-400",
  filter: "text-stone-400",
  inline: "text-slate-400",
};

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = "انتخاب کنید",
  allowEmpty = true,
  emptyLabel,
  disabled = false,
  id,
  variant = "form",
  className = "",
}) => {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const emptyText = emptyLabel ?? placeholder;
  const showSearch = options.length > SEARCHABLE_SELECT_THRESHOLD;

  const selectedLabel = useMemo(() => {
    if (!value) return null;
    return options.find((o) => o.value === value)?.label ?? null;
  }, [options, value]);

  return (
    <SearchableSelectCombobox
      id={controlId}
      value={value}
      onChange={onChange}
      options={options}
      placeholder={placeholder}
      allowEmpty={allowEmpty}
      emptyLabel={emptyText}
      disabled={disabled}
      variant={variant}
      className={className}
      selectedLabel={selectedLabel}
      showSearch={showSearch}
    />
  );
};

interface ComboboxProps extends SearchableSelectProps {
  selectedLabel: string | null;
  showSearch: boolean;
}

const DROPDOWN_MAX_HEIGHT = 224; // max-h-56
const DROPDOWN_GAP = 4;

const SearchableSelectCombobox: React.FC<ComboboxProps> = ({
  id,
  value,
  onChange,
  options,
  placeholder,
  allowEmpty = true,
  emptyLabel,
  disabled = false,
  variant = "form",
  className = "",
  selectedLabel,
  showSearch,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const emptyText = emptyLabel ?? placeholder ?? "انتخاب کنید";

  const filteredOptions = useMemo(() => {
    if (!showSearch) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query, showSearch]);

  const updateMenuPosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - DROPDOWN_GAP;
    const spaceAbove = rect.top - DROPDOWN_GAP;
    const openUpward =
      spaceBelow < Math.min(DROPDOWN_MAX_HEIGHT, 160) && spaceAbove > spaceBelow;
    const maxHeight = Math.min(
      DROPDOWN_MAX_HEIGHT,
      Math.max(120, openUpward ? spaceAbove : spaceBelow),
    );

    setMenuStyle({
      position: "fixed",
      left: rect.left,
      width: rect.width,
      zIndex: 80,
      maxHeight,
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + DROPDOWN_GAP }
        : { top: rect.bottom + DROPDOWN_GAP }),
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
  }, [open, filteredOptions.length, showSearch]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
      setQuery("");
    };

    const handleReposition = () => updateMenuPosition();

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open]);

  useEffect(() => {
    if (open && showSearch) {
      requestAnimationFrame(() => searchRef.current?.focus());
    }
  }, [open, showSearch]);

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    setQuery("");
  };

  const displayValue = selectedLabel ?? emptyText;

  const menu = open
    ? createPortal(
        <div
          ref={menuRef}
          style={menuStyle}
          className="rounded-xl border border-stone-200 bg-white shadow-lg overflow-hidden flex flex-col"
        >
          {showSearch && (
            <div className="p-2 border-b border-stone-100 shrink-0">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none"
                />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="جستجو..."
                  className="w-full h-9 rounded-lg bg-stone-50 border border-stone-200 pr-9 pl-3 text-sm outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                />
              </div>
            </div>
          )}

          <ul
            role="listbox"
            className="overflow-y-auto py-1 flex-1 min-h-0 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:bg-stone-200 [&::-webkit-scrollbar-thumb]:rounded-full"
          >
            {allowEmpty && (
              <li>
                <button
                  type="button"
                  onClick={() => handleSelect("")}
                  className={`w-full text-right px-3 py-2.5 text-sm transition-colors hover:bg-amber-50 ${
                    !value
                      ? "bg-amber-50 text-amber-700 font-bold"
                      : "text-stone-600"
                  }`}
                >
                  {emptyText}
                </button>
              </li>
            )}
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-4 text-center text-sm text-stone-400">
                موردی یافت نشد
              </li>
            ) : (
              filteredOptions.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    onClick={() => handleSelect(option.value)}
                    className={`w-full text-right px-3 py-2.5 text-sm transition-colors hover:bg-amber-50 ${
                      value === option.value
                        ? "bg-amber-50 text-amber-700 font-bold"
                        : "text-stone-800"
                    }`}
                  >
                    {option.label}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>,
        document.body,
      )
    : null;

  return (
    <div ref={containerRef} className={`relative ${className}`.trim()}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`${variantTriggerClass[variant]} flex items-center justify-between gap-2 text-right disabled:opacity-60 disabled:cursor-not-allowed`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span
          className={
            selectedLabel
              ? variantSelectedTextClass[variant]
              : variantPlaceholderTextClass[variant]
          }
        >
          {displayValue}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-stone-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {menu}
    </div>
  );
};

export interface SearchableSelectFieldProps extends SearchableSelectProps {
  label: string;
  labelClassName?: string;
}

export const SearchableSelectField: React.FC<SearchableSelectFieldProps> = ({
  label,
  labelClassName = "text-xs font-black text-stone-500 mr-1 uppercase tracking-wider",
  id,
  ...props
}) => {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className="space-y-2">
      <label htmlFor={fieldId} className={labelClassName}>
        {label}
      </label>
      <SearchableSelect id={fieldId} {...props} />
    </div>
  );
};

export default SearchableSelect;
