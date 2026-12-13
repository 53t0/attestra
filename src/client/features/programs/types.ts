import type {
  AiConfig,
  DocType,
  ProgramStatus,
  Rule,
} from "@/shared/schemas";

export interface ProgramSummary {
  id: string;
  title: string;
  slug: string;
  status: ProgramStatus;
  createdAt: string;
  requirementCount: number;
}

export interface Requirement {
  id: string;
  docType: DocType;
  label: string;
  isRequired: boolean;
  rules: Rule[];
}

export interface ProgramDetail {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: ProgramStatus;
  globalRules: Rule[];
  aiConfig: AiConfig;
  requirements: Requirement[];
  createdAt: string;
  updatedAt: string;
}

export const STATUS_LABELS: Record<ProgramStatus, string> = {
  draft: "Draf",
  open: "Dibuka",
  closed: "Ditutup",
};

// Teal/slate on purpose: emerald, rose, and amber are reserved for MS/TMS/Perlu Cek Kembali.
export const STATUS_STYLES: Record<ProgramStatus, string> = {
  draft: "bg-slate-100 text-slate-700",
  open: "bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200",
  closed: "bg-white text-slate-500 ring-1 ring-inset ring-slate-300",
};
