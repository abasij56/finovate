import React, { useCallback, useEffect, useState } from "react";
import { Bot, Loader2, PlugZap, Save } from "lucide-react";
import { adminAiSettingsApi } from "../lib/api/admin-ai-settings.api";
import {
  AIProviderType,
  AITaskType,
  AiProviderConfigItem,
  AiSettingsResponse,
  AiTaskOverrideItem,
  UpdateAiProviderConfig,
} from "../lib/api/admin-ai-settings.types";
import { ApiError } from "../lib/api/types";
import { SearchableSelect } from "./SearchableSelect";

const PROVIDER_LABELS: Record<string, string> = {
  gapgpt: "GapGPT",
  openai: "OpenAI",
  openrouter: "OpenRouter",
  ollama: "Ollama",
  mock: "Mock",
};

const TASK_LABELS: Record<AITaskType, string> = {
  STRATEGIC_ANALYSIS: "تحلیل استراتژیک AI",
  SIMULATION: "شبیه‌سازی مالی",
  GENERAL: "عمومی",
};

const SOURCE_LABELS: Record<string, string> = {
  db: "دیتابیس",
  env: "فایل env",
  none: "تنظیم نشده",
};

type ProviderDraft = {
  provider: AIProviderType;
  isEnabled: boolean;
  baseUrl: string;
  model: string;
  fallbackModel: string;
  maxRetries: string;
  apiKey: string;
  apiKeyConfigured: boolean;
  apiKeyMasked: string | null;
  apiKeySource: "db" | "env" | "none";
};

const toDraft = (item: AiProviderConfigItem): ProviderDraft => ({
  provider: item.provider,
  isEnabled: item.isEnabled,
  baseUrl: item.baseUrl ?? "",
  model: item.model ?? "",
  fallbackModel: item.fallbackModel ?? "",
  maxRetries: item.maxRetries != null ? String(item.maxRetries) : "",
  apiKey: "",
  apiKeyConfigured: item.apiKeyConfigured,
  apiKeyMasked: item.apiKeyMasked ?? null,
  apiKeySource: item.apiKeySource,
});

const AdminAiSettings: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [testMessage, setTestMessage] = useState<string | null>(null);
  const [testOk, setTestOk] = useState<boolean | null>(null);
  const [defaultProvider, setDefaultProvider] =
    useState<AIProviderType>("gapgpt");
  const [providers, setProviders] = useState<ProviderDraft[]>([]);
  const [taskOverrides, setTaskOverrides] = useState<AiTaskOverrideItem[]>([]);
  const [supportedProviders, setSupportedProviders] = useState<
    AIProviderType[]
  >([]);

  const applySettings = (data: AiSettingsResponse) => {
    setDefaultProvider(data.defaultProvider);
    setProviders(data.providers.map(toDraft));
    setTaskOverrides(data.taskOverrides);
    setSupportedProviders(data.supportedProviders);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminAiSettingsApi.get();
      applySettings(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "خطا در بارگذاری تنظیمات هوش مصنوعی",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateProvider = (
    provider: AIProviderType,
    patch: Partial<ProviderDraft>,
  ) => {
    setProviders((prev) =>
      prev.map((p) => (p.provider === provider ? { ...p, ...patch } : p)),
    );
  };

  const updateTaskOverride = (
    task: AITaskType,
    provider: AIProviderType | null,
  ) => {
    setTaskOverrides((prev) =>
      prev.map((t) => (t.task === task ? { ...t, provider } : t)),
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    setTestMessage(null);
    setTestOk(null);
    try {
      const payloadProviders: UpdateAiProviderConfig[] = providers.map((p) => {
        const item: UpdateAiProviderConfig = {
          provider: p.provider,
          isEnabled: p.isEnabled,
          baseUrl: p.baseUrl.trim() || null,
          model: p.model.trim() || null,
          fallbackModel: p.fallbackModel.trim() || null,
          maxRetries:
            p.maxRetries.trim() === ""
              ? null
              : Number.parseInt(p.maxRetries, 10),
        };
        if (p.apiKey.trim()) {
          item.apiKey = p.apiKey.trim();
        }
        return item;
      });

      const data = await adminAiSettingsApi.update({
        defaultProvider,
        providers: payloadProviders,
        taskOverrides: taskOverrides.map((t) => ({
          task: t.task,
          provider: t.provider,
        })),
      });
      applySettings(data);
      setSuccess("تنظیمات هوش مصنوعی ذخیره شد.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "خطا در ذخیره تنظیمات",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestMessage(null);
    setTestOk(null);
    setError(null);
    try {
      const result = await adminAiSettingsApi.testConnection({
        provider: defaultProvider,
      });
      setTestOk(result.ok);
      if (result.ok) {
        setTestMessage(
          `ارتباط با ${PROVIDER_LABELS[result.provider] ?? result.provider} موفق بود` +
            (result.model ? ` · مدل: ${result.model}` : "") +
            ` · ${result.latencyMs}ms` +
            (result.contentPreview
              ? ` · پاسخ: «${result.contentPreview}»`
              : ""),
        );
      } else {
        setTestMessage(
          result.error ??
            `ارتباط با ${PROVIDER_LABELS[result.provider] ?? result.provider} ناموفق بود`,
        );
      }
    } catch (err) {
      setTestOk(false);
      setTestMessage(
        err instanceof ApiError ? err.message : "خطا در تست ارتباط",
      );
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-stone-500">
        <Loader2 size={18} className="animate-spin" />
        در حال بارگذاری تنظیمات…
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Bot size={22} />
          </div>
          <div>
            <h3 className="text-xl font-black text-stone-800">
              تنظیمات هوش مصنوعی
            </h3>
            <p className="text-sm text-stone-500 mt-1 leading-relaxed max-w-2xl">
              پرووایدر پیش‌فرض، کلیدها و مدل‌ها را از اینجا مدیریت کنید. اولویت
              تنظیمات دیتابیس بر env است؛ پس از ذخیره بدون ری‌استارت اعمال می‌شود.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm disabled:opacity-60"
        >
          {saving ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}
          ذخیره تنظیمات
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </div>
      )}

      <section className="bg-white rounded-2xl border border-stone-100 shadow-sm p-5 space-y-3">
        <h4 className="font-black text-stone-800">پرووایدر پیش‌فرض</h4>
        <p className="text-xs text-stone-500">
          اگر برای یک تسک override تعریف نشده باشد، از این پرووایدر استفاده
          می‌شود. تست ارتباط از تنظیمات ذخیره‌شده (DB/env) استفاده می‌کند —
          قبل از تست، تغییرات کلید/مدل را ذخیره کنید.
        </p>
        <div className="flex flex-col sm:flex-row sm:items-end gap-3 max-w-xl">
          <div className="flex-1 min-w-[200px]">
            <SearchableSelect
              variant="form"
              value={defaultProvider}
              onChange={(v) => {
                setDefaultProvider((v as AIProviderType) || "gapgpt");
                setTestMessage(null);
                setTestOk(null);
              }}
              options={supportedProviders.map((p) => ({
                value: p,
                label: PROVIDER_LABELS[p] ?? p,
              }))}
              allowEmpty={false}
            />
          </div>
          <button
            type="button"
            onClick={() => void handleTestConnection()}
            disabled={testing || saving}
            className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 font-bold text-sm disabled:opacity-60 shrink-0"
          >
            {testing ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <PlugZap size={16} />
            )}
            تست ارتباط
          </button>
        </div>
        {testMessage && (
          <div
            className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
              testOk
                ? "bg-emerald-50 text-emerald-800 border border-emerald-100"
                : "bg-rose-50 text-rose-800 border border-rose-100"
            }`}
          >
            {testMessage}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h4 className="font-black text-stone-800">پرووایدرها</h4>
        {providers.map((p) => (
          <div
            key={p.provider}
            className="bg-white rounded-2xl border border-stone-100 shadow-sm p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h5 className="font-bold text-stone-800">
                  {PROVIDER_LABELS[p.provider] ?? p.provider}
                </h5>
                <p className="text-xs text-stone-500 mt-0.5">
                  کلید API:{" "}
                  {p.apiKeyMasked ? (
                    <span className="font-mono" dir="ltr">
                      {p.apiKeyMasked}
                    </span>
                  ) : (
                    "—"
                  )}{" "}
                  · منبع: {SOURCE_LABELS[p.apiKeySource]}
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-bold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.isEnabled}
                  onChange={(e) =>
                    updateProvider(p.provider, { isEnabled: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500"
                />
                فعال
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-stone-500">
                  Base URL
                </span>
                <input
                  className="w-full h-11 bg-stone-50 border border-stone-200 rounded-xl px-4 text-sm font-medium"
                  dir="ltr"
                  value={p.baseUrl}
                  onChange={(e) =>
                    updateProvider(p.provider, { baseUrl: e.target.value })
                  }
                  placeholder="https://..."
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-stone-500">Model</span>
                <input
                  className="w-full h-11 bg-stone-50 border border-stone-200 rounded-xl px-4 text-sm font-medium"
                  dir="ltr"
                  value={p.model}
                  onChange={(e) =>
                    updateProvider(p.provider, { model: e.target.value })
                  }
                  placeholder="gpt-4o"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-stone-500">
                  Fallback model
                </span>
                <input
                  className="w-full h-11 bg-stone-50 border border-stone-200 rounded-xl px-4 text-sm font-medium"
                  dir="ltr"
                  value={p.fallbackModel}
                  onChange={(e) =>
                    updateProvider(p.provider, {
                      fallbackModel: e.target.value,
                    })
                  }
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-stone-500">
                  Max retries
                </span>
                <input
                  className="w-full h-11 bg-stone-50 border border-stone-200 rounded-xl px-4 text-sm font-medium"
                  dir="ltr"
                  inputMode="numeric"
                  value={p.maxRetries}
                  onChange={(e) =>
                    updateProvider(p.provider, { maxRetries: e.target.value })
                  }
                />
              </label>
              <label className="block space-y-1.5 md:col-span-2">
                <span className="text-xs font-bold text-stone-500">
                  API Key جدید (خالی بگذارید تا قبلی عوض نشود)
                </span>
                <input
                  type="password"
                  className="w-full h-11 bg-stone-50 border border-stone-200 rounded-xl px-4 text-sm font-medium"
                  dir="ltr"
                  autoComplete="new-password"
                  value={p.apiKey}
                  onChange={(e) =>
                    updateProvider(p.provider, { apiKey: e.target.value })
                  }
                  placeholder={
                    p.apiKeyConfigured ? "•••••••• (تنظیم شده)" : "sk-..."
                  }
                />
              </label>
            </div>
          </div>
        ))}
      </section>

      <section className="bg-white rounded-2xl border border-stone-100 shadow-sm p-5 space-y-4">
        <div>
          <h4 className="font-black text-stone-800">Override بر اساس تسک</h4>
          <p className="text-xs text-stone-500 mt-1">
            اختیاری — برای هر تسک می‌توانید پرووایدر جدا تعیین کنید؛ خالی =
            همان پیش‌فرض.
          </p>
        </div>
        <div className="space-y-3">
          {taskOverrides.map((t) => (
            <div
              key={t.task}
              className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between border border-stone-100 rounded-xl px-4 py-3"
            >
              <span className="text-sm font-bold text-stone-700">
                {TASK_LABELS[t.task] ?? t.task}
              </span>
              <div className="w-full sm:w-56">
                <SearchableSelect
                  variant="filter"
                  value={t.provider ?? ""}
                  onChange={(v) =>
                    updateTaskOverride(
                      t.task,
                      v ? (v as AIProviderType) : null,
                    )
                  }
                  options={supportedProviders.map((p) => ({
                    value: p,
                    label: PROVIDER_LABELS[p] ?? p,
                  }))}
                  allowEmpty
                  emptyLabel="پیش‌فرض سیستم"
                  placeholder="پیش‌فرض سیستم"
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default AdminAiSettings;
