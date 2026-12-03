import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Provider } from "react-redux";
import { store } from "@/store";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Auth from "./pages/Auth";
import ModuleSelection from "./pages/ModuleSelection";
import AppLayout from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import Categories from "./pages/Categories";
import Products from "./pages/Products";
import Invoices from "./pages/Invoices";
import LowStock from "./pages/LowStock";
import MyStock from "./pages/MyStock";
import POS from "./pages/POS";
import Bills from "./pages/Bills";
import BottleReturns from "./pages/BottleReturns";
import ShotBottles from "./pages/ShotBottles";
import SalesSummary from "./pages/SalesSummary";
import Users from "./pages/Users";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Backup from "./pages/Backup";
import NotFound from "./pages/NotFound";
import { STORAGE_KEYS } from "./utils/constants";

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = localStorage.getItem(STORAGE_KEYS.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to="/auth" />;
};

const ModuleRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = localStorage.getItem(STORAGE_KEYS.isAuthenticated);
  const selectedModule = localStorage.getItem(STORAGE_KEYS.selectedModule);
  
  if (!isAuthenticated) return <Navigate to="/auth" />;
  if (!selectedModule) return <Navigate to="/modules" />;
  
  return <>{children}</>;
};

const App = () => (
  <Provider store={store}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route
            path="/modules"
            element={
              <ProtectedRoute>
                <ModuleSelection />
              </ProtectedRoute>
            }
          />
          <Route
            path="/"
            element={
              <ModuleRoute>
                <AppLayout />
              </ModuleRoute>
            }
          >
            <Route index element={<Navigate to="/modules" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="categories" element={<Categories />} />
            <Route path="products" element={<Products />} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="low-stock" element={<LowStock />} />
            <Route path="my-stock" element={<MyStock />} />
            <Route path="pos" element={<POS />} />
            <Route path="bills" element={<Bills />} />
            <Route path="bottle-returns" element={<BottleReturns />} />
            <Route path="shot-bottles" element={<ShotBottles />} />
            <Route path="sales-summary" element={<SalesSummary />} />
            <Route path="users" element={<Users />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={<Settings />} />
            <Route path="backup" element={<Backup />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </Provider>
);

export default App;
