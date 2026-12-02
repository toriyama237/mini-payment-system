import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { explainPayment } from "./explain.ts";
import { formatDateLong, formatFcfa } from "./format.ts";
import type { Payment, User } from "./payments.ts";

export type StatementInput = {
  user: User;
  payments: Payment[];
  filterLabel: string;
  generatedAt: Date;
};

const green: [number, number, number] = [4, 120, 87];

// The standard PDF fonts cannot draw the narrow spaces used to group thousands, so use plain ones.
const plain = (text: string) => text.replace(/[  ]/g, " ");
const fcfa = (amount: number) => plain(formatFcfa(amount));

export function statementFileName(user: User, generatedAt: Date) {
  return `statement-account-${user.id}-${generatedAt.toISOString().slice(0, 10)}.pdf`;
}

export function buildStatement({ user, payments, filterLabel, generatedAt }: StatementInput) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth();
  const margin = 40;

  doc.setFillColor(...green);
  doc.rect(0, 0, width, 84, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold").setFontSize(20).text("Mini Payment System", margin, 42);
  doc.setFont("helvetica", "normal").setFontSize(11).text("Account statement", margin, 62);

  const paid = payments.filter((payment) => payment.status === "SUCCEEDED");
  const totalPaid = paid.reduce((sum, payment) => sum + payment.amount, 0);

  doc.setTextColor(30, 41, 59).setFontSize(10);
  const facts: [string, string][] = [
    ["Account holder", user.name],
    ["Account number", String(user.id)],
    ["Generated on", plain(formatDateLong(generatedAt.toISOString()))],
    ["Transactions shown", filterLabel],
    ["Current balance", fcfa(user.balance)],
  ];
  facts.forEach(([label, value], index) => {
    const y = 114 + index * 16;
    doc.setFont("helvetica", "normal").setTextColor(100, 116, 139).text(label, margin, y);
    doc.setFont("helvetica", "bold").setTextColor(30, 41, 59).text(value, margin + 130, y);
  });

  doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(...green);
  doc.text(
    `${paid.length} paid, ${payments.length - paid.length} not paid. Total paid: ${fcfa(totalPaid)}`,
    margin,
    214,
  );

  autoTable(doc, {
    startY: 230,
    margin: { left: margin, right: margin },
    head: [["Date", "Reference", "Amount", "Status"]],
    body: payments.map((payment) => [
      plain(formatDateLong(payment.createdAt)),
      payment.reference,
      fcfa(payment.amount),
      explainPayment(payment).label,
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
    doc.text("Amounts are in FCFA. Only payments with the status Paid changed the balance.", margin, height - 24);
    doc.text(`Page ${page} of ${pages}`, width - margin, height - 24, { align: "right" });
  }

  return doc;
}
