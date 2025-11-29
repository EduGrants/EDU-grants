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

const UniversityIcon = (p:any)=>(
  <Icon viewBox="0 0 24 24" {...p}>
    <path d="M2 7l10-5 10 5-10 5-10-5z"/>
    <path d="M4 10v6l8 4 8-4v-6"/>
  </Icon>
);
const IdIcon = (p:any)=>(
  <Icon viewBox="0 0 24 24" {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2"/>
    <path d="M7 9h6M7 13h4"/>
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

export const RegisterUniversity: React.FC = () => {
  const { account } = useAccount();
  const alert = useAlert();
  const { api, isApiReady } = useApi();

  const [form, setForm] = useState({ rfc: '' });
  const [loading, setLoading] = useState(false);
  const [universityId, setUniversityId] = useState<null | string>(null);

  useEffect(() => { void web3Enable('EduGrants RegisterUniversity dApp'); }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setForm({ rfc: value.toUpperCase() });
  };

  const isRfcOk = (rfc: string) => {
    const RFC = rfc.trim().toUpperCase();
    return /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{2,3}$/.test(RFC) && (RFC.length === 12 || RFC.length === 13);
  };

  const handleRegister = useCallback(async () => {
    setUniversityId(null);

    if (!account) { alert.error('Connect your wallet first.'); return; }
    if (!isApiReady) { alert.error('The node is not ready yet.'); return; }

    const rfc = form.rfc.trim().toUpperCase();
    if (!rfc) { alert.error('RFC is required.'); return; }
    if (!isRfcOk(rfc)) { alert.error('Invalid RFC. Check the format.'); return; }

    try {
      const svc = new Service(new Program(api, import.meta.env.VITE_PROGRAM_ID));
      const tx: TransactionBuilder<unknown> = svc.registerUniversity(rfc);

      setLoading(true);
      const { signer } = await web3FromSource(account.meta.source);
      tx.withAccount(account.decodedAddress, { signer });

      await tx.calculateGas();
      const { blockHash, response } = await tx.signAndSend();

      alert.info(`Included in block ${blockHash}`);
      const result = await response();

      let returnedId: string | null = null;
      if (result && typeof result === 'object' && 'UniversityRegistered' in result) {
        // @ts-ignore
        returnedId = result.UniversityRegistered?.toString?.() ?? String(result.UniversityRegistered);
      }

      setUniversityId(returnedId || 'success');
      alert.success(returnedId ? `University registered. ID: ${returnedId}` : 'University registered.');

      setForm({ rfc: '' });
    } catch (e) {
      alert.error('University registration failed');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [account, alert, api, form, isApiReady]);

  return (
    <div className="panel form" style={{ width: '100%' }}>
      <div className="panel-header">
        <h3 className="panel-title" style={{ display:'flex', alignItems:'center', gap:8 }}>
          <UniversityIcon size={22}/> Register university
        </h3>
        <span className="muted">Enter the institution’s unique RFC</span>
      </div>

      <div className="form-grid">
        <div className="field" style={{ gridColumn:'1 / -1' }}>
          <label style={{ display:'flex', alignItems:'center', gap:8 }}>
            <IdIcon size={20}/> RFC*
          </label>
          <div style={{ position:'relative' }}>
            <div style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', pointerEvents:'none', opacity:.85 }}>
              <IdIcon size={20}/>
            </div>
            <input
              style={{ width:'100%', padding:'12px 14px 12px 44px', border:'1px solid var(--stroke)', borderRadius:10, background:'#fffef7', outline:'none', textTransform:'uppercase' }}
              name="rfc"
              autoComplete="off"
              placeholder="University RFC (12–13 characters)"
              value={form.rfc}
              onChange={handleChange}
              disabled={loading}
              maxLength={13}
            />
          </div>
        </div>
      </div>

      <div className="form-actions" style={{ display:'flex', alignItems:'center', gap:12, justifyContent:'flex-end', marginTop:8 }}>
        <button type="button" className="btn-primary" onClick={handleRegister} disabled={loading} style={{ display:'inline-flex', alignItems:'center', gap:10 }}>
          {loading ? <Spinner/> : <PlusIcon/>}
          Register university
        </button>
      </div>

      {universityId && (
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
            🏛️ University registered
            {universityId !== 'success' && <> — ID: <b>{universityId}</b></>}
          </div>
        </div>
      )}
    </div>
  );
};
