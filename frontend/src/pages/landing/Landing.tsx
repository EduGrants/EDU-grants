import React from 'react';
import './landing.css';
import Logo from '../../../public/logo.jpeg';

type IconName = 'contract' | 'token' | 'shield' | 'dao' | 'mentor' | 'check' | 'bolt' | 'lock' | 'chart';

type IconProps = {
  name: IconName;
  size?: number;
  stroke?: number;
};

type ChipProps = {
  children: React.ReactNode;
};

type CardProps = {
  icon: IconName;
  title: string;
  desc: string;
};

type SectionTitleProps = {
  title: string;
  subtitle?: string;
};

type HeroProps = {
  projectName?: string;
  dashboardHref?: string;
};

function Landing() {
  const Icon: React.FC<IconProps> = ({ name, size = 24, stroke = 1.7 }) => {
    const common = {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: stroke,
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
      'aria-hidden': true as const,
    } satisfies React.SVGProps<SVGSVGElement>;

    switch (name) {
      case 'contract':
        return (
          <svg {...common}>
            <path d="M8 2h8l4 4v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
            <path d="M8 6h8M8 10h8M8 14h5" />
          </svg>
        );
      case 'token':
        return (
          <svg {...common}>
            <circle cx="12" cy="12" r="9" />
            <path d="M8 12h8M12 8v8" />
          </svg>
        );
      case 'shield':
        return (
          <svg {...common}>
            <path d="M12 22s8-4 8-10V6l-8-4-8 4v6c0 6 8 10 8 10z" />
          </svg>
        );
      case 'dao':
        return (
          <svg {...common}>
            <rect x="3" y="3" width="18" height="6" rx="2" />
            <rect x="3" y="15" width="18" height="6" rx="2" />
            <path d="M7 9v6M12 9v6M17 9v6" />
          </svg>
        );
      case 'mentor':
        return (
          <svg {...common}>
            <circle cx="9" cy="8" r="3" />
            <path d="M2 21v-1a6 6 0 0 1 12 0v1" />
            <circle cx="17" cy="7" r="2" />
            <path d="M22 21v-1a5 5 0 0 0-7-4" />
          </svg>
        );
      case 'check':
        return (
          <svg {...common}>
            <path d="M20 6L9 17l-5-5" />
          </svg>
        );
      case 'bolt':
        return (
          <svg {...common}>
            <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
          </svg>
        );
      case 'lock':
        return (
          <svg {...common}>
            <rect x="3" y="10" width="18" height="11" rx="2" />
            <path d="M7 10V7a5 5 0 0 1 10 0v3" />
          </svg>
        );
      case 'chart':
        return (
          <svg {...common}>
            <path d="M3 3v18h18" />
            <rect x="7" y="13" width="3" height="5" />
            <rect x="12" y="8" width="3" height="10" />
            <rect x="17" y="5" width="3" height="13" />
          </svg>
        );
      default:
        return (
          <svg {...common}>
            <circle cx="12" cy="12" r="10" />
          </svg>
        );
    }
  };

  const Chip: React.FC<ChipProps> = ({ children }) => <span className="chip">{children}</span>;

  const Card: React.FC<CardProps> = ({ icon, title, desc }) => (
    <div className="card" role="article" aria-label={title}>
      <div className="icon">
        <Icon name={icon} />
      </div>
      <h3>{title}</h3>
      <p>{desc}</p>
    </div>
  );

  const SectionTitle: React.FC<SectionTitleProps> = ({ title, subtitle }) => (
    <header className="section-title">
      <h2>{title}</h2>
      {subtitle && <p className="subtitle">{subtitle}</p>}
    </header>
  );

  // Navbar
  const Navbar: React.FC = () => (
    <nav className="nav">
      <a className="brand" href="#top">
        <img src={Logo} alt="EduGrants" className="brand-logo" width={32} height={32} />
        <span className="brand-text">EduGrants</span>
      </a>
      <div className="links">
        <a href="#product">Product</a>
        <a href="#how">How</a>
        <a href="#pricing">Pricing</a>
        <a href="#faq">FAQ</a>
      </div>
      <div className="actions">
        <a className="btn secondary" href="#product">
          Demo
        </a>
        <a className="btn primary" href="#cta">
          Get Access
        </a>
      </div>
    </nav>
  );

  // Hero
  const Hero: React.FC<HeroProps> = ({ projectName = 'EduGrants', dashboardHref = '/dashboard' }) => (
    <section className="hero" id="top">
      <div className="hero-bg-gradient" />
      <div className="hero-container">
        <header className="hero-copy">
          <img src={Logo} alt="" className="hero-logo" width={88} height={88} />
          <p className="eyebrow">Introducing</p>
          <h1 className="hero-title">
            <span className="gradient-text">{projectName}</span>
          </h1>
          <p className="hero-sub">
            Tokenized scholarships with milestone contracts, full traceability, and DAO governance.
          </p>
          <div className="hero-actions">
            <a className="btn primary" href={dashboardHref}>
              Go to Dashboard
            </a>
            <a className="btn ghost" href="#cta">
              Get Started
            </a>
          </div>
          <div className="chips">
            <Chip>Soulbound Credentials</Chip>
            <Chip>100% Transparency</Chip>
            <Chip>Incentivized Mentorship</Chip>
          </div>
        </header>
      </div>
    </section>
  );

  // Product Section
  const Product: React.FC = () => {
    const items: CardProps[] = [
      { icon: 'contract', title: 'Milestone Contracts', desc: 'KPIs coded. No ambiguity.' },
      { icon: 'token', title: 'Merit Rewards', desc: 'Tokens + non-transferable credentials.' },
      { icon: 'shield', title: 'Full Traceability', desc: 'Impact and ROI in real time.' },
      { icon: 'mentor', title: 'Incentivized Mentorship', desc: 'Quality guidance gets rewarded.' },
      { icon: 'dao', title: 'DAO Governance', desc: 'Rules and allocations together.' },
      { icon: 'check', title: 'Secure Treasury', desc: 'Multisig & yield with allowlist.' },
    ];
    return (
      <section id="product" className="container">
        <SectionTitle title="Essentials" subtitle="Fewer intermediaries. More merit." />
        <div className="grid three">
          {items.map((it, i) => (
            <Card key={i} {...it} />
          ))}
        </div>
      </section>
    );
  };

  // CTA Section
  const CTA: React.FC = () => (
    <section id="cta" className="container cta">
      <div>
        <h2>Build the Merit Economy</h2>
        <p>Join the early access cohort.</p>
        <form
          className="cta-form"
          onSubmit={(e) => {
            e.preventDefault();
            alert('Thank you! We’ll contact you soon.');
          }}>
          <input type="email" placeholder="Your email" required />
          <button className="btn primary" type="submit">
            Request Access
          </button>
        </form>
        <p className="fine">No spam. Unsubscribe anytime.</p>
      </div>
    </section>
  );

  // Footer
  const Footer: React.FC = () => (
    <footer className="footer">
      <div className="footer-inner">
        <a className="brand" href="#top">
          <img src={Logo} alt="EduGrants" className="brand-logo" width={28} height={28} />
          <span className="brand-text">EduGrants</span>
        </a>
        <nav className="foot-links">
          <a href="#product">Product</a>
          <a href="#how">How</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
        </nav>
        <p className="fine">© {new Date().getFullYear()} EduGrants DAO — Tokenized scholarships.</p>
      </div>
    </footer>
  );

  return (
    <div className="landing">
      <Navbar />
      <main>
        <Hero />
        <Product />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}

export { Landing };
