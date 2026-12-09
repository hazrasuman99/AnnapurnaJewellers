import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { screenFor } from "../../routes/registry";
import MobileTopBar from "./MobileTopBar";
import BottomTabBar from "./BottomTabBar";

/**
 * Wraps every customer screen. Below md: phone top bar + bottom tabs (metadata from routes/registry).
 * From md up it renders nothing extra — the desktop Navbar takes over.
 */
export default function MobileShell({ children, onLoginRequired }: { children: ReactNode; onLoginRequired: () => void }) {
  const { pathname } = useLocation();
  const screen = screenFor(pathname);

  if (screen.noShell) return <>{children}</>;

  return (
    <>
      <MobileTopBar screen={screen} />
      {children}
      {!screen.hideTabs && (
        <>
          {/* keeps page content clear of the fixed tab bar */}
          <div aria-hidden="true" className="md:hidden h-[calc(var(--bottombar-h)+var(--safe-bottom))]" />
          <BottomTabBar active={screen.tab} onLoginRequired={onLoginRequired} />
        </>
      )}
    </>
  );
}
