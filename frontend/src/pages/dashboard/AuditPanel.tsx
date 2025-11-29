import React, { useCallback, useEffect, useMemo, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { useApi, useAlert } from '@gear-js/react-hooks';
import { web3Enable } from '@polkadot/extension-dapp';
import { Program, Service } from '@/hocs/lib';

type ProcessState = 'Initial' | 'Registered' | 'InReview' | 'Preliminary' | 'Appeal' | 'Final' | 'Closed';

type AmountLike = string | number | bigint;

interface Student {
  matricula: bigint;
  curp: string;
  address: string;
  clabe: string;
  state: ProcessState;
}
interface Income {
  rfc: string;
  amount: AmountLike;
  date: number | bigint;
}
interface Expense {
  matricula: bigint;
  amount: AmountLike;
  date: number | bigint;
  clabe: string;
}
interface ScholarshipProcess {
  matricula: bigint;
  docs: string[];
  state: ProcessState;
  closed: boolean;
}
interface IoScholarshipState {
  students: Student[];
  processes: ScholarshipProcess[];
  incomes: Income[];
  expenses: Expense[];
}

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
  const { size = 20, ...rest } = p;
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
const UsersIcon = () => (
  <Icon>
    <path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </Icon>
);
const FlowIcon = () => (
  <Icon>
    <rect x="3" y="3" width="7" height="7" rx="2" />
    <rect x="14" y="3" width="7" height="7" rx="2" />
    <rect x="14" y="14" width="7" height="7" rx="2" />
    <path d="M10 7h4M17.5 10.5V14" />
  </Icon>
);
const CheckIcon = () => (
  <Icon>
    <path d="M20 6L9 17l-5-5" />
  </Icon>
);
const CoinInIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8" />
    <path d="M8 12h8M12 8v8" />
  </Icon>
);
const CoinOutIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8" />
    <path d="M8 12h8" />
  </Icon>
);
const BalanceIcon = () => (
  <Icon>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="12" cy="12" r="3" />
    <path d="M7 12h1M16 12h1" />
  </Icon>
);
const DocIcon = () => (
  <Icon>
    <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
  </Icon>
);

const toBig = (v: string | number | bigint | undefined) => {
  try {
    return BigInt(String(v ?? 0));
  } catch {
    return 0n;
  }
};
const fmtMoney = (x: bigint) => {
  const abs = x < 0n ? -x : x;
  const units: [bigint, string][] = [
    [1_000_000_000n, 'B'],
    [1_000_000n, 'M'],
    [1_000n, 'K'],
  ];
  for (const [k, suf] of units) if (abs >= k) return `${x / k}${suf}`;
  return x.toString();
};

export const AuditPanel: React.FC<{
  programId?: string;
}> = ({ programId = import.meta.env.VITE_PROGRAM_ID }) => {
  const { api, isApiReady } = useApi();
  const alert = useAlert();

  const [loading, setLoading] = useState(false);
  const [state, setState] = useState<IoScholarshipState | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProcessState | 'All'>('All');

  useEffect(() => {
    void web3Enable('EduGrants Audit');
  }, []);

  const fetchState = useCallback(async () => {
    if (!isApiReady) return;
    setLoading(true);
    try {
      const svc = new Service(new Program(api, programId));
      const st = (await svc.queryState()) as IoScholarshipState;
      setState(st);
    } catch {
      alert.error('Failed to fetch contract state.');
      setState(null);
    } finally {
      setLoading(false);
    }
  }, [api, isApiReady, programId, alert]);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const kpis = useMemo(() => {
    const students = state?.students ?? [];
    const processes = state?.processes ?? [];
    const incomes = state?.incomes ?? [];
    const expenses = state?.expenses ?? [];

    const totalStudents = students.length;
    const closed = processes.filter((p) => p.state === 'Closed').length;
    const open = processes.length - closed;

    const incomeSum = incomes.reduce((acc, i) => acc + toBig(i.amount), 0n);
    const expenseSum = expenses.reduce((acc, e) => acc + toBig(e.amount), 0n);
    const balance = incomeSum - expenseSum;

    const docsTotal = processes.reduce((acc, p) => acc + (p.docs?.length ?? 0), 0);
    const docsAvg = processes.length ? docsTotal / processes.length : 0;

    return {
      totalStudents,
      open,
      closed,
      incomeSum,
      expenseSum,
      balance,
      docsTotal,
      docsAvg,
    };
  }, [state]);

  const findings = useMemo(() => {
    const students = state?.students ?? [];
    const processes = state?.processes ?? [];
    const incomes = state?.incomes ?? [];
    const expenses = state?.expenses ?? [];

    const studentIds = new Set(students.map((s) => s.matricula));
    const processByStudent = new Map(processes.map((p) => [p.matricula, p]));
    const studentsWithoutProcess = students.filter((s) => !processByStudent.has(s.matricula)).map((s) => s.matricula);

    const processesWithoutDocs = processes.filter((p) => (p.docs?.length ?? 0) === 0).map((p) => p.matricula);

    const orphanExpenses = expenses.filter((e) => !studentIds.has(e.matricula));
    const negativeIncomes = incomes.filter((i) => toBig(i.amount) < 0n);
    const negativeExpenses = expenses.filter((e) => toBig(e.amount) < 0n);

    const highThreshold = 1_000_000n;
    const highIncomes = incomes.filter((i) => toBig(i.amount) > highThreshold);
    const highExpenses = expenses.filter((e) => toBig(e.amount) > highThreshold);

    const docCounts = new Map<string, number>();
    for (const p of processes) for (const d of p.docs ?? []) docCounts.set(d, (docCounts.get(d) ?? 0) + 1);
    const duplicateDocs = [...docCounts.entries()].filter(([, c]) => c > 1).map(([d]) => d);

    return {
      studentsWithoutProcess,
      processesWithoutDocs,
      orphanExpenses,
      negativeIncomes,
      negativeExpenses,
      highIncomes,
      highExpenses,
      duplicateDocs,
    };
  }, [state]);

  const recent = useMemo(() => {
    const list = [...(state?.processes ?? [])];

    list.sort((a, b) => (a.matricula === b.matricula ? 0 : a.matricula < b.matricula ? 1 : -1));
    let filtered = list;
    if (statusFilter !== 'All') filtered = filtered.filter((p) => p.state === statusFilter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      filtered = filtered.filter((p) => String(p.matricula).includes(q) || p.state.toLowerCase().includes(q));
    }
    return filtered.slice(0, 12);
  }, [state, query, statusFilter]);

  return (
    <section className="scroll-area">
      <div className="grid kpi-grid">
        <div className="kpi">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <UsersIcon /> Participants
          </div>
          <div className="kpi-value">{kpis.totalStudents}</div>
        </div>

        <div className="kpi">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FlowIcon /> Open Cases
          </div>
          <div className="kpi-value">{kpis.open}</div>
        </div>

        <div className="kpi">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckIcon /> Closed Cases
          </div>
          <div className="kpi-value">{kpis.closed}</div>
        </div>

        <div className="kpi">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CoinInIcon /> Total Inflows
          </div>
          <div className="kpi-value">{fmtMoney(kpis.incomeSum)}</div>
        </div>

        <div className="kpi">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CoinOutIcon /> Total Outflows
          </div>
          <div className="kpi-value">{fmtMoney(kpis.expenseSum)}</div>
        </div>

        <div className="kpi">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BalanceIcon /> Net Balance
          </div>
          <div className="kpi-value">{fmtMoney(kpis.balance)}</div>
        </div>

        <div className="kpi">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <DocIcon /> Evidence Uploaded
          </div>
          <div className="kpi-value">{kpis.docsTotal}</div>
          <div className="kpi-subtle">Avg: {kpis.docsAvg.toFixed(1)} per case</div>
        </div>

        <div className="kpi" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <button onClick={fetchState} className="btn-primary" style={{ alignSelf: 'center' }} disabled={loading}>
            {loading ? <Spinner /> : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 12 }}>
        <div className="panel-header">
          <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FlowIcon /> Audit Findings
          </h3>
          <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {loading ? <Spinner /> : null}
          </span>
        </div>
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="panel soft" style={{ padding: 12 }}>
            <div className="panel-title" style={{ marginBottom: 8, fontWeight: 600 }}>
              Data Integrity
            </div>
            <ul className="list">
              <li>
                Students without process: <b>{findings.studentsWithoutProcess.length}</b>
              </li>
              <li>
                Processes without evidence: <b>{findings.processesWithoutDocs.length}</b>
              </li>
              <li>
                Duplicate documents: <b>{findings.duplicateDocs.length}</b>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 12 }}>
        <div className="panel-header" style={{ gap: 12 }}>
          <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FlowIcon /> Recent Activity
          </h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginLeft: 'auto' }}>
            <input
              placeholder="Search by id or status"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input"
            />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="input">
              <option value="All">All</option>
              <option value="Initial">Initial</option>
              <option value="Registered">Registered</option>
              <option value="InReview">InReview</option>
              <option value="Preliminary">Preliminary</option>
              <option value="Appeal">Appeal</option>
              <option value="Final">Final</option>
              <option value="Closed">Closed</option>
            </select>
            <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {loading ? <Spinner /> : null}
              {recent.length} items
            </span>
          </div>
        </div>

        <div className="timeline">
          {recent.length === 0 && (
            <div className="t-item">
              <span className="dot" /> No recent activity.
            </div>
          )}
          {recent.map((p) => (
            <div key={String(p.matricula) + p.state} className="t-item">
              <span className="dot" />
              <span className="mono">#{String(p.matricula)}</span>&nbsp;—&nbsp;
              <span>ProcessAdvanced(</span>
              <b>{p.state}</b>
              <span>)</span>
              {p.state === 'Closed' ? (
                <>
                  {' '}
                  — <span className="badge badge-Closed">Closed</span>
                </>
              ) : (
                <>
                  {' '}
                  — <span className={`badge badge-${p.state}`}>{p.state}</span>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
