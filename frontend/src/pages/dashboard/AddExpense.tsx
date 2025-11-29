import React, { useState, useCallback, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { useApi, useAccount, useAlert } from '@gear-js/react-hooks';
import { web3Enable, web3FromSource } from '@polkadot/extension-dapp';
import { TransactionBuilder } from 'sails-js';
import { Program, Service } from '@/hocs/lib';

const spin = keyframes`to { transform: rotate(360deg); }`;
const Icon = styled.svg<{ size?: number }>`
  width: ${({ size }) => size ?? 22}px;
  height: ${({ size }) => size ?? 22}px;
  fill: none;
  stroke: #5b5335;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
`;
const CashOutIcon = (p: any) => (
  <Icon viewBox="0 0 24 24" {...p}>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <circle cx="12" cy="12" r="3" />
    <path d="M7 12h10" />
  </Icon>
);
const IdIcon = (p: any) => (
  <Icon viewBox="0 0 24 24" {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M7 9h6M7 13h4" />
  </Icon>
);
const BankIcon = (p: any) => (
  <Icon viewBox="0 0 24 24" {...p}>
    <path d="M3 10h18" />
    <path d="M4 10v8h16v-8" />
    <path d="M12 4l8 6H4l8-6z" />
    <path d="M8 14h1M11.5 14h1M15 14h1" />
  </Icon>
);
const CalendarIcon = (p: any) => (
  <Icon viewBox="0 0 24 24" {...p}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </Icon>
);
const AmountIcon = (p: any) => (
  <Icon viewBox="0 0 24 24" {...p}>
    <path d="M12 1v22M5 6h10a4 4 0 0 1 0 8H7a4 4 0 0 0 0 8h11" />
  </Icon>
);
const PlusIcon = (p: any) => (
  <Icon viewBox="0 0 24 24" {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);
const Spinner = styled.div`
  width: 18px;
  height: 18px;
  border: 2px solid #3b2f00;
  border-top-color: transparent;
  border-radius: 50%;
  animation: ${spin} 0.8s linear infinite;
`;

const toUnixSecs = (yyyy_mm_dd: string) => {
  const d = new Date(yyyy_mm_dd + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return null;
  return Math.floor(d.getTime() / 1000);
};

export const AddExpense: React.FC = () => {
  const { account } = useAccount();
  const alert = useAlert();
  const { api, isApiReady } = useApi();

  const [form, setForm] = useState({ matricula: '', amount: '', date: '', clabe: '' });
  const [loading, setLoading] = useState(false);
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    void web3Enable('EduGrants AddExpense dApp');
  }, []);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'matricula' || name === 'amount') setForm((f) => ({ ...f, [name]: value.replace(/[^\d]/g, '') }));
    else if (name === 'clabe') setForm((f) => ({ ...f, clabe: value.replace(/[^\d]/g, '') }));
    else setForm((f) => ({ ...f, [name]: value }));
  };

  const submit = useCallback(async () => {
    setOk(null);
    if (!account) return alert.error('Connect your wallet first.');
    if (!isApiReady) return alert.error('The node is not ready yet.');

    const matriculaStr = form.matricula.trim();
    const amountStr = form.amount.trim();
    const clabe = form.clabe.trim();
    const dateUnix = toUnixSecs(form.date);

    if (!matriculaStr || !amountStr || !form.date || !clabe)
      return alert.error('Student ID, amount, date, and CLABE are required.');
    if (!/^\d+$/.test(matriculaStr) || Number(matriculaStr) <= 0) return alert.error('Invalid student ID.');
    if (!/^\d+$/.test(amountStr) || BigInt(amountStr) <= 0n) return alert.error('Amount must be a positive integer.');
    if (dateUnix === null) return alert.error('Invalid date.');
    if (!/^\d{18}$/.test(clabe)) return alert.error('CLABE must have 18 digits.');

    try {
      const svc = new Service(new Program(api, import.meta.env.VITE_PROGRAM_ID));
      const tx: TransactionBuilder<unknown> = svc.addExpense(
        BigInt(matriculaStr),
        BigInt(amountStr),
        BigInt(dateUnix),
        clabe,
      );

      setLoading(true);
      const { signer } = await web3FromSource(account.meta.source);
      tx.withAccount(account.decodedAddress, { signer });
      await tx.calculateGas();
      const { blockHash, response } = await tx.signAndSend();
      alert.info(`Included in block ${blockHash}`);

      await response(); 
      setOk(true);
      alert.success('Expense successfully added.');

      setForm({ matricula: '', amount: '', date: '', clabe: '' });
    } catch (e) {
      console.error(e);
      alert.error('Failed to add the expense');
      setOk(false);
    } finally {
      setLoading(false);
    }
  }, [account, alert, api, form, isApiReady]);

  return (
    <div className="panel form" style={{ width: '100%' }}>
      <div className="panel-header">
        <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CashOutIcon size={22} /> Add expense
        </h3>
        <span className="muted">Target student ID, amount, date, and CLABE</span>
      </div>

      <div className="form-grid">
        <div className="field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <IdIcon size={20} /> Student ID*
          </label>
          <div style={{ position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                opacity: 0.85,
                pointerEvents: 'none',
              }}>
              <IdIcon size={20} />
            </div>
            <input
              name="matricula"
              value={form.matricula}
              onChange={onChange}
              inputMode="numeric"
              maxLength={20}
              disabled={loading}
              placeholder="Numbers only"
              style={{
                width: '100%',
                padding: '12px 14px 12px 44px',
                border: '1px solid var(--stroke)',
                borderRadius: 10,
                background: '#fffef7',
              }}
            />
          </div>
        </div>

        <div className="field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AmountIcon size={20} /> Amount*
          </label>
          <div style={{ position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                opacity: 0.85,
                pointerEvents: 'none',
              }}>
              <AmountIcon size={20} />
            </div>
            <input
              name="amount"
              value={form.amount}
              onChange={onChange}
              inputMode="numeric"
              maxLength={39}
              disabled={loading}
              placeholder="Amount"
              style={{
                width: '100%',
                padding: '12px 14px 12px 44px',
                border: '1px solid var(--stroke)',
                borderRadius: 10,
                background: '#fffef7',
              }}
            />
          </div>
        </div>

        <div className="field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarIcon size={20} /> Date*
          </label>
          <div style={{ position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                opacity: 0.85,
                pointerEvents: 'none',
              }}>
              <CalendarIcon size={20} />
            </div>
            <input
              name="date"
              type="date"
              value={form.date}
              onChange={onChange}
              disabled={loading}
              style={{
                width: '100%',
                padding: '12px 14px 12px 44px',
                border: '1px solid var(--stroke)',
                borderRadius: 10,
                background: '#fffef7',
              }}
            />
          </div>
        </div>

        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BankIcon size={20} /> Destination CLABE (18 digits)*
          </label>
          <div style={{ position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                opacity: 0.85,
                pointerEvents: 'none',
              }}>
              <BankIcon size={20} />
            </div>
            <input
              name="clabe"
              value={form.clabe}
              onChange={onChange}
              maxLength={18}
              inputMode="numeric"
              disabled={loading}
              placeholder="##################"
              style={{
                width: '100%',
                padding: '12px 14px 12px 44px',
                border: '1px solid var(--stroke)',
                borderRadius: 10,
                background: '#fffef7',
              }}
            />
          </div>
        </div>
      </div>

      <div className="form-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
        <button
          className="btn-primary"
          onClick={submit}
          disabled={loading}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          {loading ? <Spinner /> : <PlusIcon />} Add expense
        </button>
      </div>

      {ok !== null && (
        <div className="form" style={{ marginTop: 12 }}>
          <div
            className="hint"
            style={{
              borderRadius: 12,
              background: '#fffaf0',
              border: '1px solid var(--stroke)',
              padding: '12px 14px',
              fontWeight: 700,
              color: ok ? '#0f5132' : '#842029',
              textAlign: 'center',
            }}>
            {ok ? '✅ Expense successfully registered' : '❌ Failed to register expense'}
          </div>
        </div>
      )}
    </div>
  );
};
