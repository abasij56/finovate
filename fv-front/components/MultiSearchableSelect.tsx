import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import {
  SEARCHABLE_SELECT_THRESHOLD,
  SearchableSelectOption,
} from "./SearchableSelect";

export interface MultiSearchableSelectProps {
  values: string[];
  onChange: (values: string[]) => void;
  options: SearchableSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  /** Show removable badges under the dropdown */
  showBadges?: boolean;
}

const DROPDOWN_MAX_HEIGHT = 224;
const DROPDOWN_GAP = 4;

export const MultiSearchableSelect: React.FC<MultiSearchableSelectProps> = ({
  values,
  onChange,
  options,
  placeholder = "انتخاب کنید",
  disabled = false,
  id,
  className = "",
  showBadges = true,
}) => {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const showSearch = options.length > SEARCHABLE_SELECT_THRESHOLD;
  const selectedSet = useMemo(() => new Set(values), [values]);

  const selectedOptions = useMemo(
    () => options.filter((o) => selectedSet.has(o.value)),
    [options, selectedSet],
  );

  const filteredOptions = useMemo(() => {
    if (!showSearch) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query, showSearch]);

  const triggerLabel = useMemo(() => {
    if (selectedOptions.length === 0) return placeholder;
    if (selectedOptions.length === 1) return selectedOptions[0].label;
    return `${selectedOptions.length} مورد انتخاب شده`;
  }, [placeholder, selectedOptions]);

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

  const toggleValue = (value: string) => {
    if (selectedSet.has(value)) {
      onChange(values.filter((v) => v !== value));
    } else {
      onChange([...values, value]);
    }
  };

  const removeValue = (value: string) => {
    onChange(values.filter((v) => v !== value));
  };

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
            aria-multiselectable
            className="overflow-y-auto py-1 flex-1 min-h-0 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:bg-stone-200 [&::-webkit-scrollbar-thumb]:rounded-full"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-4 text-center text-sm text-stone-400">
                موردی یافت نشد
              </li>
            ) : (
              filteredOptions.map((option) => {
                const selected = selectedSet.has(option.value);
                return (
                  <li key={option.value}>
                    <button
                      type="button"
                      onClick={() => toggleValue(option.value)}
                      className={`w-full text-right px-3 py-2.5 text-sm transition-colors hover:bg-amber-50 flex items-center justify-between gap-2 ${
                        selected
                          ? "bg-amber-50 text-amber-800 font-semibold"
                          : "text-stone-800"
                      }`}
                    >
                      <span className="truncate">{option.label}</span>
                      {selected ? (
                        <Check size={14} className="shrink-0 text-amber-600" />
                      ) : null}
                    </button>
                  </li>
                );
              })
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
        id={controlId}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full h-9 bg-stone-50 border border-stone-200 rounded-lg px-3 text-sm font-medium transition-all focus-visible:ring-2 focus-visible:ring-amber-500/30 focus-visible:border-amber-500 flex items-center justify-between gap-2 text-right disabled:opacity-60 disabled:cursor-not-allowed"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span
          className={
            selectedOptions.length > 0 ? "text-stone-900" : "text-stone-400"
          }
        >
          {triggerLabel}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-stone-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {showBadges && selectedOptions.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selectedOptions.map((opt) => (
            <span
              key={opt.value}
              className="inline-flex items-center gap-1 max-w-full rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 px-2.5 py-1 text-[11px] font-medium"
            >
              <span className="truncate">{opt.label}</span>
              <button
                type="button"
                onClick={() => removeValue(opt.value)}
                className="shrink-0 rounded-full p-0.5 hover:bg-amber-100 text-amber-700"
                aria-label={`حذف ${opt.label}`}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      {menu}
    </div>
  );
};

export default MultiSearchableSelect;
