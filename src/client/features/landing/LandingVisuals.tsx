import { useState } from "react";
import { useI18n } from "@/client/lib/i18n";

export type ScenarioId = "ms" | "review" | "tms";

export function DossierScanGraphic({
  scenario,
  overridden,
}: {
  scenario: ScenarioId;
  overridden: boolean;
}) {
  const { locale } = useI18n();
  const en = locale === "en";

  const idName =
    scenario === "ms"
      ? "ELENA VANCE"
      : scenario === "review"
        ? en
          ? "JORDAN MERCER"
          : "FAJAR PRATAMA"
        : "MARCUS CHEN";

  const diplomaName =
    scenario === "ms"
      ? "ELENA VANCE, B.Sc."
      : scenario === "review"
        ? en
          ? "JORDEN MERCER"
          : "FADJAR PRATAMA"
        : "MARCUS CHEN, B.Sc.";

  const gpaValue =
    scenario === "ms" ? "3.62" : scenario === "review" ? "3.45" : "2.65";

  const idBoxTone =
    scenario === "review" && !overridden
      ? "border-amber-500 bg-amber-500/10 text-amber-900 dark:text-amber-200"
      : "border-emerald-500 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200";

  const gpaBoxTone =
    scenario === "tms"
      ? "border-rose-500 bg-rose-500/10 text-rose-900 dark:text-rose-200"
      : "border-emerald-500 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200";

  return (
    <div className="space-y-3">
      {/* Simulated National ID Card Scan */}
      <div className="relative overflow-hidden rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
          <span className="text-[11px] font-semibold tracking-wide text-teal-800 dark:text-teal-300">
            {en ? "DOCUMENT 1: NATIONAL ID SCAN" : "DOKUMEN 1: SCAN KTP"}
          </span>
          <span className="font-mono text-[10px] text-slate-400">
            id_card_scan.jpg
          </span>
        </div>

        <div className="mt-3 flex items-start gap-3.5">
          {/* Vector Portrait Emblem */}
          <svg
            width="64"
            height="78"
            viewBox="0 0 64 78"
            className="shrink-0 rounded border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
            aria-hidden="true"
          >
            <circle cx="32" cy="28" r="12" className="fill-slate-400 dark:fill-slate-500" />
            <path
              d="M12 70C12 56 20 48 32 48C44 48 52 56 52 70"
              className="fill-slate-400 dark:fill-slate-500"
            />
          </svg>

          <div className="min-w-0 flex-1 space-y-2">
            <div
              className={`rounded border-2 border-dashed px-2.5 py-1.5 ${idBoxTone}`}
            >
              <div className="text-[10px] font-medium opacity-75">
                {en ? "Extracted Full Name" : "Nama Lengkap Terekstrak"}
              </div>
              <div className="font-mono text-xs font-bold tracking-wide">
                {idName}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <div className="rounded bg-slate-100 px-2 py-1 dark:bg-slate-800">
                <div className="text-[9px] text-slate-400">ID NO</div>
                <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  990421-0899
                </div>
              </div>
              <div className="rounded bg-slate-100 px-2 py-1 dark:bg-slate-800">
                <div className="text-[9px] text-slate-400">
                  {en ? "BIRTH YEAR" : "TAHUN LAHIR"}
                </div>
                <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  1998
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Simulated Cross-Check Connector Bar */}
      <div className="flex items-center justify-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        <span className="h-4 w-0.5 bg-teal-600/50" aria-hidden="true" />
        <span>
          {scenario === "review" && !overridden
            ? en
              ? "1-letter discrepancy flagged across files"
              : "Perbedaan 1 huruf terdeteksi antar berkas"
            : en
              ? "Identity linked across Diploma & Transcript"
              : "Identitas cocok di Ijazah & Transkrip"}
        </span>
        <span className="h-4 w-0.5 bg-teal-600/50" aria-hidden="true" />
      </div>

      {/* Simulated Diploma & Transcript Combined Inspection Sheet */}
      <div className="relative overflow-hidden rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
          <span className="text-[11px] font-semibold tracking-wide text-teal-800 dark:text-teal-300">
            {en
              ? "DOCUMENT 2 & 3: DIPLOMA + TRANSCRIPT PDF"
              : "DOKUMEN 2 & 3: PDF IJAZAH + TRANSKRIP"}
          </span>
          <span className="font-mono text-[10px] text-slate-400">
            academic_records.pdf
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          <div className={`rounded border-2 border-dashed px-2.5 py-1.5 ${idBoxTone}`}>
            <div className="flex items-center justify-between text-[10px] opacity-80">
              <span>{en ? "Diploma Holder" : "Nama pada Ijazah"}</span>
              <span>
                {scenario === "review" && !overridden
                  ? en
                    ? "Mismatch"
                    : "Beda Ejaan"
                  : en
                    ? "Matched"
                    : "Cocok"}
              </span>
            </div>
            <div className="font-mono text-xs font-bold">{diplomaName}</div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded bg-slate-100 px-2.5 py-1.5 text-xs dark:bg-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              {en ? "Degree Program" : "Program Studi"}
            </span>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {scenario === "tms"
                ? en
                  ? "Information Systems"
                  : "Sistem Informasi"
                : en
                  ? "Computer Science"
                  : "Teknik Informatika"}
            </span>
          </div>

          <div
            className={`flex items-center justify-between rounded border-2 border-dashed px-2.5 py-2 ${gpaBoxTone}`}
          >
            <div>
              <div className="text-[10px] font-medium opacity-80">
                {en
                  ? "Cumulative GPA (Min 3.00)"
                  : "IPK Kumulatif (Min 3,00)"}
              </div>
              <div className="font-mono text-sm font-bold">
                {gpaValue} / 4.00
              </div>
            </div>

            {/* Official Seal Vector */}
            <svg
              width="34"
              height="34"
              viewBox="0 0 36 36"
              aria-hidden="true"
              className="shrink-0"
            >
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="3 2"
              />
              <circle
                cx="18"
                cy="18"
                r="9"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M14 18.5L16.8 21L22.5 15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InteractiveThresholdWidget() {
  const { locale } = useI18n();
  const en = locale === "en";

  const [threshold, setThreshold] = useState(85);
  const [requireStamp, setRequireStamp] = useState(true);
  const [checkNameMatch, setCheckNameMatch] = useState(true);

  const sampleConfidence = requireStamp && checkNameMatch ? 78 : 91;
  const routesToHuman = sampleConfidence < threshold;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
          {en ? "Interactive Guardrail Simulator" : "Simulator Ambang Keyakinan"}
        </span>
        <span className="font-mono text-xs text-teal-700 dark:text-teal-400">
          {en ? `Threshold: ${threshold}%` : `Ambang: ${threshold}%`}
        </span>
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="demo-threshold-slider"
            className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            <span>
              {en
                ? "Minimum confidence for automatic qualification"
                : "Keyakinan minimal untuk lolos otomatis"}
            </span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {threshold}%
            </span>
          </label>
          <input
            id="demo-threshold-slider"
            type="range"
            min={55}
            max={95}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="mt-2 w-full accent-teal-700"
          />
        </div>

        <div className="space-y-2 pt-1">
          <label className="flex min-h-[44px] items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {en
                ? "Verify signature & official stamp on diploma"
                : "Wajib ada tanda tangan & stempel pada ijazah"}
            </span>
            <input
              type="checkbox"
              checked={requireStamp}
              onChange={(e) => setRequireStamp(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-teal-700"
            />
          </label>

          <label className="flex min-h-[44px] items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {en
                ? "Cross-check name spelling across ID & Diploma"
                : "Cocokkan ejaan nama antara KTP & Ijazah"}
            </span>
            <input
              type="checkbox"
              checked={checkNameMatch}
              onChange={(e) => setCheckNameMatch(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-teal-700"
            />
          </label>
        </div>

        {/* Live Outcome Readout */}
        <div
          className={`mt-3 rounded-lg border p-3.5 transition-colors ${
            routesToHuman
              ? "border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40"
              : "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40"
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {en
                ? `Sample Borderline Scan (${sampleConfidence}% confidence)`
                : `Contoh Scan Agak Buram (Keyakinan ${sampleConfidence}%)`}
            </span>
            <span
              className={`rounded px-2 py-0.5 font-semibold ${
                routesToHuman
                  ? "bg-amber-200/80 text-amber-950 dark:bg-amber-900 dark:text-amber-100"
                  : "bg-emerald-200/80 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100"
              }`}
            >
              {routesToHuman
                ? en
                  ? "NEEDS REVIEW"
                  : "PERLU CEK KEMBALI"
                : en
                  ? "PASS / MS"
                  : "LOLOS (MS)"}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
            {routesToHuman
              ? en
                ? `Because ${sampleConfidence}% is below your ${threshold}% threshold, Attestra holds automatic approval and places this applicant in the human review queue.`
                : `Karena ${sampleConfidence}% berada di bawah ambang ${threshold}%, sistem menahan kelulusan otomatis dan mengirim berkas ke antrean verifikator.`
              : en
                ? `Confidence (${sampleConfidence}%) meets your ${threshold}% threshold. Applicant is marked qualified with full evidence quotes.`
                : `Keyakinan (${sampleConfidence}%) memenuhi ambang ${threshold}%. Pelamar ditandai memenuhi syarat lengkap dengan kutipan bukti.`}
          </p>
        </div>
      </div>
    </div>
  );
}

export function BatchFolderVisual() {
  const { locale } = useI18n();
  const en = locale === "en";

  const folders = [
    {
      name: "Elena_Vance",
      files: ["id_card.jpg", "diploma.pdf", "transcript.pdf"],
      status: en ? "PASS (96%)" : "MS (96%)",
      tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
    },
    {
      name: en ? "Jordan_Mercer" : "Fajar_Pratama",
      files: ["id_card.jpg", "diploma.pdf", "transcript.pdf"],
      status: en ? "Needs Review (64%)" : "Cek Kembali (64%)",
      tone: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300",
    },
    {
      name: "Marcus_Chen",
      files: ["id_card.png", "diploma.pdf", "transcript.pdf"],
      status: en ? "FAIL (94%)" : "TMS (94%)",
      tone: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
    },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3 text-xs dark:border-slate-800">
        <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
          Applicants_Batch_2026/
        </span>
        <span className="rounded bg-teal-100 px-2 py-0.5 text-[11px] font-medium text-teal-900 dark:bg-teal-950 dark:text-teal-300">
          {en ? "3 Subfolders Grouped" : "3 Subfolder Terkelompok"}
        </span>
      </div>

      <div className="mt-3.5 space-y-2.5">
        {folders.map((folder) => (
          <div
            key={folder.name}
            className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="text-teal-700 dark:text-teal-400"
                >
                  <path
                    d="M2 5.5C2 4.67 2.67 4 3.5 4H7.4L9.2 5.8H16.5C17.33 5.8 18 6.47 18 7.3V14.5C18 15.33 17.33 16 16.5 16H3.5C2.67 16 2 15.33 2 14.5V5.5Z"
                    fill="currentColor"
                  />
                </svg>
                <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {folder.name}/
                </span>
              </div>
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${folder.tone}`}
              >
                {folder.status}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
              {folder.files.map((f) => (
                <span
                  key={f}
                  className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between rounded-lg border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs dark:border-teal-900 dark:bg-teal-950/40">
        <span className="font-medium text-teal-900 dark:text-teal-200">
          {en
            ? "Sequential Queue -> Audit Log -> Official CSV Report"
            : "Antrean Berurutan -> Audit Log -> Rekap CSV Resmi"}
        </span>
        <span className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-400">
          .CSV
        </span>
      </div>
    </div>
  );
}
