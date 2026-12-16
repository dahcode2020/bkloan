import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateLoan, validateLoanInput, validateIdentity, CURRENCIES, MAX_AMOUNT } from '../lib/loan';

const simulate = (amount: number, repaymentMonths = 60) => calculateLoan({ amount, repaymentMonths, currency: 'EUR' });

for (const [amount, rate] of [
  [5000, 3], [10000, 3], [50000, 3], [50001, 2.5], [100000, 2.5],
  [300000, 2.5], [300001, 2], [400000, 2], [1000000, 2],
  [1000001, 1.5], [3000000, 1.5], [3000001, 1], [10000000, 1], [10000001, 1],
]) {
  test(`taux annuel : ${amount} → ${rate} %`, () => assert.equal(simulate(amount).annualRatePercent, rate));
}
for (const [amount, grace] of [
  [5000, 1], [10000, 1], [10001, 3], [100000, 3], [100001, 4],
  [300000, 4], [300001, 4], [400000, 4], [400001, 6], [800000, 6],
  [800001, 12], [2000000, 12], [2000001, 24], [10000000, 24], [10000001, 36],
]) {
  test(`grâce : ${amount} → ${grace} mois`, () => assert.equal(simulate(amount).graceMonths, grace));
}
test('exemple connu : 25 000 sur 60 mois, 3 mois de grâce et 3 % annuels', () => {
  const result = simulate(25_000);
  assert.equal(result.firstPaymentCents, 47_917);
  assert.equal(result.totalMonths, 63);
  assert.equal(result.rows[3].interestCents, 6_250);
  assert.equal(result.rows[3].month, 4);
});
test('grâce totalement gratuite : ni paiement, ni intérêt, ni capitalisation', () => {
  const result = simulate(10_000_001);
  for (const row of result.rows.slice(0, 36)) {
    assert.equal(row.phase, 'grace');
    assert.equal(row.paymentCents, 0);
    assert.equal(row.interestCents, 0);
    assert.equal(row.principalCents, 0);
    assert.equal(row.closingBalanceCents, result.amountCents);
  }
});
test('conservation au centime, continuité et mensualités décroissantes sur tous les profils', () => {
  for (const amount of [5000, 5001, 10001, 33333, 50001, 300001, 400001, 800001, 2000001, 10000001, MAX_AMOUNT]) {
    for (const repaymentMonths of [1, 3, 7, 60, 119, 360]) {
      const result = simulate(amount, repaymentMonths);
      assert.equal(result.rows.length, result.totalMonths);
      assert.equal(result.rows.reduce((sum, row) => sum + row.principalCents, 0), result.amountCents);
      assert.equal(result.rows.reduce((sum, row) => sum + row.paymentCents, 0), result.totalRepaymentCents);
      assert.equal(result.rows.reduce((sum, row) => sum + row.interestCents, 0), result.totalInterestCents);
      assert.equal(result.totalRepaymentCents, result.amountCents + result.totalInterestCents);
      assert.equal(result.rows.at(-1)!.closingBalanceCents, 0);
      const repayments = result.rows.filter(row => row.phase === 'repayment');
      assert.ok(Math.max(...repayments.map(r => r.principalCents)) - Math.min(...repayments.map(r => r.principalCents)) <= 1);
      result.rows.forEach((row, index) => {
        for (const value of [row.openingBalanceCents, row.principalCents, row.interestCents, row.paymentCents, row.closingBalanceCents]) {
          assert.ok(Number.isSafeInteger(value));
          assert.ok(value >= 0);
        }
        assert.equal(row.openingBalanceCents - row.principalCents, row.closingBalanceCents);
        if (index) assert.equal(row.openingBalanceCents, result.rows[index - 1].closingBalanceCents);
      });
      for (let i = 1; i < repayments.length; i++) assert.ok(repayments[i].paymentCents <= repayments[i - 1].paymentCents);
    }
  }
});
test('les devises ne modifient pas le montant et ne déclenchent aucune conversion', () => {
  const reference = simulate(75000);
  for (const currency of CURRENCIES) {
    const result = calculateLoan({ amount: 75000, repaymentMonths: 60, currency });
    assert.equal(result.currency, currency);
    assert.deepEqual(result.rows, reference.rows);
  }
});
test('refus des montants et durées invalides sans résultat trompeur', () => {
  for (const amount of [0, -5000, 4999, 5000.5, NaN, Infinity, MAX_AMOUNT + 1]) {
    assert.throws(() => simulate(amount));
  }
  for (const months of [0, -1, 1.5, 361, NaN, Infinity]) assert.throws(() => simulate(5000, months));
  assert.ok(validateLoanInput({ amount: 5000, repaymentMonths: 60, currency: 'XXX' as 'EUR' }));
});
test('identité requise pour le PDF, espaces normalisés et accents acceptés', () => {
  assert.deepEqual(validateIdentity(' Élodie Noël ', ' elodie@example.fr '), {});
  assert.ok(validateIdentity('', '').fullName);
  assert.ok(validateIdentity('Élodie', 'invalide').email);
  assert.ok(validateIdentity('Élodie\nNoël', 'elodie@example.fr').fullName);
  assert.ok(validateIdentity('x'.repeat(121), 'elodie@example.fr').fullName);
});
