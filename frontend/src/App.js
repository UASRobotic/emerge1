import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./App.css";
import "./index.css";
import AppShell from "./components/layout/AppShell";
import { FleetProvider } from "./store/fleet";
import MissionConsole from "./pages/MissionConsole";
import Surveillance from "./pages/OpsDeck";
import MissionPlanner from "./pages/MissionPlanner";
import SystemStatus from "./pages/SystemStatus";
import Documentation from "./pages/Documentation";

function App() {
    return (
        <div className="App">
            <FleetProvider>
                <BrowserRouter>
                    <Routes>
                        <Route element={<AppShell />}>
                            <Route path="/" element={<MissionConsole />} />
                            <Route path="/surveillance" element={<Surveillance />} />
                            <Route path="/ops" element={<Surveillance />} />
                            <Route path="/mission" element={<MissionPlanner />} />
                            <Route path="/system" element={<SystemStatus />} />
                            <Route path="/docs" element={<Documentation />} />
                        </Route>
                    </Routes>
                </BrowserRouter>
            </FleetProvider>
        </div>
    );
}

export default App;
