import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { explainPayment } from "./explain.ts";
import { formatDateLong, formatFcfa } from "./format.ts";
import type { Lang, Translate } from "./i18n/index.ts";
import type { Payment, User } from "./payments.ts";

export type StatementInput = {
  user: User;
  payments: Payment[];
  filterLabel: string;
  generatedAt: Date;
  lang: Lang;
  t: Translate;
};

const green: [number, number, number] = [4, 120, 87];

// The standard PDF fonts cannot draw the narrow spaces used to group thousands, so use plain ones.
const plain = (text: string) => text.replace(/[  ]/g, " ");
const fcfa = (amount: number) => plain(formatFcfa(amount));

export function statementFileName(user: User, generatedAt: Date) {
  return `statement-account-${user.id}-${generatedAt.toISOString().slice(0, 10)}.pdf`;
}

export function buildStatement({ user, payments, filterLabel, generatedAt, lang, t }: StatementInput) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth();
  const margin = 40;

  doc.setFillColor(...green);
  doc.rect(0, 0, width, 84, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold").setFontSize(20).text("Mini Payment System", margin, 42);
  doc.setFont("helvetica", "normal").setFontSize(11).text(t("pdf.title"), margin, 62);

  const paid = payments.filter((payment) => payment.status === "SUCCEEDED");
  const totalPaid = paid.reduce((sum, payment) => sum + payment.amount, 0);

  doc.setTextColor(30, 41, 59).setFontSize(10);
  const facts: [string, string][] = [
    [t("pdf.holder"), user.name],
    [t("pdf.number"), String(user.id)],
    [t("pdf.generated"), plain(formatDateLong(generatedAt.toISOString(), lang))],
    [t("pdf.shown"), filterLabel],
    [t("pdf.balance"), fcfa(user.balance)],
  ];
  facts.forEach(([label, value], index) => {
    const y = 114 + index * 16;
    doc.setFont("helvetica", "normal").setTextColor(100, 116, 139).text(label, margin, y);
    doc.setFont("helvetica", "bold").setTextColor(30, 41, 59).text(value, margin + 130, y);
  });

  doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(...green);
  doc.text(
    t("pdf.summary", { paid: paid.length, unpaid: payments.length - paid.length, total: fcfa(totalPaid) }),
    margin,
    214,
  );

  autoTable(doc, {
    startY: 230,
    margin: { left: margin, right: margin },
    head: [[t("history.date"), t("history.reference"), t("history.amount"), t("history.status")]],
    body: payments.map((payment) => [
      plain(formatDateLong(payment.createdAt, lang)),
      payment.reference,
      fcfa(payment.amount),
      explainPayment(payment, t).label,
    ]),
    headStyles: { fillColor: green, textColor: 255 },
    styles: { fontSize: 8.5, cellPadding: 5 },
    columnStyles: { 2: { halign: "right" }, 1: { font: "courier", fontSize: 7.5 } },
    alternateRowStyles: { fillColor: [241, 245, 249] },
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    const height = doc.internal.pageSize.getHeight();
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(100, 116, 139);
    doc.text(t("pdf.note"), margin, height - 24);
    doc.text(t("pdf.page", { page, pages }), width - margin, height - 24, { align: "right" });
  }

  return doc;
}
