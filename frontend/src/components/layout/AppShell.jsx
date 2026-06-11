import { Outlet } from "react-router-dom";
import { TopBar } from "./TopBar";
import { SideToolbar } from "./SideToolbar";
import { Toaster } from "../ui/sonner";

export default function AppShell() {
    return (
        <div className="flex h-screen w-screen flex-col bg-[#050608] text-slate-100">
            <TopBar />
            <div className="flex min-h-0 flex-1">
                <SideToolbar />
                <main className="min-h-0 flex-1 overflow-hidden">
                    <Outlet />
                </main>
            </div>
            <Toaster theme="dark" position="bottom-right" />
        </div>
    );
}
