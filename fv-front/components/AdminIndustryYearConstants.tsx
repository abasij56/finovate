import React, { useCallback, useEffect, useState } from "react";
import { Layers, Plus } from "lucide-react";
import { industryYearConstantsApi } from "../lib/api/industry-year-constants.api";
import {
  IndustryYearConstant,
  DEFAULT_INDUSTRY_TAX_RATE,
  DEFAULT_LOAN_RATE,
} from "../lib/api/industry-year-constants.types";
import { industriesApi } from "../lib/api/industries.api";
import { Industry } from "../lib/api/industries.types";
import { fiscalYearsApi } from "../lib/api/fiscal-years.api";
import { FiscalYear } from "../lib/api/fiscal-years.types";
import { ApiError } from "../lib/api/types";
import { toPersianDigits } from "../types";
import { SearchableSelect } from "./SearchableSelect";
import AdminDataTable, {
  ADMIN_PAGE_SIZE,
  AdminDeleteButton,
  AdminEditButton,
  AdminSortOrder,
  AdminTableColumn,
} from "./AdminDataTable";
import {
  AdminFormField,
  AdminFormGrid,
  AdminFormSelectField,
  AdminFormShell,
} from "./AdminForm";

type SortField =
  | "industryName"
  | "shamsiYear"
  | "evSale"
  | "evOpProfit"
  | "inflationRate"
  | "leveredBeta"
  | "industryDe"
  | "industryTaxRate"
  | "capitalGainPct"
  | "loanRate"
  | "createdAt";
type ViewMode = "list" | "form";

interface FormState {
  industryId: string;
  fiscalYearId: string;
  evSale: string;
  evOpProfit: string;
  inflationRate: string;
  leveredBeta: string;
  industryDe: string;
  industryTaxRate: string;
  capitalGainPct: string;
  loanRate: string;
}

const emptyForm = (): FormState => ({
  industryId: "",
  fiscalYearId: "",
  evSale: "",
  evOpProfit: "",
  inflationRate: "",
  leveredBeta: "",
  industryDe: "",
  industryTaxRate: String(DEFAULT_INDUSTRY_TAX_RATE),
  capitalGainPct: "",
  loanRate: String(DEFAULT_LOAN_RATE),
});

const conflictMessages: Record<string, string> = {
  "Constants for this industry and year already exist":
    "برای این صنعت و سال قبلاً مقدار ثبت شده است.",
  "Industry not found": "صنعت انتخاب‌شده یافت نشد.",
  "Fiscal year not found": "سال انتخاب‌شده یافت نشد.",
};

const formatRatio = (n: number) =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  }).format(n);

const formatPercent = (n: number) =>
  `${toPersianDigits(
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(n),
  )}٪`;

const AdminIndustryYearConstants: React.FC = () => {
  const [items, setItems] = useState<IndustryYearConstant[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [fiscalYears, setFiscalYears] = useState<FiscalYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterIndustryId, setFilterIndustryId] = useState("");
  const [filterFiscalYearId, setFilterFiscalYearId] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("shamsiYear");
  const [sortOrder, setSortOrder] = useState<AdminSortOrder>("desc");

  const loadLookups = useCallback(async () => {
    const [industriesRes, yearsRes] = await Promise.all([
      industriesApi.list({ limit: 100, sortBy: "name", sortOrder: "asc" }),
      fiscalYearsApi.list({ limit: 100, sortBy: "shamsiYear", sortOrder: "desc" }),
    ]);
    setIndustries(industriesRes.items);
    setFiscalYears(yearsRes.items);
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await industryYearConstantsApi.list({
        search: search.trim() || undefined,
        industryId: filterIndustryId || undefined,
        fiscalYearId: filterFiscalYearId || undefined,
        sortBy,
        sortOrder,
        page,
        limit: ADMIN_PAGE_SIZE,
      });
      setItems(result.items);
      setTotal(result.total);
      setTotalPages(Math.max(result.totalPages, 1));
      if (result.totalPages > 0 && page > result.totalPages) {
        setPage(result.totalPages);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در بارگذاری مقادیر ثابت",
      );
      setItems([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [search, filterIndustryId, filterFiscalYearId, sortBy, sortOrder, page]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    setPage(1);
  }, [search, filterIndustryId, filterFiscalYearId, sortBy, sortOrder]);

  const industryOptions = industries.map((i) => ({
    value: i.id,
    label: i.name,
  }));
  const fiscalYearOptions = fiscalYears.map((y) => ({
    value: y.id,
    label: `${y.title} (${toPersianDigits(y.shamsiYear)})`,
  }));
  const fiscalYearFilterOptions = fiscalYears.map((y) => ({
    value: y.id,
    label: toPersianDigits(y.shamsiYear),
  }));

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setViewMode("form");
  };

  const openEdit = (item: IndustryYearConstant) => {
    setEditingId(item.id);
    setForm({
      industryId: item.industryId,
      fiscalYearId: item.fiscalYearId,
      evSale: String(item.evSale),
      evOpProfit: String(item.evOpProfit),
      inflationRate: String(item.inflationRate),
      leveredBeta: String(item.leveredBeta),
      industryDe: String(item.industryDe),
      industryTaxRate: String(item.industryTaxRate),
      capitalGainPct: String(item.capitalGainPct),
      loanRate: String(item.loanRate),
    });
    setFormError(null);
    setViewMode("form");
  };

  const cancelForm = () => {
    setViewMode("list");
    setEditingId(null);
    setFormError(null);
  };

  const handleSave = async () => {
    if (!form.industryId) {
      setFormError("صنعت را انتخاب کنید.");
      return;
    }
    if (!form.fiscalYearId) {
      setFormError("سال را انتخاب کنید.");
      return;
    }

    const evSale = parseFloat(form.evSale.replace(/,/g, ""));
    const evOpProfit = parseFloat(form.evOpProfit.replace(/,/g, ""));
    const inflationRate = parseFloat(form.inflationRate.replace(/,/g, ""));
    const leveredBeta = parseFloat(form.leveredBeta.replace(/,/g, ""));
    const industryDe = parseFloat(form.industryDe.replace(/,/g, ""));
    const industryTaxRate = parseFloat(form.industryTaxRate.replace(/,/g, ""));
    const capitalGainPct = parseFloat(form.capitalGainPct.replace(/,/g, ""));
    const loanRate = parseFloat(form.loanRate.replace(/,/g, ""));

    if (Number.isNaN(evSale) || evSale < 0) {
      setFormError("مقدار EV/SALE معتبر نیست.");
      return;
    }
    if (Number.isNaN(evOpProfit) || evOpProfit < 0) {
      setFormError("مقدار EV/OpProfit معتبر نیست.");
      return;
    }
    if (Number.isNaN(inflationRate) || inflationRate < 0 || inflationRate > 100) {
      setFormError("تورم باید بین ۰ تا ۱۰۰ درصد باشد.");
      return;
    }
    if (Number.isNaN(leveredBeta) || leveredBeta < 0) {
      setFormError("مقدار Levered Beta معتبر نیست.");
      return;
    }
    if (Number.isNaN(industryDe) || industryDe < 0) {
      setFormError("مقدار Industry D/E (درصد) معتبر نیست.");
      return;
    }
    if (
      Number.isNaN(industryTaxRate) ||
      industryTaxRate < 0 ||
      industryTaxRate > 100
    ) {
      setFormError("نرخ مالیات صنعت باید بین ۰ تا ۱۰۰ درصد باشد.");
      return;
    }
    if (
      Number.isNaN(capitalGainPct) ||
      capitalGainPct < 0 ||
      capitalGainPct > 100
    ) {
      setFormError("Capital Gain % باید بین ۰ تا ۱۰۰ درصد باشد.");
      return;
    }
    if (Number.isNaN(loanRate) || loanRate < 0 || loanRate > 100) {
      setFormError("Loan Rate باید بین ۰ تا ۱۰۰ درصد باشد.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        industryId: form.industryId,
        fiscalYearId: form.fiscalYearId,
        evSale,
        evOpProfit,
        inflationRate,
        leveredBeta,
        industryDe,
        industryTaxRate,
        capitalGainPct,
        loanRate,
      };
      if (editingId) {
        await industryYearConstantsApi.update(editingId, payload);
      } else {
        await industryYearConstantsApi.create(payload);
      }
      setViewMode("list");
      setEditingId(null);
      await loadItems();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? conflictMessages[err.message] ?? err.message
          : "خطا در ذخیره",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: IndustryYearConstant) => {
    if (
      !confirm(
        `مقادیر «${item.industryName}» — ${toPersianDigits(item.shamsiYear)} حذف شود؟`,
      )
    ) {
      return;
    }
    try {
      await industryYearConstantsApi.remove(item.id);
      await loadItems();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "خطا در حذف");
    }
  };

  const toggleSort = (field: string) => {
    const next = field as SortField;
    if (sortBy === next) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(next);
      setSortOrder(next === "industryName" ? "asc" : "desc");
    }
  };

  const defaultFiltersActive =
    !search && !filterIndustryId && !filterFiscalYearId;
  const defaultSortActive =
    sortBy === "shamsiYear" && sortOrder === "desc";

  const columns: AdminTableColumn<IndustryYearConstant>[] = [
    {
      id: "industryName",
      header: "صنعت",
      sortable: true,
      className: "font-bold text-stone-800 whitespace-nowrap",
      cell: (item) => item.industryName,
    },
    {
      id: "shamsiYear",
      header: "سال",
      sortable: true,
      className: "font-mono text-stone-700",
      cell: (item) => toPersianDigits(item.shamsiYear),
    },
    {
      id: "evSale",
      header: "EV/SALE",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-600",
      cell: (item) => formatRatio(item.evSale),
    },
    {
      id: "evOpProfit",
      header: "EV/OpProfit",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-600",
      cell: (item) => formatRatio(item.evOpProfit),
    },
    {
      id: "inflationRate",
      header: "تورم (٪)",
      sortable: true,
      className: "font-mono text-stone-600",
      cell: (item) => formatPercent(item.inflationRate),
    },
    {
      id: "leveredBeta",
      header: "Levered Beta",
      sortable: true,
      align: "left",
      className: "font-mono text-stone-600",
      cell: (item) => formatRatio(item.leveredBeta),
    },
    {
      id: "industryDe",
      header: "Industry D/E",
      sortable: true,
      className: "font-mono text-stone-600",
      cell: (item) => formatPercent(item.industryDe),
    },
    {
      id: "industryTaxRate",
      header: "Tax Rate",
      sortable: true,
      className: "font-mono text-stone-600",
      cell: (item) => formatPercent(item.industryTaxRate),
    },
    {
      id: "capitalGainPct",
      header: "Capital Gain %",
      sortable: true,
      className: "font-mono text-stone-600",
      cell: (item) => formatPercent(item.capitalGainPct),
    },
    {
      id: "loanRate",
      header: "Loan Rate",
      sortable: true,
      className: "font-mono text-stone-600",
      cell: (item) => formatPercent(item.loanRate),
    },
  ];

  if (viewMode === "form") {
    return (
      <AdminFormShell
        title={editingId ? "ویرایش مقادیر ثابت" : "ایجاد مقادیر ثابت"}
        subtitle="ترکیب صنعت و سال باید یکتا باشد"
        onClose={cancelForm}
        onCancel={cancelForm}
        onSubmit={() => void handleSave()}
        saving={saving}
        error={formError}
        maxWidthClassName="max-w-4xl"
      >
        <AdminFormGrid>
          <AdminFormSelectField label="صنعت">
            <SearchableSelect
              value={form.industryId}
              onChange={(v) => setForm((p) => ({ ...p, industryId: v }))}
              options={industryOptions}
              placeholder="انتخاب صنعت"
              variant="form"
            />
          </AdminFormSelectField>
          <AdminFormSelectField label="سال">
            <SearchableSelect
              value={form.fiscalYearId}
              onChange={(v) => setForm((p) => ({ ...p, fiscalYearId: v }))}
              options={fiscalYearOptions}
              placeholder="انتخاب سال"
              variant="form"
            />
          </AdminFormSelectField>
          <AdminFormField
            label="EV/SALE"
            value={form.evSale}
            onChange={(v) => setForm((p) => ({ ...p, evSale: v }))}
            placeholder="0.8"
            mono
            dir="ltr"
          />
          <AdminFormField
            label="EV/OpProfit"
            value={form.evOpProfit}
            onChange={(v) => setForm((p) => ({ ...p, evOpProfit: v }))}
            placeholder="9.1"
            mono
            dir="ltr"
          />
          <AdminFormField
            label="تورم (٪)"
            value={form.inflationRate}
            onChange={(v) => setForm((p) => ({ ...p, inflationRate: v }))}
            placeholder="45"
            mono
            dir="ltr"
          />
          <AdminFormField
            label="Levered Beta"
            value={form.leveredBeta}
            onChange={(v) => setForm((p) => ({ ...p, leveredBeta: v }))}
            placeholder="1.2"
            mono
            dir="ltr"
          />
          <AdminFormField
            label="Industry D/E (٪)"
            value={form.industryDe}
            onChange={(v) => setForm((p) => ({ ...p, industryDe: v }))}
            placeholder="85"
            mono
            dir="ltr"
          />
          <AdminFormField
            label="Industry Tax Rate (٪)"
            value={form.industryTaxRate}
            onChange={(v) => setForm((p) => ({ ...p, industryTaxRate: v }))}
            placeholder="22.5"
            mono
            dir="ltr"
          />
          <AdminFormField
            label="Capital Gain % (٪)"
            value={form.capitalGainPct}
            onChange={(v) => setForm((p) => ({ ...p, capitalGainPct: v }))}
            placeholder="43.9"
            mono
            dir="ltr"
          />
          <AdminFormField
            label="Loan Rate (٪)"
            value={form.loanRate}
            onChange={(v) => setForm((p) => ({ ...p, loanRate: v }))}
            placeholder="30"
            mono
            dir="ltr"
          />
        </AdminFormGrid>
      </AdminFormShell>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-left-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 pb-4 border-b border-stone-100">
        <div>
          <h3 className="text-2xl font-black text-stone-800 tracking-tight flex items-center gap-2">
            <Layers size={24} className="text-amber-600" />
            مقادیر ثابت سال و صنعت
          </h3>
          <p className="text-stone-400 text-sm mt-1">
            پارامترهای مالی ثابت به تفکیک صنعت و سال
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-amber-100 flex items-center gap-2 hover:bg-amber-700 transition-all shrink-0"
        >
          <Plus size={16} />
          ایجاد رکورد
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <FilterField
          id="constants-search"
          label="جستجو"
          className="w-48"
        >
          <input
            id="constants-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="نام صنعت یا سال..."
            className="w-full h-9 bg-stone-50 border border-stone-200 rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
        </FilterField>
        <FilterField id="constants-industry" label="صنعت" className="w-44">
          <SearchableSelect
            id="constants-industry"
            value={filterIndustryId}
            onChange={setFilterIndustryId}
            options={industryOptions}
            variant="filter"
            emptyLabel="همه"
            placeholder="همه"
          />
        </FilterField>
        <FilterField id="constants-year" label="سال" className="w-44">
          <SearchableSelect
            id="constants-year"
            value={filterFiscalYearId}
            onChange={setFilterFiscalYearId}
            options={fiscalYearFilterOptions}
            variant="filter"
            emptyLabel="همه"
            placeholder="همه"
          />
        </FilterField>
        {(!defaultFiltersActive || !defaultSortActive) && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFilterIndustryId("");
              setFilterFiscalYearId("");
              setSortBy("shamsiYear");
              setSortOrder("desc");
            }}
            className="text-xs font-bold text-stone-500 hover:text-amber-600 h-9 flex items-center"
          >
            پاک کردن فیلتر
          </button>
        )}
      </div>

      <AdminDataTable
        columns={columns}
        rows={items}
        rowKey={(item) => item.id}
        loading={loading}
        error={error}
        emptyTitle={
          defaultFiltersActive
            ? "هنوز رکوردی ثبت نشده است."
            : "رکوردی با این فیلتر یافت نشد."
        }
        emptyAction={
          defaultFiltersActive ? (
            <button
              type="button"
              onClick={openCreate}
              className="text-amber-600 font-bold text-sm hover:underline"
            >
              اولین رکورد را اضافه کنید
            </button>
          ) : undefined
        }
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={toggleSort}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        minWidthClassName="min-w-[1180px]"
        actions={(item) => (
          <>
            <AdminEditButton onClick={() => openEdit(item)} />
            <AdminDeleteButton onClick={() => void handleDelete(item)} />
          </>
        )}
      />
    </div>
  );
};

const FilterField = ({
  id,
  label,
  className = "",
  children,
}: {
  id: string;
  label: string;
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={`flex flex-col gap-2 ${className}`}>
    <label htmlFor={id} className="text-xs font-semibold text-stone-500">
      {label}
    </label>
    {children}
  </div>
);

export default AdminIndustryYearConstants;
