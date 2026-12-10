
import { NavLink } from 'react-router-dom';

type SidebarProps = {
  onNewTicket: () => void;
};

function Sidebar({ onNewTicket }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">R</div>

        <div>
          <h2>ResolveAI</h2>
          <span>IT Service Management</span>
        </div>
      </div>

      <div className="nav-label">WORKSPACE</div>

      <nav>
        <NavLink to="/" end className="nav-link">
          Dashboard
        </NavLink>

        <NavLink to="/tickets" className="nav-link">
          Tickets
        </NavLink>

        <button
          className="sidebar-action"
          onClick={onNewTicket}
        >
          New Ticket
        </button>

        <NavLink to="/knowledge-base" className="nav-link">
          Knowledge Base
        </NavLink>

        <NavLink to="/analytics" className="nav-link">
          Analytics
        </NavLink>

        <NavLink to="/settings" className="nav-link">
          Settings
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        ResolveAI · Development
      </div>
    </aside>
  );
}

export default Sidebar;
