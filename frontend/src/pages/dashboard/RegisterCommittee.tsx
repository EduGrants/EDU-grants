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

const GroupIcon = (p:any)=>(
  <Icon viewBox="0 0 24 24" {...p}>
    <path d="M16 11a4 4 0 1 0-8 0"/>
    <path d="M2 22a8 8 0 0 1 20 0"/>
    <circle cx="19" cy="8" r="3"/>
  </Icon>
);
const IdIcon = (p:any)=>(
  <Icon viewBox="0 0 24 24" {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2"/>
    <path d="M7 9h6M7 13h4"/>
  </Icon>
);
const HashIcon = (p:any)=>(
  <Icon viewBox="0 0 24 24" {...p}>
    <path d="M5 9h14M5 15h14M9 3L7 21M17 3l-2 18"/>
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

export const RegisterCommittee: React.FC = () => {
  const { account } = useAccount();
  const alert = useAlert();
  const { api, isApiReady } = useApi();

  const [form, setForm] = useState({
    curp: '',
    matricula: '',
  });

  const [loading, setLoading] = useState(false);
  const [assignedMatricula, setAssignedMatricula] = useState<null | string>(null);

  useEffect(() => { void web3Enable('EduGrants RegisterCommittee dApp'); }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'matricula') {
      const digits = value.replace(/[^\d]/g, '');
      setForm(f => ({ ...f, [name]: digits }));
    } else {
      setForm(f => ({ ...f, [name]: value }));
    }
  };

  const handleRegister = useCallback(async () => {
    setAssignedMatricula(null);

    if (!account) { alert.error('Connect your wallet first.'); return; }
    if (!isApiReady) { alert.error('The node is not ready yet.'); return; }

    const curp = form.curp.trim();
    const matriculaStr = form.matricula.trim();
    if (!curp || !matriculaStr) {
      alert.error('CURP and Student ID are required.'); return;
    }
    if (curp.length !== 18) {
      alert.error('CURP must be 18 characters.'); return;
    }
    const matriculaNum = Number(matriculaStr);
    if (!Number.isInteger(matriculaNum) || matriculaNum <= 0) {
      alert.error('Student ID must be a positive integer.'); return;
    }

    try {
      const svc = new Service(new Program(api, import.meta.env.VITE_PROGRAM_ID));
      const tx: TransactionBuilder<unknown> = svc.registerCommittee(curp, BigInt(matriculaNum));

      setLoading(true);
      const { signer } = await web3FromSource(account.meta.source);
      tx.withAccount(account.decodedAddress, { signer });

      await tx.calculateGas();
      const { blockHash, response } = await tx.signAndSend();

      alert.info(`Included in block ${blockHash}`);
      const result = await response();

      let returnedMatricula: string | null = null;
      if (result && typeof result === 'object' && 'CommitteeRegistered' in result) {
        // @ts-ignore
        returnedMatricula = result.CommitteeRegistered?.toString?.() ?? String(result.CommitteeRegistered);
      }

      setAssignedMatricula(returnedMatricula || matriculaStr);
      alert.success(`Committee registered for student ID: ${returnedMatricula || matriculaStr}`);

      setForm({ curp: '', matricula: '' });
    } catch (e) {
      alert.error('Committee registration failed');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [account, alert, api, form, isApiReady]);

  return (
    <div className="panel form" style={{ width: '100%' }}>
      <div className="panel-header">
        <h3 className="panel-title" style={{ display:'flex', alignItems:'center', gap:8 }}>
          <GroupIcon size={22}/> Register committee (by student ID)
        </h3>
        <span className="muted">Assign a committee member to a student</span>
      </div>

      <div className="form-grid">
        <div className="field">
          <label style={{ display:'flex', alignItems:'center', gap:8 }}><IdIcon size={20}/> Committee member CURP*</label>
          <div style={{ position:'relative' }}>
            <div style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', pointerEvents:'none', opacity:.85 }}>
              <IdIcon size={20}/>
            </div>
            <input
              style={{ width:'100%', padding:'12px 14px 12px 44px', border:'1px solid var(--stroke)', borderRadius:10, background:'#fffef7', outline:'none' }}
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
          <label style={{ display:'flex', alignItems:'center', gap:8 }}><HashIcon size={20}/> Student ID*</label>
          <div style={{ position:'relative' }}>
            <div style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', pointerEvents:'none', opacity:.85 }}>
              <HashIcon size={20}/>
            </div>
            <input
              inputMode="numeric"
              style={{ width:'100%', padding:'12px 14px 12px 44px', border:'1px solid var(--stroke)', borderRadius:10, background:'#fffef7', outline:'none' }}
              name="matricula"
              autoComplete="off"
              placeholder="Numbers only"
              value={form.matricula}
              onChange={handleChange}
              disabled={loading}
              maxLength={20}
            />
          </div>
        </div>
      </div>

      <div className="form-actions" style={{ display:'flex', alignItems:'center', gap:12, justifyContent:'flex-end', marginTop:8 }}>
        <button type="button" className="btn-primary" onClick={handleRegister} disabled={loading} style={{ display:'inline-flex', alignItems:'center', gap:10 }}>
          {loading ? <Spinner/> : <PlusIcon/>}
          Register committee
        </button>
      </div>

      {assignedMatricula && (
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
            👥 Committee registered for student ID <b>{assignedMatricula}</b>
          </div>
        </div>
      )}
    </div>
  );
};
