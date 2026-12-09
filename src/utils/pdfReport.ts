import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatBytes, getLocaleCode, TRANSLATIONS } from '../i18n/translations';
import type { PurgeLogEntry, PurgeRunSummary, ResolvedLanguage } from '../types/purge';

export function exportPurgeReportPdf(params: {
  language: ResolvedLanguage;
  rootFolder: string;
  recursive: boolean;
  retentionDays: number;
  logs: PurgeLogEntry[];
  runs: PurgeRunSummary[];
}): void {
  const { language, rootFolder, recursive, retentionDays, logs, runs } = params;
  const t = TRANSLATIONS[language];
  const locale = getLocaleCode(language);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const nowStr = new Date().toLocaleString(locale);
  const totalBytesPurged = logs
    .filter((l) => l.status !== 'restored')
    .reduce((acc, l) => acc + l.sizeBytes, 0);
  const inBinCount = logs.filter((l) => l.status === 'in_bin').length;
  const restoredCount = logs.filter((l) => l.status === 'restored').length;

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(t.pdfTitle, 14, 14);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(`${t.pdfGeneratedOn}: ${nowStr}`, 14, 22);

  // Configuration summary
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(t.pdfSummaryHeading, 14, 40);

  autoTable(doc, {
    startY: 44,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 3 },
    body: [
      [t.rootFolderLabel, rootFolder || '—'],
      [t.recursiveLabel, recursive ? t.allSubfolders : t.selectedOnlyTag],
      [t.retentionDaysLabel, `${retentionDays} ${t.daysUnit}`],
      [t.kpiObsolete, `${logs.length}`],
      [t.kpiBinItems, `${inBinCount}`],
      [t.statusRestored, `${restoredCount}`],
      [t.kpiReclaimable, formatBytes(totalBytesPurged)],
      [t.runHistoryTitle, `${runs.length}`],
    ],
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 65 },
      1: { cellWidth: 117 },
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const afterSummaryY = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 10 : 120;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(t.pdfLogHeading, 14, afterSummaryY);

  const tableRows = logs.slice(0, 200).map((entry) => {
    const statusText =
      entry.status === 'in_bin'
        ? t.statusInBin
        : entry.status === 'restored'
        ? t.statusRestored
        : t.statusPurgedPermanently;

    return [
      entry.fileName,
      entry.folderPath,
      entry.version ? `.${entry.version}` : '—',
      entry.keptVersion ? `.${entry.keptVersion}` : '—',
      formatBytes(entry.sizeBytes),
      statusText,
      new Date(entry.expiresAt).toLocaleDateString(locale),
    ];
  });

  autoTable(doc, {
    startY: afterSummaryY + 4,
    head: [[t.colFile, t.colFolder, t.colVersion, t.statusKeep, t.colSize, t.colStatus, t.colExpires]],
    body: tableRows.length > 0 ? tableRows : [[t.emptyLogsTitle, '—', '—', '—', '—', '—', '—']],
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [0, 103, 192], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`${t.appName} — ${i} / ${pageCount}`, 14, 290);
  }

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`cad-purge-manager-report-${stamp}.pdf`);
}
