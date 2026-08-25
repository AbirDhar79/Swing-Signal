import { NavLink } from "react-router-dom";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: "📊" },
  { to: "/disclosures", label: "Disclosures", icon: "📄" },
  { to: "/alerts", label: "Alerts Log", icon: "🔔" },
  { to: "/settings", label: "Settings", icon: "⚙️" },
];

interface SidebarProps {
  connected: boolean;
}

export function Sidebar({ connected }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-brand-mark">SS</span>
        <div>
          <div className="sidebar-brand-title">Swing Signal Desk</div>
          <div className="sidebar-brand-subtitle">NSE / BSE event-driven signals</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `sidebar-link${isActive ? " sidebar-link-active" : ""}`}
            end={item.to === "/"}
          >
            <span className="sidebar-link-icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <span className={`status-dot${connected ? " status-dot-live" : ""}`} />
        {connected ? "Live signal stream" : "Reconnecting..."}
      </div>
    </aside>
  );
}
