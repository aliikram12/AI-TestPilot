import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateTime } from './validators';

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportAsJson(data, filename = 'ai-testpilot-export.json') {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  triggerDownload(blob, filename);
}

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = Array.isArray(value) ? value.join(' | ') : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportAsCsv(rows, headers, filename = 'ai-testpilot-export.csv') {
  const headerLine = headers.map((h) => escapeCsvCell(h.label)).join(',');
  const dataLines = rows.map((row) =>
    headers.map((h) => escapeCsvCell(typeof h.accessor === 'function' ? h.accessor(row) : row[h.key])).join(',')
  );
  const csvContent = [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function downloadQaPdfReport({ run, testCases, bugs, stats }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, pageWidth, 84, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('AI TestPilot — QA Test Report', 40, 38);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('Intelligent Software Testing. Automated Bug Detection.', 40, 58);
  doc.text(`Generated: ${formatDateTime(new Date().toISOString())}`, pageWidth - 210, 58);

  let y = 108;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Project & Execution Scope', 40, y);
  y += 14;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 6 },
    headStyles: { fillColor: [37, 99, 235], textColor: 255 },
    body: [
      ['Project / Application', run?.appName || 'Workspace Summary'],
      ['Application URL', run?.websiteUrl || 'Multiple / Workspace'],
      ['Testing Date', run ? formatDateTime(run.createdAt) : formatDateTime(new Date().toISOString())],
      ['Testing Type', run?.testingType || 'All Workspace Runs'],
      ['Run Mode / Evidence', run?.hasLiveExecution ? 'AI Analysis + Execution Evidence' : 'AI Test Planning (Pending Live Execution)'],
    ],
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 160 } },
  });

  y = doc.lastAutoTable.finalY + 20;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('2. Test & Bug Summary Metrics', 40, y);
  y += 12;

  autoTable(doc, {
    startY: y,
    theme: 'striped',
    styles: { fontSize: 9, cellPadding: 6 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    head: [['Total Cases', 'Passed (Confirmed)', 'Failed (Confirmed)', 'Blocked', 'Pending Execution', 'Confirmed Bugs', 'AI Potential Issues']],
    body: [[
      stats.totalCases,
      stats.passed,
      stats.failed,
      stats.blocked,
      stats.pending,
      stats.confirmedBugs,
      stats.aiPotentialIssues,
    ]],
  });

  if (run?.summary) {
    y = doc.lastAutoTable.finalY + 20;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('3. Executive Testing Summary', 40, y);
    y += 14;
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    const summaryLines = doc.splitTextToSize(run.summary, pageWidth - 80);
    doc.text(summaryLines, 40, y);
    y += summaryLines.length * 13 + 10;
  } else {
    y = doc.lastAutoTable.finalY + 20;
  }

  if (testCases.length > 0) {
    if (y > 680) {
      doc.addPage();
      y = 48;
    }
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('4. Test Cases Breakdown', 40, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: [37, 99, 235], textColor: 255 },
      head: [['ID', 'Title', 'Category', 'Severity', 'Status', 'Source']],
      body: testCases.slice(0, 40).map((tc) => [
        tc.testCaseId || tc.id,
        tc.title,
        tc.category,
        tc.severity,
        tc.status,
        tc.executionVerified ? 'Confirmed' : 'AI Planned',
      ]),
    });
    y = doc.lastAutoTable.finalY + 20;
  }

  if (bugs.length > 0) {
    if (y > 680) {
      doc.addPage();
      y = 48;
    }
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('5. Bug & Risk Summary', 40, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: [220, 38, 38], textColor: 255 },
      head: [['Bug ID', 'Title', 'Feature', 'Severity', 'Classification', 'Status']],
      body: bugs.slice(0, 40).map((b) => [
        b.bugId || b.id,
        b.title,
        b.affectedFeature,
        b.severity,
        b.isConfirmed ? 'Confirmed Bug' : 'AI Potential Issue',
        b.status,
      ]),
    });
    y = doc.lastAutoTable.finalY + 20;
  }

  const recommendations = run?.analysis?.suggestedImprovements || [];
  if (recommendations.length > 0 || run?.qaAssessment?.readinessNote) {
    if (y > 680) {
      doc.addPage();
      y = 48;
    }
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('6. AI Recommendations & Final QA Assessment', 40, y);
    y += 16;
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    if (run?.qaAssessment?.readinessNote) {
      const noteLines = doc.splitTextToSize(`Assessment: ${run.qaAssessment.readinessNote}`, pageWidth - 80);
      doc.text(noteLines, 40, y);
      y += noteLines.length * 13 + 8;
    }
    recommendations.slice(0, 8).forEach((rec) => {
      const recLines = doc.splitTextToSize(`• ${rec}`, pageWidth - 85);
      doc.text(recLines, 45, y);
      y += recLines.length * 12 + 4;
    });
  }

  const slug = (run?.appName || 'workspace').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`ai-testpilot-report-${slug}.pdf`);
}
