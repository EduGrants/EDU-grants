import React, { useMemo, useState } from 'react';
import './dashboard.css';
import Logo from '../../../public/logo.jpeg';
import { Wallet } from '@gear-js/wallet-connect';
import { RegisterStudent } from './RegisterStudent';
import { StudentsTable } from './StudentsList';
import { QueryProcesses } from './ProcessList';
import { QueryOverviewPanel } from './OverviewPanel';
import { CommitteePanel } from './CommitteePanel';
import { UniversityPanel } from './UniversityPanel';
import { InvestorPanel } from './InvestorPanel';
import { AddIncome } from './AddIncome';
import { AddExpense } from './AddExpense';
import { AuditPanel } from './AuditPanel';

const Icon = ({ d, className = 'icon-md' }: { d: string; className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="#5b5335"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const IncomeIcon = (props: any) => (
  <svg
    viewBox="0 0 24 24"
    className={props.className || 'icon-lg'}
    fill="none"
    stroke="#2b572a"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round">
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <circle cx="12" cy="12" r="3" />
    <path d="M7 9h1M16 9h1M7 15h1M16 15h1" />
  </svg>
);

const ExpenseIcon = (props: any) => (
  <svg
    viewBox="0 0 24 24"
    className={props.className || 'icon-lg'}
    fill="none"
    stroke="#7b1b1b"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round">
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <circle cx="12" cy="12" r="3" />
    <path d="M7 12h10" />
  </svg>
);

const ArrowsIcon = (props: any) => (
  <svg
    viewBox="0 0 24 24"
    className={props.className || 'icon-md'}
    fill="none"
    stroke="#5b5335"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round">
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
);

const SearchIcon = ({ className = 'icon-lg' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3" />
  </svg>
);
const PlusIcon = ({ className = 'icon-lg' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="M11 11V6h2v5h5v2h-5v5h-2v-5H6v-2h5z" />
  </svg>
);
const FilePlusIcon = ({ className = 'icon-lg' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
    <path d="M12 11v6M9 14h6" />
  </svg>
);
const ForwardIcon = ({ className = 'icon-lg' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="M7 7h6a5 5 0 0 1 0 10H7" />
    <path d="M10 10l-3-3 3-3" />
  </svg>
);
const LockIcon = ({ className = 'icon-lg' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="M17 11V8a5 5 0 1 0-10 0v3" />
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M12 16v3" />
  </svg>
);
const BellIcon = ({ className = 'icon-lg' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="M12 22a2 2 0 0 0 2-2H10a2 2 0 0 0 2 2zm6-6V11a6 6 0 1 0-12 0v5L4 18v2h16v-2l-2-2z" />
  </svg>
);

const OverviewIcon = ({ className = 'icon-md' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="M3 3h7v7H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 14h7v7H3z" />
  </svg>
);
const StudentsIcon = ({ className = 'icon-md' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="M3 7l9-4 9 4-9 4-9-4z" />
    <path d="M21 10v6M3 10v6" />
    <path d="M7 15c2 2 8 2 10 0" />
  </svg>
);
const ProcessIcon = ({ className = 'icon-md' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="M4 4h7v7H4zM13 4h7v5h-7zM13 13h7v7h-7zM4 13h7v7H4z" />
  </svg>
);
const MoneyIcon = ({ className = 'icon-md' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <circle cx="12" cy="12" r="3" />
    <path d="M7 12h1M16 12h1" />
  </svg>
);

const CommitteeIcon = ({ className = 'icon-md' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4z" />
    <path d="M2 22a8 8 0 0 1 16 0z" />
    <circle cx="19" cy="7" r="3" />
  </svg>
);
const UniversityIcon = ({ className = 'icon-md' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="M2 7l10-5 10 5-10 5z" />
    <path d="M4 10v6l8 4 8-4v-6" />
  </svg>
);
const InvestorIcon = ({ className = 'icon-md' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <circle cx="12" cy="12" r="3" />
    <path d="M6 9h1M17 9h1M6 15h1M17 15h1" />
  </svg>
);
const AuditIcon = ({ className = 'icon-md' }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="M3 3h14v18H3z" />
    <path d="M7 7h6M7 11h6M7 15h4" />
    <path d="M21 21l-4-4" />
  </svg>
);

type MainTab = 'overview' | 'students' | 'process' | 'moves' | 'committee' | 'university' | 'investor' | 'audit';

const MOCK_STUDENTS = [
  {
    matricula: 1,
    curp: 'CURP010101HDFRRL01',
    birth_certificate: 'birth_01.pdf',
    prior_certificate: 'prev_cert_01.pdf',
    address: 'CDMX',
    clabe: '012345678901234567',
    docs: 3,
    state: 'Registered',
  },
  {
    matricula: 2,
    curp: 'CURP020202MDFRRL02',
    birth_certificate: 'birth_02.pdf',
    prior_certificate: 'prev_cert_02.pdf',
    address: 'GDL',
    clabe: '002345678901234567',
    docs: 5,
    state: 'InReview',
  },
];

function Dashboard() {
  const [activeTab, setActiveTab] = useState<MainTab>('students');
  const [query, setQuery] = useState('');
  const [network, setNetwork] = useState('Testnet');
  const [students, setStudents] = useState(MOCK_STUDENTS);
  const [activeForm, setActiveForm] = useState<'income' | 'expense'>('income');

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        String(s.matricula).includes(q) ||
        s.curp.toLowerCase().includes(q) ||
        s.clabe.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q),
    );
  }, [students, query]);

  function addDoc(matricula: number) {
    setStudents((prev) => prev.map((s) => (s.matricula === matricula ? { ...s, docs: s.docs + 1 } : s)));
  }
  function advance(matricula: number) {
    setStudents((prev) => prev.map((s) => (s.matricula === matricula ? { ...s, state: 'InReview' } : s)));
  }
  function closeIfFinal(matricula: number) {
    setStudents((prev) =>
      prev.map((s) => (s.matricula === matricula && s.state === 'Final' ? { ...s, state: 'Closed' } : s)),
    );
  }

  return (
    <div className="app">
      <header className="topbar full">
        <div className="brand">
          <img src={Logo} alt="Logo" className="logo-img" />
          <span className="brand-name">Dashboard</span>
        </div>

        <select className="network" value={network} onChange={(e) => setNetwork(e.target.value)}>
          <option>Mainnet</option>
          <option>Testnet</option>
        </select>

        <div className="search">
          <SearchIcon />
          <input
            placeholder="Search by CURP, registration, RFC, CLABE…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="quick-actions">
          <button className="icon-btn" onClick={() => setActiveTab('students')} title="New student">
            <PlusIcon />
            <span className="icon-btn-label">New</span>
          </button>
          <button
            className="icon-btn"
            onClick={() => filteredStudents[0] && addDoc(filteredStudents[0].matricula)}
            title="Attach document">
            <FilePlusIcon />
            <span className="icon-btn-label">Attach</span>
          </button>
          <button
            className="icon-btn"
            onClick={() => filteredStudents[0] && advance(filteredStudents[0].matricula)}
            title="Advance process">
            <ForwardIcon />
            <span className="icon-btn-label">Advance</span>
          </button>
          <button
            className="icon-btn"
            onClick={() => filteredStudents[0] && closeIfFinal(filteredStudents[0].matricula)}
            title="Close process">
            <LockIcon />
            <span className="icon-btn-label">Close</span>
          </button>
        </div>

        <button className="bell" aria-label="Notifications">
          <BellIcon />
        </button>
        <Wallet />
      </header>

      <nav className="tabs full tabs-pills">
        <button className={activeTab === 'overview' ? 'active' : ''} onClick={() => setActiveTab('overview')}>
          <OverviewIcon />
          <span>Overview</span>
        </button>
        <button className={activeTab === 'students' ? 'active' : ''} onClick={() => setActiveTab('students')}>
          <StudentsIcon />
          <span>Students</span>
        </button>
        <button className={activeTab === 'process' ? 'active' : ''} onClick={() => setActiveTab('process')}>
          <ProcessIcon />
          <span>Processes</span>
        </button>
        <button className={activeTab === 'moves' ? 'active' : ''} onClick={() => setActiveTab('moves')}>
          <MoneyIcon />
          <span>Transactions</span>
        </button>

        <button className={activeTab === 'committee' ? 'active' : ''} onClick={() => setActiveTab('committee')}>
          <CommitteeIcon />
          <span>Committee</span>
        </button>
        <button className={activeTab === 'university' ? 'active' : ''} onClick={() => setActiveTab('university')}>
          <UniversityIcon />
          <span>University</span>
        </button>
        <button className={activeTab === 'investor' ? 'active' : ''} onClick={() => setActiveTab('investor')}>
          <InvestorIcon />
          <span>Investor</span>
        </button>
        <button className={activeTab === 'audit' ? 'active' : ''} onClick={() => setActiveTab('audit')}>
          <AuditIcon />
          <span>Audit</span>
        </button>
      </nav>

      <main className="content fill">
        {activeTab === 'overview' && (
          <section className="scroll-area">
            <QueryOverviewPanel />
          </section>
        )}

        {activeTab === 'students' && (
          <>
            <section className="scroll-area">
              <RegisterStudent />
              <StudentsTable />
            </section>
          </>
        )}

        {activeTab === 'process' && (
          <section className="scroll-area">
            <QueryProcesses />
          </section>
        )}

        {activeTab === 'moves' && (
          <section className="scroll-area">
            <div className="panel">
              <div
                className="panel-header"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MoneyIcon className="icon-md" />
                  Transactions
                </h3>

                <div className="toolbar" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    className={`icon-btn ${activeForm === 'income' ? 'active' : ''}`}
                    onClick={() => setActiveForm('income')}
                    title="Add income">
                    <IncomeIcon />
                    <span className="icon-btn-label">Income</span>
                  </button>

                  <button
                    className={`icon-btn ${activeForm === 'expense' ? 'active' : ''}`}
                    onClick={() => setActiveForm('expense')}
                    title="Add expense">
                    <ExpenseIcon />
                    <span className="icon-btn-label">Expense</span>
                  </button>
                </div>
              </div>

              <div style={{ marginTop: 16 }}>{activeForm === 'income' ? <AddIncome /> : <AddExpense />}</div>
            </div>
          </section>
        )}

        {activeTab === 'committee' && (
          <section className="role-panel-area">
            <CommitteePanel />
          </section>
        )}
        {activeTab === 'university' && (
          <section className="role-panel-area">
            <UniversityPanel />
          </section>
        )}
        {activeTab === 'investor' && (
          <section className="role-panel-area">
            <InvestorPanel />
          </section>
        )}
        {activeTab === 'audit' && (
          <section className="role-panel-area">
            <AuditPanel/>
          </section>
        )}
      </main>
    </div>
  );
}

export { Dashboard };
