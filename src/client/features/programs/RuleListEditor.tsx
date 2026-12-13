import { Plus, Trash2 } from "lucide-react";
import type { Rule } from "@/shared/schemas";
import { useI18n } from "@/client/lib/i18n";

interface RuleListEditorProps {
  rules: Rule[];
  onChange: (rules: Rule[]) => void;
  emptyText: string;
  addLabel: string;
}

export function RuleListEditor({
  rules,
  onChange,
  emptyText,
  addLabel,
}: RuleListEditorProps) {
  const { locale } = useI18n();
  const en = locale === "en";
  const update = (id: string, patch: Partial<Rule>) =>
    onChange(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <div>
      {rules.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-slate-100 border-y border-slate-100 dark:divide-slate-800 dark:border-slate-800">
          {rules.map((rule) => (
            <li key={rule.id} className="flex gap-3 py-3">
              <div className="flex-1 space-y-1.5">
                <input
                  type="text"
                  aria-label={en ? "Rule title" : "Judul aturan"}
                  value={rule.title}
                  onChange={(e) => update(rule.id, { title: e.target.value })}
                  placeholder={en ? "e.g. Minimum GPA 3.00" : "Contoh: IPK minimal 3,00"}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <textarea
                  aria-label={en ? "AI instructions" : "Instruksi untuk AI"}
                  value={rule.description}
                  onChange={(e) => update(rule.id, { description: e.target.value })}
                  rows={2}
                  placeholder={
                    en
                      ? "Explain how AI should evaluate this rule, including thresholds or accepted values."
                      : "Jelaskan cara AI memeriksa aturan ini, termasuk batas angka atau daftar yang diterima."
                  }
                  className="w-full resize-y rounded-md border border-slate-200 px-2.5 py-1.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
              </div>
              <button
                type="button"
                onClick={() => onChange(rules.filter((r) => r.id !== rule.id))}
                aria-label={`Delete rule ${rule.title || "untitled"}`}
                className="self-start rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() =>
          onChange([...rules, { id: crypto.randomUUID(), title: "", description: "" }])
        }
        className="mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/60"
      >
        <Plus className="h-4 w-4" />
        {addLabel}
      </button>
    </div>
  );
}
