import { jsPDF } from "jspdf";
import { explainPayment } from "./explain.ts";
import { formatDateLong, formatFcfa } from "./format.ts";
import type { Lang, Translate } from "./i18n/index.ts";
import type { Payment, User } from "./payments.ts";

export type ReceiptInput = { user: User; payment: Payment; generatedAt: Date; lang: Lang; t: Translate };

const green: [number, number, number] = [4, 120, 87];

// The standard PDF fonts cannot draw the narrow spaces used to group thousands.
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");

export function receiptFileName(payment: Payment) {
  return `receipt-${payment.reference}.pdf`;
}

export function buildReceipt({ user, payment, generatedAt, lang, t }: ReceiptInput) {
  const doc = new jsPDF({ unit: "pt", format: "a5" });
  const width = doc.internal.pageSize.getWidth();
  const margin = 36;

  doc.setFillColor(...green);
  doc.rect(0, 0, width, 80, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold").setFontSize(18).text("Mini Payment System", margin, 38);
  doc.setFont("helvetica", "normal").setFontSize(11).text(t("receipt.title"), margin, 58);

  doc.setTextColor(...green).setFont("helvetica", "bold").setFontSize(30);
  doc.text(plain(formatFcfa(payment.amount)), margin, 135);
  doc.setFontSize(11).text(explainPayment(payment, t).label.toUpperCase(), margin, 156);

  const rows: [string, string][] = [
    [t("receipt.holder"), user.name],
    [t("pdf.number"), String(user.id)],
    [t("receipt.date"), plain(formatDateLong(payment.createdAt, lang))],
    [t("receipt.reference"), payment.reference],
  ];
  rows.forEach(([label, value], index) => {
    const y = 196 + index * 38;
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(100, 116, 139).text(label, margin, y);
    const mono = label === t("receipt.reference");
    doc.setFont(mono ? "courier" : "helvetica", "bold").setFontSize(mono ? 9 : 11).setTextColor(30, 41, 59);
    doc.text(value, margin, y + 15);
  });

  const height = doc.internal.pageSize.getHeight();
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(100, 116, 139);
  doc.text(doc.splitTextToSize(t("receipt.note"), width - margin * 2), margin, height - 40);
  doc.text(plain(formatDateLong(generatedAt.toISOString(), lang)), margin, height - 20);

  return doc;
}
