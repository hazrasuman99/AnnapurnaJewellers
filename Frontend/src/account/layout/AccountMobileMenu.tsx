import { useNavigate } from "react-router-dom";
import { Card, ListRow } from "../../components/ui";
import { useAuth } from "../../contexts/AuthContext";
import { menuGroups } from "./AccountSidebar";

/** Phone-only account menu shown above the dashboard (replaces the sidebar below md). */
export default function AccountMobileMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="md:hidden space-y-5 mb-6">
      <div>
        <p className="text-xs text-ink-muted">Signed in as</p>
        <p className="text-lg font-semibold text-ink">{user?.name || "Your account"}</p>
      </div>
      {menuGroups.map((g) => {
        const items = g.items.filter((i) => i.to !== "/account");
        if (!items.length) return null;
        return (
          <section key={g.heading} className="space-y-2">
            <h2 className="text-xs font-semibold tracking-wide text-ink-muted">{g.heading}</h2>
            <Card padded={false} className="divide-y divide-line overflow-hidden">
              {items.map((i) => <ListRow key={i.to} leading={i.icon} title={i.label} to={i.to} />)}
            </Card>
          </section>
        );
      })}
      <Card padded={false} className="overflow-hidden">
        <ListRow leading="↩" title="Log out" onClick={() => { logout(); navigate("/"); }} />
      </Card>
    </div>
  );
}
