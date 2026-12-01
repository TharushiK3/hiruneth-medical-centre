
import type { ReactNode } from 'react';
import './StaffWorkspace.css';

export type DemoRole =
  | 'doctor'
  | 'Assistant 1'
  | 'Assistant 2';

export type WorkspacePage =
  | 'overview'
  | 'patients'
  | 'consultation'
  | 'history'
  | 'inventory'
  | 'reports'
  | 'billing'
  | 'finances';

type NavItem = {
  page: WorkspacePage;
  label: string;
};

const doctorNavigation: NavItem[] = [
  { page: 'overview', label: 'Dashboard' },
  { page: 'patients', label: 'Register Patient' },
  { page: 'consultation', label: 'Consultation' },
  { page: 'history', label: 'Patient History' },
  { page: 'inventory', label: 'Pharmacy Inventory' },
  { page: 'reports', label: 'Clinic Reports' },
];

const assistantNavigation: NavItem[] = [
  { page: 'billing', label: 'Payments & Dispensing' },
  { page: 'finances', label: 'Daily Finances' },
];



// DEMO WORKSPACE SELECTION

export function StaffDemoLogin({
  onChoose,
}: {
  onChoose: (role: DemoRole) => void;
}) {
  return (
    <main className="hmc-role-gate">
      <div className="hmc-role-card">
        <p className="hmc-role-eyebrow">
          HIRUNETH MEDICAL CENTRE
        </p>

        <h1>Choose a demo workspace</h1>

        <p>
          This is a role-selection preview,
          NOT a secure staff login.
          Use fictional data only.
        </p>

        <div className="hmc-role-options">
          <button
            type="button"
            onClick={() => onChoose('doctor')}
          >
            <strong>Doctor / Owner</strong>
            <span>
              Consultations, records,
              inventory and reports
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChoose('Assistant 1')}
          >
            <strong>Assistant 1</strong>
            <span>
              Reception, payments,
              dispensing and cash drawer
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChoose('Assistant 2')}
          >
            <strong>Assistant 2</strong>
            <span>
              Reception, payments,
              dispensing and cash drawer
            </span>
          </button>
        </div>

        <p className="hmc-role-warning">
          Anyone using this frontend can switch
          demo roles. Real staff identities,
          authorization and protected clinical
          records require a secure backend.
        </p>
      </div>
    </main>
  );
}

// ROLE-SPECIFIC NAVIGATION

export function StaffWorkspace({
  role,
  page,
  onNavigate,
  onSwitchRole,
  children,
}: {
  role: DemoRole;
  page: WorkspacePage;
  onNavigate: (page: WorkspacePage) => void;
  onSwitchRole: () => void;
  children: ReactNode;
}) {
  const navigation =
    role === 'doctor'
      ? doctorNavigation
      : assistantNavigation;

  const title =
    navigation.find(
      (item) => item.page === page
    )?.label ?? 'Workspace';

  return (
    <div className="hmc-workspace">
      <aside
        className="hmc-workspace-sidebar"
        aria-label="Workspace navigation"
      >
        <div className="hmc-workspace-brand">
          <strong>
            Hiruneth Medical Centre
          </strong>
          <span>Fictional Data Demo</span>
        </div>

        <nav aria-label="Available workspaces">
          {navigation.map((item) => (
            <button
              key={item.page}
              type="button"
              className={
                page === item.page
                  ? 'hmc-workspace-active'
                  : ''
              }
              aria-current={
                page === item.page
                  ? 'page'
                  : undefined
              }
              onClick={() =>
                onNavigate(item.page)
              }
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button
          className="hmc-workspace-switch"
          type="button"
          onClick={onSwitchRole}
        >
          Switch demo workspace
        </button>
      </aside>

      <div className="hmc-workspace-content">
        <header className="hmc-workspace-topbar">
          <div>
            <span className="hmc-workspace-caption">
              {role === 'doctor'
                ? 'DOCTOR / OWNER'
                : role.toUpperCase()}
              {' · DEMO'}
            </span>

            <h1>{title}</h1>
          </div>

          <span className="hmc-workspace-session">
            Not a secure login
          </span>
        </header>

        <main className="hmc-workspace-main">
          {children}
        </main>

        <footer className="hmc-workspace-footer">
          Frontend preview only.
          Never enter real patient,
          medication or financial data.
        </footer>
      </div>
    </div>
  );
}
