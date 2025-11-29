import React, { useCallback, useEffect, useMemo, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { useAccount, useApi, useAlert } from '@gear-js/react-hooks';
import { web3Enable, web3FromSource } from '@polkadot/extension-dapp';
import { Program, Service, IoScholarshipState, Student } from '@/hocs/lib';

type ProcessState = 'Initial' | 'Registered' | 'InReview' | 'Preliminary' | 'Appeal' | 'Final' | 'Closed';

const VALID_TRANSITIONS: Record<ProcessState, ProcessState[]> = {
  Initial: ['Registered'],
  Registered: ['InReview'],
  InReview: ['Preliminary'],
  Preliminary: ['Appeal', 'Final'],
  Appeal: ['Final'],
  Final: ['Closed'],
  Closed: [],
};

const spin = keyframes`to { transform: rotate(360deg); }`;
const Spinner = styled.div`
  width: 18px;
  height: 18px;
  border: 2px solid #5b5335;
  border-top-color: transparent;
  border-radius: 50%;
  animation: ${spin} 0.8s linear infinite;
`;

const Icon = (p: React.SVGProps<SVGSVGElement> & { size?: number }) => {
  const { size = 18, ...rest } = p;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#5b5335"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
    />
  );
};
const FilePlus = ({ size = 18 }) => (
  <Icon size={size}>
    <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
    <path d="M12 11v6M9 14h6" />
  </Icon>
);
const Forward = ({ size = 18 }) => (
  <Icon size={size}>
    <path d="M7 7h6a5 5 0 0 1 0 10H7" />
    <path d="M10 10l-3-3 3-3" />
  </Icon>
);
const Lock = ({ size = 18 }) => (
  <Icon size={size}>
    <path d="M17 11V8a5 5 0 1 0-10 0v3" />
    <rect x="5" y="11" width="14" height="10" rx="2" />
  </Icon>
);

export const StudentsTable: React.FC<{
  searchTerm?: string;
  programId?: string;
}> = ({ searchTerm = '', programId = import.meta.env.VITE_PROGRAM_ID }) => {
  const { api, isApiReady } = useApi();
  const { account } = useAccount();
  const alert = useAlert();

  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);

  useEffect(() => {
    void web3Enable('EduGrants QueryStudentsTable');
  }, []);

  const fetchStudents = useCallback(async () => {
    if (!isApiReady || !api || !programId) return;
    setLoading(true);
    try {
      const svc = new Service(new Program(api, programId));
      const st = await svc.queryState();
      const data = (st as unknown as IoScholarshipState)?.students ?? [];
      setStudents(data);
    } catch (e) {
      console.error(e);
      alert.error('Failed to fetch students list.');
      setStudents([]);
    } finally {
      setLoading(false);
    }
  }, [api, isApiReady, programId, alert]);

  useEffect(() => {
    void fetchStudents();
  }, [fetchStudents]);

  const handleAddDoc = useCallback(
    async (matricula: Student['matricula']) => {
      if (!account) return alert.error('Connect your wallet.');
      if (!isApiReady || !api || !programId) return;
      try {
        const { signer } = await web3FromSource(account.meta.source);
        const program = new Program(api, programId);
        const svc = new Service(program);
        const tx = svc.addDocumentation(matricula, `doc_${Date.now()}`);
        tx.withAccount(account.decodedAddress, { signer });
        await tx.calculateGas();
        const { response } = await tx.signAndSend();
        await response();
        alert.success('Document attached.');
        fetchStudents();
      } catch (e) {
        console.error(e);
        alert.error('Failed to attach document.');
      }
    },
    [account, api, programId, isApiReady, alert, fetchStudents],
  );

  const handleAdvance = useCallback(
    async (s: Student) => {
      if (!account) return alert.error('Connect your wallet.');
      if (!isApiReady || !api || !programId) return;
      const nexts = VALID_TRANSITIONS[s.state] || [];
      if (!nexts.length) return;
      const next = nexts[0];
      try {
        const { signer } = await web3FromSource(account.meta.source);
        const svc = new Service(new Program(api, programId));
        const tx = svc.advanceProcess(s.matricula, next);
        tx.withAccount(account.decodedAddress, { signer });
        await tx.calculateGas();
        const { response } = await tx.signAndSend();
        await response();
        alert.success(`Process advanced to ${next}.`);
        fetchStudents();
      } catch (e) {
        console.error(e);
        alert.error('Failed to advance process.');
      }
    },
    [account, api, programId, isApiReady, alert, fetchStudents],
  );

  const handleClose = useCallback(
    async (s: Student) => {
      if (!account) return alert.error('Connect your wallet.');
      if (!isApiReady || !api || !programId) return;
      if (s.state !== 'Final') return alert.error("The process must be in 'Final' state.");
      try {
        const { signer } = await web3FromSource(account.meta.source);
        const svc = new Service(new Program(api, programId));
        const tx = svc.closeProcess(s.matricula);
        tx.withAccount(account.decodedAddress, { signer });
        await tx.calculateGas();
        const { response } = await tx.signAndSend();
        await response();
        alert.success('Process closed.');
        fetchStudents();
      } catch (e) {
        console.error(e);
        alert.error('Failed to close process.');
      }
    },
    [account, api, programId, isApiReady, alert, fetchStudents],
  );

  const filtered = useMemo(() => {
    const q = (searchTerm || '').trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        String(s.matricula).includes(q) ||
        s.curp.toLowerCase().includes(q) ||
        (s.clabe || '').toLowerCase().includes(q) ||
        (s.address || '').toLowerCase().includes(q),
    );
  }, [students, searchTerm]);

  return (
    <div className="panel" style={{ width: '100%' }}>
      <div className="panel-header">
        <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          Students
        </h3>
        <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          {loading ? <Spinner /> : null}
          {filtered.length ?? ''} results
        </span>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Enrollment</th>
              <th>CURP</th>
              <th>Birth Cert</th>
              <th>Prior Cert</th>
              <th>Address</th>
              <th>CLABE</th>
              <th>Docs</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filtered.map((s) => {
              const nexts = VALID_TRANSITIONS[s.state] || [];
              const canAdvance = nexts.length > 0;
              const canClose = s.state === 'Final';
              return (
                <tr key={String(s.matricula)}>
                  <td>{String(s.matricula)}</td>
                  <td className="mono">{s.curp}</td>
                  <td className="mono">{s.birth_certificate}</td>
                  <td className="mono">{s.prior_certificate}</td>
                  <td>{s.address}</td>
                  <td className="mono">{s.clabe}</td>
                  <td>{s.docs?.length || 0}</td>
                  <td>
                    <span className={`badge badge-${s.state}`}>{s.state}</span>
                  </td>
                  <td className="row-actions">
                    <button onClick={() => handleAddDoc(s.matricula)}>
                      <FilePlus /> Attach
                    </button>
                    <button
                      className="primary"
                      disabled={!canAdvance}
                      onClick={() => handleAdvance(s)}
                      title={canAdvance ? `Next: ${nexts[0]}` : 'No transition'}>
                      <Forward /> Advance
                    </button>
                    <button disabled={!canClose} onClick={() => handleClose(s)} title="Close process">
                      <Lock /> Close
                    </button>
                  </td>
                </tr>
              );
            })}

            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="empty">
                  No results
                </td>
              </tr>
            )}

            {loading && students.length === 0 && (
              <tr>
                <td colSpan={9} className="empty">
                  Loading…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
