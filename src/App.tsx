import { Routes, Route } from "react-router";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Input from "@/pages/Input";
import TickerDetail from "@/pages/TickerDetail";
import Analysis from "@/pages/Analysis";
import SettingsPage from "@/pages/SettingsPage";
import { Toaster } from "@/components/ui/sonner";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/input" element={<Input />} />
        <Route path="/ticker/:ticker" element={<TickerDetail />} />
        <Route path="/analysis" element={<Analysis />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
      <Toaster position="top-right" />
    </Layout>
  );
}
