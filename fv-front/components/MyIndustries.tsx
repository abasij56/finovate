import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Factory, Plus, Trash2, X } from "lucide-react";
import { usersApi } from "../lib/api/users.api";
import { industriesApi } from "../lib/api/industries.api";
import { ApiError, MyIndustryItem } from "../lib/api/types";
import { useAuth } from "../context/AuthContext";
import { toPersianDigits } from "../types";
import { SearchableSelect } from "./SearchableSelect";

type PendingAction =
  | { type: "delete"; item: MyIndustryItem }
  | { type: "activate"; item: MyIndustryItem };

const MyIndustries: React.FC = () => {
  const { refreshUser, user } = useAuth();
  const canManageIndustries = user?.orgRole === "OWNER";
  const [items, setItems] = useState<MyIndustryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [allIndustryOptions, setAllIndustryOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [selectedIndustryId, setSelectedIndustryId] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const showStatusColumn = items.length > 1;
  const showNameBadge = items.length === 1;

  const availableOptions = useMemo(() => {
    const linkedIds = new Set(items.map((i) => i.id));
    return allIndustryOptions.filter((o) => !linkedIds.has(o.value));
  }, [allIndustryOptions, items]);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await usersApi.listMyIndustries();
      setItems(result.items);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در بارگذاری صنایع من",
      );
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const openAddModal = async () => {
    setAddOpen(true);
    setSelectedIndustryId("");
    setAddError(null);
    if (allIndustryOptions.length > 0) return;

    setLoadingCatalog(true);
    try {
      const result = await industriesApi.list({
        sortBy: "name",
        sortOrder: "asc",
        limit: 100,
      });
      setAllIndustryOptions(
        result.items.map((i) => ({ value: i.id, label: i.name })),
      );
    } catch (err) {
      setAddError(
        err instanceof ApiError ? err.message : "خطا در بارگذاری لیست صنایع",
      );
    } finally {
      setLoadingCatalog(false);
    }
  };

  const closeAddModal = () => {
    if (adding) return;
    setAddOpen(false);
    setSelectedIndustryId("");
    setAddError(null);
  };

  const confirmAdd = async () => {
    if (!selectedIndustryId) {
      setAddError("لطفاً یک صنعت انتخاب کنید.");
      return;
    }

    setAdding(true);
    setAddError(null);
    setError(null);
    try {
      const result = await usersApi.addMyIndustry(selectedIndustryId);
      setItems(result.items);
      setAddOpen(false);
      setSelectedIndustryId("");
      await refreshUser();
    } catch (err) {
      setAddError(
        err instanceof ApiError ? err.message : "خطا در افزودن صنعت",
      );
    } finally {
      setAdding(false);
    }
  };

  const requestDelete = (item: MyIndustryItem) => {
    if (item.hasRecords) return;
    setPending({ type: "delete", item });
  };

  const requestActivate = (item: MyIndustryItem) => {
    if (item.isActive) return;
    setPending({ type: "activate", item });
  };

  const cancelPending = () => {
    if (busyId) return;
    setPending(null);
  };

  const confirmPending = async () => {
    if (!pending) return;

    const item = pending.item;
    setBusyId(item.id);
    setError(null);
    try {
      if (pending.type === "delete") {
        if (item.hasRecords) return;
        await usersApi.removeMyIndustry(item.id);
      } else {
        if (item.isActive) return;
        await usersApi.setActiveIndustry(item.id);
      }
      setPending(null);
      await refreshUser();
      await loadItems();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : pending.type === "delete"
            ? "خطا در حذف صنعت"
            : "خطا در فعال‌سازی صنعت",
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 mb-2">صنایع من</h1>
          <p className="text-slate-500 text-sm">
            {canManageIndustries
              ? "صنایع ثبت‌شده سازمان شما. فقط صنایعی که هنوز داده مالی ندارند قابل حذف هستند."
              : "صنایع مجاز شما در سازمان. صنعت فعال را از همین‌جا انتخاب کنید."}
          </p>
        </div>
        {canManageIndustries ? (
          <button
            type="button"
            onClick={() => void openAddModal()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            <Plus size={16} />
            افزودن صنعت
          </button>
        ) : null}
      </div>
      {error && (
        <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="px-6 py-16 text-center text-slate-400 text-sm">
            در حال بارگذاری...
          </div>
        ) : items.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Factory size={32} className="mx-auto text-slate-300 mb-3" />
            <p className="text-slate-500 font-bold mb-1">صنعتی ثبت نشده</p>
            <p className="text-sm text-slate-400">
              {canManageIndustries
                ? "با دکمه «افزودن صنعت» اولین صنعت خود را ثبت کنید."
                : "هنوز صنعتی برای شما مجاز نشده است. با مالک سازمان هماهنگ کنید."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-xs font-black uppercase tracking-wider">
                  <th className="py-4 pr-6">نام صنعت</th>
                  <th className="py-4 px-4">کد</th>
                  {showStatusColumn && <th className="py-4 px-4">وضعیت</th>}
                  <th className="py-4 px-4">رکورد اطلاعاتی</th>
                  <th className="py-4 pl-6 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="group hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-4 pr-6 font-bold text-slate-800">
                      {item.name}
                      {showNameBadge && item.isActive && (
                        <span className="mr-2 text-[10px] font-black text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                          فعال
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-sm text-slate-500 font-mono">
                      {item.indCode ?? "—"}
                    </td>
                    {showStatusColumn && (
                      <td className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() => requestActivate(item)}
                          disabled={item.isActive || busyId === item.id}
                          className={`inline-flex items-center gap-2 rounded-full px-1 py-1 transition-colors ${
                            item.isActive
                              ? "cursor-default"
                              : "hover:bg-slate-50"
                          } disabled:opacity-60`}
                          title={
                            item.isActive
                              ? "صنعت فعال"
                              : "فعال‌سازی این صنعت"
                          }
                          aria-pressed={item.isActive}
                        >
                          <span
                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                              item.isActive ? "bg-emerald-500" : "bg-slate-300"
                            }`}
                            dir="ltr"
                          >
                            <span
                              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                                item.isActive
                                  ? "translate-x-5"
                                  : "translate-x-0.5"
                              }`}
                            />
                          </span>
                          <span
                            className={`text-xs font-bold ${
                              item.isActive
                                ? "text-emerald-700"
                                : "text-slate-500"
                            }`}
                          >
                            {item.isActive ? "فعال" : "غیرفعال"}
                          </span>
                        </button>
                      </td>
                    )}
                    <td className="py-4 px-4">
                      {item.hasRecords ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2.5 py-1">
                          دارد
                          <span className="font-normal text-emerald-600/80">
                            (P&L: {toPersianDigits(item.pnlCount)} · BS:{" "}
                            {toPersianDigits(item.balanceSheetCount)})
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex text-xs font-bold text-slate-500 bg-slate-50 border border-slate-200 rounded-full px-2.5 py-1">
                          ندارد
                        </span>
                      )}
                    </td>
                    <td className="py-4 pl-6">
                      <div className="flex justify-center items-center">
                        {canManageIndustries ? (
                          !item.hasRecords ? (
                            <button
                              type="button"
                              onClick={() => requestDelete(item)}
                              disabled={busyId === item.id}
                              className="w-9 h-9 flex items-center justify-center rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-600 hover:text-white transition-all disabled:opacity-50"
                              title="حذف"
                            >
                              <Trash2 size={14} />
                            </button>
                          ) : (
                            <span className="text-xs text-slate-500 leading-relaxed text-center max-w-[11rem]">
                              برای حذف ابتدا اطلاعات را حذف کنید
                            </span>
                          )
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={closeAddModal}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-100 shadow-xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-industry-title"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="add-industry-title"
                  className="text-lg font-black text-slate-900"
                >
                  افزودن صنعت
                </h2>
                <p className="text-sm text-slate-500 mt-2">
                  صنعت موردنظر را از لیست انتخاب کنید.
                </p>
              </div>
              <button
                type="button"
                onClick={closeAddModal}
                disabled={adding}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 disabled:opacity-50"
                title="بستن"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                صنعت
              </label>
              <SearchableSelect
                value={selectedIndustryId}
                onChange={setSelectedIndustryId}
                options={availableOptions}
                placeholder={
                  loadingCatalog
                    ? "در حال بارگذاری..."
                    : availableOptions.length === 0
                      ? "صنعت جدیدی برای افزودن نیست"
                      : "جستجو و انتخاب صنعت"
                }
                disabled={loadingCatalog || adding || availableOptions.length === 0}
                allowEmpty={false}
                variant="form"
              />
            </div>

            {addError && (
              <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
                {addError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeAddModal}
                disabled={adding}
                className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => void confirmAdd()}
                disabled={
                  adding ||
                  loadingCatalog ||
                  !selectedIndustryId ||
                  availableOptions.length === 0
                }
                className="px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                {adding ? "در حال ثبت..." : "تأیید"}
              </button>
            </div>
          </div>
        </div>
      )}

      {pending && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={cancelPending}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-100 shadow-xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="industry-action-title"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="industry-action-title"
                  className="text-lg font-black text-slate-900"
                >
                  {pending.type === "delete" ? "تأیید حذف" : "تأیید فعال‌سازی"}
                </h2>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                  {pending.type === "delete"
                    ? `آیا از حذف صنعت «${pending.item.name}» از لیست صنایع خود مطمئن هستید؟`
                    : `آیا می‌خواهید صنعت «${pending.item.name}» را به‌عنوان صنعت فعال تنظیم کنید؟`}
                </p>
              </div>
              <button
                type="button"
                onClick={cancelPending}
                disabled={!!busyId}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 disabled:opacity-50"
                title="بستن"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={cancelPending}
                disabled={!!busyId}
                className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => void confirmPending()}
                disabled={!!busyId}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50 transition-colors ${
                  pending.type === "delete"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {busyId
                  ? pending.type === "delete"
                    ? "در حال حذف..."
                    : "در حال فعال‌سازی..."
                  : pending.type === "delete"
                    ? "حذف"
                    : "فعال کن"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyIndustries;
