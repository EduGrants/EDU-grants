import React, { useState, useCallback, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { useApi, useAccount, useAlert } from '@gear-js/react-hooks';
import { web3Enable, web3FromSource } from '@polkadot/extension-dapp';
import { TransactionBuilder } from 'sails-js';
import { Program, Service } from '@/hocs/lib';

const spin = keyframes`to { transform: rotate(360deg); }`;

const Icon = styled.svg<{size?: number}>`
  width: ${({size}) => size ?? 22}px;
  height: ${({size}) => size ?? 22}px;
  fill: none;
  stroke: #5b5335;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
`;

const WalletIcon = (p:any)=>(
  <Icon viewBox="0 0 24 24" {...p}>
    <path d="M3 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2h-5a3 3 0 0 0 0 6h5v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zM17 13a1 1 0 1 1 0-2h5v2h-5z"/>
  </Icon>
);
const IdIcon = (p:any)=>(
  <Icon viewBox="0 0 24 24" {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2"/>
    <path d="M7 9h6M7 13h4"/>
  </Icon>
);
const BankIcon = (p:any)=>(
  <Icon viewBox="0 0 24 24" {...p}>
    <path d="M3 10h18"/>
    <path d="M4 10v8h16v-8"/>
    <path d="M12 4l8 6H4l8-6z"/>
    <path d="M8 14h1M11.5 14h1M15 14h1"/>
  </Icon>
);
const PlusIcon = (p:any)=>(<Icon viewBox="0 0 24 24" {...p}><path d="M12 5v14M5 12h14"/></Icon>);

const Spinner = styled.div`
  width: 18px; height: 18px;
  border: 2px solid #3b2f00;
  border-top-color: transparent;
  border-radius: 50%;
  animation: ${spin} .8s linear infinite;
`;

export const RegisterInvestor: React.FC = () => {
  const { account } = useAccount();
  const alert = useAlert();
  const { api, isApiReady } = useApi();

  const [form, setForm] = useState({ rfc: '', clabe: '' });
  const [loading, setLoading] = useState(false);
  const [investorId, setInvestorId] = useState<null | string>(null);

  useEffect(() => { void web3Enable('EduGrants RegisterInvestor dApp'); }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'rfc') {
      setForm((f) => ({ ...f, rfc: value.toUpperCase() }));
    } else if (name === 'clabe') {
      setForm((f) => ({ ...f, clabe: value.replace(/[^\d]/g, '') }));
    }
  };

  const isRfcOk = (rfc: string) => {
    const RFC = rfc.trim().toUpperCase();
    return /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{2,3}$/.test(RFC) && (RFC.length === 12 || RFC.length === 13);
  };

  const handleRegister = useCallback(async () => {
    setInvestorId(null);
    if (!account) { alert.error('Connect your wallet first.'); return; }
    if (!isApiReady) { alert.error('The node is not ready yet.'); return; }

    const rfc = form.rfc.trim().toUpperCase();
    const clabe = form.clabe.trim();

    if (!rfc || !clabe) { alert.error('RFC and CLABE are required.'); return; }
    if (!isRfcOk(rfc)) { alert.error('Invalid RFC. Check the format.'); return; }
    if (!/^\d{18}$/.test(clabe)) { alert.error('CLABE must have 18 digits.'); return; }

    try {
      const svc = new Service(new Program(api, import.meta.env.VITE_PROGRAM_ID));
      const tx: TransactionBuilder<unknown> = svc.registerInvestor(rfc, clabe);

      setLoading(true);
      const { signer } = await web3FromSource(account.meta.source);
      tx.withAccount(account.decodedAddress, { signer });

      await tx.calculateGas();
      const { blockHash, response } = await tx.signAndSend();
      alert.info(`Included in block ${blockHash}`);

      const result = await response();

      let returnedId: string | null = null;
      if (result && typeof result === 'object' && 'InvestorRegistered' in result) {
        // @ts-ignore
        returnedId = result.InvestorRegistered?.toString?.() ?? String(result.InvestorRegistered);
      }

      setInvestorId(returnedId || 'success');
      alert.success(returnedId ? `Investor registered. ID: ${returnedId}` : 'Investor registered.');

      setForm({ rfc: '', clabe: '' });
    } catch (e) {
      alert.error('Investor registration failed');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [account, alert, api, form, isApiReady]);

  return (
    <div className="panel form" style={{ width: '100%' }}>
      <div className="panel-header">
        <h3 className="panel-title" style={{ display:'flex', alignItems:'center', gap:8 }}>
          <WalletIcon size={22}/> Register investor
        </h3>
        <span className="muted">Unique RFC and CLABE for fund distribution</span>
      </div>

      <div className="form-grid">
        <div className="field">
          <label style={{ display:'flex', alignItems:'center', gap:8 }}>
            <IdIcon size={20}/> RFC*
          </label>
          <div style={{ position:'relative' }}>
            <div style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', pointerEvents:'none', opacity:.85 }}>
              <IdIcon size={20}/>
            </div>
            <input
              name="rfc"
              autoComplete="off"
              placeholder="RFC (12–13 characters)"
              value={form.rfc}
              onChange={handleChange}
              disabled={loading}
              maxLength={13}
              style={{ width:'100%', padding:'12px 14px 12px 44px', border:'1px solid var(--stroke)', borderRadius:10, background:'#fffef7', outline:'none', textTransform:'uppercase' }}
            />
          </div>
        </div>

        <div className="field">
          <label style={{ display:'flex', alignItems:'center', gap:8 }}>
            <BankIcon size={20}/> CLABE (18 digits)*
          </label>
          <div style={{ position:'relative' }}>
            <div style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', pointerEvents:'none', opacity:.85 }}>
              <BankIcon size={20}/>
            </div>
            <input
              name="clabe"
              autoComplete="off"
              placeholder="##################"
              value={form.clabe}
              onChange={handleChange}
              disabled={loading}
              maxLength={18}
              inputMode="numeric"
              style={{ width:'100%', padding:'12px 14px 12px 44px', border:'1px solid var(--stroke)', borderRadius:10, background:'#fffef7', outline:'none' }}
            />
          </div>
        </div>
      </div>

      <div className="form-actions" style={{ display:'flex', alignItems:'center', gap:12, justifyContent:'flex-end', marginTop:8 }}>
        <button type="button" className="btn-primary" onClick={handleRegister} disabled={loading} style={{ display:'inline-flex', alignItems:'center', gap:10 }}>
          {loading ? <Spinner/> : <PlusIcon/>}
          Register investor
        </button>
      </div>

      {investorId && (
        <div className="form" style={{ marginTop:12 }}>
          <div
            className="hint"
            style={{
              borderRadius:12,
              background:'#fffaf0',
              border:'1px solid var(--stroke)',
              padding:'12px 14px',
              fontWeight:700,
              color:'#0f5132',
              textAlign:'center'
            }}
          >
            💼 Investor registered
            {investorId !== 'success' && <> — ID: <b>{investorId}</b></>}
          </div>
        </div>
      )}
    </div>
  );
};
