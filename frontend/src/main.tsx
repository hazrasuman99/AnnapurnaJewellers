import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ExperienceProvider } from "./contexts/ExperienceContext";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <ExperienceProvider>
    <AuthProvider>
      <App />
    </AuthProvider>
  </ExperienceProvider>,
);
