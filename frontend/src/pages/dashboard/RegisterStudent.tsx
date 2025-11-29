import React, { useState, useCallback, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { useApi, useAccount, useAlert } from '@gear-js/react-hooks';
import { web3Enable, web3FromSource } from '@polkadot/extension-dapp';
import { TransactionBuilder } from 'sails-js';
import { Program, Service } from '@/hocs/lib';

/* ============================== ICONS / SPINNER ============================== */
const spin = keyframes`to { transform: rotate(360deg); }`;

const Icon = styled.svg<{ size?: number }>`
  width: ${({ size }) => size ?? 22}px;
  height: ${({ size }) => size ?? 22}px;
  fill: none;
  stroke: #5b5335; /* matches --muted */
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
`;

const IdIcon = (p: any) => (
  <Icon viewBox="0 0 24 24" {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M7 9h6M7 13h4" />
  </Icon>
);
const FileIcon = (p: any) => (
  <Icon viewBox="0 0 24 24" {...p}>
    <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
  </Icon>
);
const CertificateIcon = (p: any) => (
  <Icon viewBox="0 0 24 24" {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M8 14l-2 6 4-2 4 2-2-6" />
  </Icon>
);
const HomeIcon = (p: any) => (
  <Icon viewBox="0 0 24 24" {...p}>
    <path d="M3 11l9-7 9 7" />
    <path d="M5 10v10h14V10" />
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

/* ============================== COMPONENT ============================== */
export const RegisterStudent: React.FC = () => {
  const { account } = useAccount();
  const alert = useAlert();
  const { api, isApiReady } = useApi();

  const [form, setForm] = useState({
    curp: '',
    birth_certificate: '',
    prior_certificate: '',
    address: '',
    clabe: '',
  });

  const [loading, setLoading] = useState(false);
  const [registeredMatricula, setRegisteredMatricula] = useState<null | string>(null);

  useEffect(() => {
    void web3Enable('EduGrants RegisterStudent dApp');
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleRegister = useCallback(async () => {
    setRegisteredMatricula(null);
    if (!account) {
      alert.error('Connect your wallet first.');
      return;
    }
    if (!isApiReady) {
      alert.error('The node is not ready yet.');
      return;
    }

    // UX validations (consistent with the dashboard)
    if (!form.curp || !form.birth_certificate || !form.prior_certificate || !form.address || !form.clabe) {
      alert.error('All fields are required.');
      return;
    }
    if (form.curp.trim().length !== 18) {
      alert.error('CURP must be 18 characters long.');
      return;
    }
    if (!/^\d{18}$/.test(form.clabe.trim())) {
      alert.error('CLABE must contain 18 digits.');
      return;
    }

    try {
      const svc = new Service(new Program(api, import.meta.env.VITE_PROGRAM_ID));
      const tx: TransactionBuilder<unknown> = svc.registerStudent(
        form.curp.trim(),
        form.birth_certificate.trim(),
        form.prior_certificate.trim(),
        form.address.trim(),
        form.clabe.trim(),
      );
      setLoading(true);

      const { signer } = await web3FromSource(account.meta.source);
      tx.withAccount(account.decodedAddress, { signer });

      await tx.calculateGas();
      const { blockHash, response } = await tx.signAndSend();

      alert.info(`Included in block ${blockHash}`);
      const result = await response();

      let matricula: string | null = null;
      if (result && typeof result === 'object' && 'StudentRegistered' in result) {
        // @ts-ignore
        matricula = result.StudentRegistered?.toString?.() ?? String(result.StudentRegistered);
      }

      setRegisteredMatricula(matricula || 'success');
      alert.success(matricula ? `Successfully registered. Student ID: ${matricula}` : 'Successfully registered.');

      setForm({ curp: '', birth_certificate: '', prior_certificate: '', address: '', clabe: '' });
    } catch (e) {
      alert.error('Registration failed.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [account, alert, api, form, isApiReady]);

  /* =========
   * Layout: we use dashboard classes to take the FULL container width:
   *  - wrapper:   "panel form"  (same style as the original form)
   *  - header:    "panel-header" + "panel-title"
   *  - grid:      "form-grid"
   *  - field:     "field"
   *  - button:    "btn-primary"
   * ========= */
  return (
    <div className="panel form" style={{ width: '100%' }}>
      <div className="panel-header">
        <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Section Icon */}
          <Icon viewBox="0 0 24 24" className="icon-md">
            <path d="M3 7l9-4 9 4-9 4-9-4z" />
            <path d="M21 10v6" />
            <path d="M7 12v4c2 2 8 2 10 0v-4" />
          </Icon>
          Register Student
        </h3>
        <span className="muted">Complete all fields</span>
      </div>

      <div className="form-grid">
        <div className="field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <IdIcon size={20} /> CURP*
          </label>
          <div style={{ position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
                opacity: 0.85,
              }}>
              <IdIcon size={20} />
            </div>
            <input
              style={{
                width: '100%',
                padding: '12px 14px 12px 44px',
                border: '1px solid var(--stroke)',
                borderRadius: 10,
                background: '#fffef7',
                outline: 'none',
              }}
              id="curp"
              name="curp"
              autoComplete="off"
              placeholder="18 characters"
              value={form.curp}
              onChange={handleChange}
              disabled={loading}
              maxLength={18}
            />
          </div>
        </div>

        <div className="field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileIcon size={20} /> Birth Certificate*
          </label>
          <div style={{ position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
                opacity: 0.85,
              }}>
              <FileIcon size={20} />
            </div>
            <input
              style={{
                width: '100%',
                padding: '12px 14px 12px 44px',
                border: '1px solid var(--stroke)',
                borderRadius: 10,
                background: '#fffef7',
                outline: 'none',
              }}
              id="birth_certificate"
              name="birth_certificate"
              autoComplete="off"
              placeholder="Document reference/URL"
              value={form.birth_certificate}
              onChange={handleChange}
              disabled={loading}
              maxLength={255}
            />
          </div>
        </div>

        <div className="field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CertificateIcon size={20} /> Previous Certificate*
          </label>
          <div style={{ position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
                opacity: 0.85,
              }}>
              <CertificateIcon size={20} />
            </div>
            <input
              style={{
                width: '100%',
                padding: '12px 14px 12px 44px',
                border: '1px solid var(--stroke)',
                borderRadius: 10,
                background: '#fffef7',
                outline: 'none',
              }}
              id="prior_certificate"
              name="prior_certificate"
              autoComplete="off"
              placeholder="Document reference/URL"
              value={form.prior_certificate}
              onChange={handleChange}
              disabled={loading}
              maxLength={255}
            />
          </div>
        </div>

        <div className="field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <HomeIcon size={20} /> Address*
          </label>
          <div style={{ position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
                opacity: 0.85,
              }}>
              <HomeIcon size={20} />
            </div>
            <input
              style={{
                width: '100%',
                padding: '12px 14px 12px 44px',
                border: '1px solid var(--stroke)',
                borderRadius: 10,
                background: '#fffef7',
                outline: 'none',
              }}
              id="address"
              name="address"
              autoComplete="off"
              placeholder="Street, city, state"
              value={form.address}
              onChange={handleChange}
              disabled={loading}
              maxLength={160}
            />
          </div>
        </div>

        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BankIcon size={20} /> CLABE (18 digits)*
          </label>
          <div style={{ position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
                opacity: 0.85,
              }}>
              <BankIcon size={20} />
            </div>
            <input
              style={{
                width: '100%',
                padding: '12px 14px 12px 44px',
                border: '1px solid var(--stroke)',
                borderRadius: 10,
                background: '#fffef7',
                outline: 'none',
              }}
              id="clabe"
              name="clabe"
              autoComplete="off"
              placeholder="##################"
              value={form.clabe}
              onChange={handleChange}
              disabled={loading}
              maxLength={18}
            />
          </div>
        </div>
      </div>

      <div
        className="form-actions"
        style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
        <button
          type="button"
          className="btn-primary"
          onClick={handleRegister}
          disabled={loading}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          {loading ? <Spinner /> : <PlusIcon />}
          Register Student
        </button>
      </div>

      {registeredMatricula && (
        <div className="form" style={{ marginTop: 12 }}>
          <div
            className="hint"
            style={{
              borderRadius: 12,
              background: '#fffaf0',
              border: '1px solid var(--stroke)',
              padding: '12px 14px',
              fontWeight: 700,
              color: '#0f5132',
              textAlign: 'center',
            }}>
            🎓 Student registered
            {registeredMatricula !== 'success' && (
              <>
                {' '}
                — Student ID: <b>{registeredMatricula}</b>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
