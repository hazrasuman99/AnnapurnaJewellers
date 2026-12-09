import { Link, useLocation, useNavigate } from "react-router-dom";
import { IconButton } from "../../components/ui";
import { STORE } from "../../config";
import type { ScreenMeta } from "../../routes/registry";

/** Phone top bar: logo on tab screens, back arrow + title on inner screens, search on the right. */
export default function MobileTopBar({ screen }: { screen: ScreenMeta }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate("/"));

  return (
    <header className="md:hidden sticky top-0 z-nav bg-page/95 backdrop-blur border-b border-line pt-[var(--safe-top)]">
      <div className="flex items-center gap-1 h-[var(--topbar-h)] px-2">
        {screen.back ? (
          <IconButton label="Back" icon="‹" onClick={goBack} className="text-3xl" />
        ) : (
          <Link to="/" className="no-underline px-2 text-lg font-bold text-accent">{STORE.name}</Link>
        )}
        {screen.back && screen.title && <h1 className="flex-1 truncate text-base font-semibold text-ink">{screen.title}</h1>}
        <div className="ml-auto flex items-center">
          {pathname !== "/search" && <IconButton label="Search" icon="🔍" onClick={() => navigate("/search")} />}
        </div>
      </div>
    </header>
  );
}
