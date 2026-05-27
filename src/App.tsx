import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { PageLoader } from "@/components/ui/LoadingSpinner";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import ShipmentDetail from "./pages/ShipmentDetail";
import NewShipment from "./pages/NewShipment";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";

// New section pages
import Sklad from "./pages/Sklad";
import Aplikace from "./pages/Aplikace";
import FinalniSklad from "./pages/FinalniSklad";
import Historie from "./pages/Historie";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  // Restore proper auth checks so pages are protected the same way as before
  const { user, loading } = useAuth();

  if (loading) {
    // Auth is still initializing -> show loader (prevents flicker)
    return <PageLoader />;
  }

  if (!user) {
    // Not authenticated -> redirect to auth page
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <BrowserRouter>
        <AuthProvider>
          <Toaster position="top-center" richColors />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

            {/* New dedicated section routes */}
            <Route path="/sklad" element={<ProtectedRoute><Sklad /></ProtectedRoute>} />
            <Route path="/aplikace" element={<ProtectedRoute><Aplikace /></ProtectedRoute>} />
            <Route path="/finalni-sklad" element={<ProtectedRoute><FinalniSklad /></ProtectedRoute>} />
            <Route path="/historie" element={<ProtectedRoute><Historie /></ProtectedRoute>} />

            <Route path="/shipment/new" element={<ProtectedRoute><NewShipment /></ProtectedRoute>} />
            <Route path="/shipment/:id" element={<ProtectedRoute><ShipmentDetail /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;