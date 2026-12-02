import { formatDate, formatFcfa } from "@/lib/format";
import type { Payment } from "@/lib/payments";

const badge: Record<Payment["status"], string> = {
  SUCCEEDED: "bg-emerald-100 text-emerald-800",
  FAILED: "bg-red-100 text-red-800",
  PENDING: "bg-amber-100 text-amber-800",
};

function Status({ payment }: { payment: Payment }) {
  const label = payment.status === "FAILED" && payment.failureReason === "INSUFFICIENT_FUNDS" ? "Refused" : payment.status.toLowerCase();
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${badge[payment.status]}`}>{label}</span>;
}

export function PaymentHistory({ payments }: { payments: Payment[] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold">History</h2>
      {payments.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">No payment yet. Your first one will show up here.</p>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-slate-100 md:hidden">
            {payments.map((payment) => (
              <li key={payment.reference} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{formatFcfa(payment.amount)}</span>
                  <Status payment={payment} />
                </div>
                <p className="mt-1 text-xs text-slate-500">{formatDate(payment.createdAt)}</p>
                <p className="mt-0.5 truncate font-mono text-xs text-slate-400">{payment.reference}</p>
              </li>
            ))}
          </ul>
          <table className="mt-4 hidden w-full text-left text-sm md:table">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="pb-2 font-medium">Date</th>
                <th className="pb-2 font-medium">Reference</th>
                <th className="pb-2 text-right font-medium">Amount</th>
                <th className="pb-2 pl-6 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((payment) => (
                <tr key={payment.reference}>
                  <td className="py-3 whitespace-nowrap text-slate-600">{formatDate(payment.createdAt)}</td>
                  <td className="py-3 font-mono text-xs text-slate-500">{payment.reference}</td>
                  <td className="py-3 text-right font-medium">{formatFcfa(payment.amount)}</td>
                  <td className="py-3 pl-6">
                    <Status payment={payment} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
