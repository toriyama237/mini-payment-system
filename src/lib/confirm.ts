// Big payments get a second look. Refused ones do not, since the refusal already explains itself.
export function needsConfirmation(amount: number, balance: number) {
  if (amount > balance) return false;
  return amount >= 50_000 || (amount >= 5_000 && amount * 2 >= balance);
}
