import React, { useCallback, useEffect, useMemo, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { useAccount, useApi, useAlert } from '@gear-js/react-hooks';
import { web3Enable, web3FromSource } from '@polkadot/extension-dapp';
import { Program, Service, IoScholarshipState, Student, ScholarshipProcess } from '@/hocs/lib';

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

export const QueryProcesses: React.FC<{
  searchTerm?: string;
  programId?: string;
}> = ({ searchTerm = '', programId = import.meta.env.VITE_PROGRAM_ID }) => {
  const { api, isApiReady } = useApi();
  const { account } = useAccount();
  const alert = useAlert();

  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [processes, setProcesses] = useState<ScholarshipProcess[]>([]);

  useEffect(() => {
    void web3Enable('EduGrants QueryProcessesKanban');
  }, []);

  const fetchData = useCallback(async () => {
    if (!isApiReady || !api || !programId) return;
    setLoading(true);
    try {
      const svc = new Service(new Program(api, programId));
      const st = await svc.queryState();
      const data = st as unknown as IoScholarshipState;
      setStudents(data.students ?? []);
      setProcesses(data.processes ?? []);
    } catch (e) {
      console.error(e);
      alert.error('Failed to fetch process information.');
      setStudents([]);
      setProcesses([]);
    } finally {
      setLoading(false);
    }
  }, [api, isApiReady, programId, alert]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const cards = useMemo(() => {
    const mapStu = new Map<string, Student>(students.map((s) => [String(s.matricula), s]));
    return processes.map((p) => {
      const s = mapStu.get(String(p.matricula));
      return {
        matricula: p.matricula,
        state: p.state,
        docsCount: (p.docs?.length ?? 0) || (s?.docs?.length ?? 0),
        curp: s?.curp ?? '—',
        address: s?.address ?? '—',
      };
    });
  }, [students, processes]);

  const filtered = useMemo(() => {
    const q = (searchTerm || '').trim().toLowerCase();
    if (!q) return cards;
    return cards.filter(
      (c) =>
        String(c.matricula).includes(q) ||
        (c.curp || '').toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q),
    );
  }, [cards, searchTerm]);

  const columns = useMemo(() => {
    const order: ProcessState[] = ['Registered', 'InReview', 'Preliminary', 'Appeal', 'Final', 'Closed'];
    const groups = new Map<ProcessState, typeof filtered>();
    order.forEach((st) => groups.set(st, []));
    filtered.forEach((c) => {
      const st = (groups.has(c.state) ? c.state : 'Registered') as ProcessState;
      groups.get(st)!.push(c);
    });
    return order.map((st) => ({ state: st, items: groups.get(st)! }));
  }, [filtered]);

  const addDoc = useCallback(
    async (matricula: Student['matricula']) => {
      if (!account) return alert.error('Connect your wallet.');
      if (!isApiReady || !api || !programId) return;
      try {
        const { signer } = await web3FromSource(account.meta.source);
        const svc = new Service(new Program(api, programId));
        const tx = svc.addDocumentation(matricula, `doc_${Date.now()}`);
        tx.withAccount(account.decodedAddress, { signer });
        await tx.calculateGas();
        const { response } = await tx.signAndSend();
        await response();
        alert.success('Document attached.');
        fetchData();
      } catch (e) {
        console.error(e);
        alert.error('Failed to attach document.');
      }
    },
    [account, api, programId, isApiReady, alert, fetchData],
  );

  const advance = useCallback(
    async (matricula: Student['matricula'], current: ProcessState) => {
      if (!account) return alert.error('Connect your wallet.');
      if (!isApiReady || !api || !programId) return;
      const nexts = VALID_TRANSITIONS[current] || [];
      if (!nexts.length) return;
      try {
        const next = nexts[0];
        const { signer } = await web3FromSource(account.meta.source);
        const svc = new Service(new Program(api, programId));
        const tx = svc.advanceProcess(matricula, next);
        tx.withAccount(account.decodedAddress, { signer });
        await tx.calculateGas();
        const { response } = await tx.signAndSend();
        await response();
        alert.success(`Process advanced to ${next}.`);
        fetchData();
      } catch (e) {
        console.error(e);
        alert.error('Failed to advance process.');
      }
    },
    [account, api, programId, isApiReady, alert, fetchData],
  );

  const closeProc = useCallback(
    async (matricula: Student['matricula'], current: ProcessState) => {
      if (!account) return alert.error('Connect your wallet.');
      if (!isApiReady || !api || !programId) return;
      if (current !== 'Final') return alert.error("The process must be in 'Final' state.");
      try {
        const { signer } = await web3FromSource(account.meta.source);
        const svc = new Service(new Program(api, programId));
        const tx = svc.closeProcess(matricula);
        tx.withAccount(account.decodedAddress, { signer });
        await tx.calculateGas();
        const { response } = await tx.signAndSend();
        await response();
        alert.success('Process closed.');
        fetchData();
      } catch (e) {
        console.error(e);
        alert.error('Failed to close process.');
      }
    },
    [account, api, programId, isApiReady, alert, fetchData],
  );

  return (
    <div className="panel" style={{ width: '100%' }}>
      <div className="panel-header">
        <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          Processes
        </h3>
        <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          {loading ? <Spinner /> : null}
          {filtered.length} items
        </span>
      </div>
      <div className="kanban">
        {columns.map((col) => (
          <div key={col.state} className="kanban-col">
            <div className="kanban-col-header">
              <span>{col.state}</span>
              <span className="count">{col.items.length}</span>
            </div>
            <div className="kanban-col-body">
              {col.items.map((card) => {
                const nexts = VALID_TRANSITIONS[card.state] || [];
                const canAdvance = nexts.length > 0;
                const canClose = card.state === 'Final';
                return (
                  <div key={String(card.matricula)} className="k-card">
                    <div className="k-top">
                      <div className="k-id">#{String(card.matricula)}</div>
                      <span className={`badge badge-${card.state}`}>{card.state}</span>
                    </div>
                    <div className="k-curp mono">{card.curp}</div>
                    <div className="k-meta">
                      <span>{card.docsCount} docs</span>
                      <span>{card.address}</span>
                    </div>
                    <div className="k-actions">
                      <button onClick={() => addDoc(card.matricula)}>
                        <FilePlus /> Attach
                      </button>
                      <button
                        className="primary"
                        disabled={!canAdvance}
                        onClick={() => advance(card.matricula, card.state)}
                        title={canAdvance ? `Next: ${nexts[0]}` : 'No transition'}>
                        <Forward /> Advance
                      </button>
                      <button disabled={!canClose} onClick={() => closeProc(card.matricula, card.state)}>
                        <Lock /> Close
                      </button>
                    </div>
                  </div>
                );
              })}
              {col.items.length === 0 && <div className="kanban-empty">Empty</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
