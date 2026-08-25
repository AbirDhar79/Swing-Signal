import { Route, Routes } from "react-router-dom";
import { Sidebar } from "./components/Sidebar";
import { useSignalStream } from "./context/WebSocketContext";
import { AlertsLog } from "./pages/AlertsLog";
import { Dashboard } from "./pages/Dashboard";
import { Disclosures } from "./pages/Disclosures";
import { Settings } from "./pages/Settings";
import { SignalDetail } from "./pages/SignalDetail";

export function App() {
  const { connected } = useSignalStream();

  return (
    <div className="app-shell">
      <Sidebar connected={connected} />
      <main className="app-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/signals/:id" element={<SignalDetail />} />
          <Route path="/disclosures" element={<Disclosures />} />
          <Route path="/alerts" element={<AlertsLog />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}
