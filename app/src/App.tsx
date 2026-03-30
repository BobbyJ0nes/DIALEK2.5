import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import ConversationPage from "@/pages/ConversationPage";
import ReviewPage from "@/pages/ReviewPage";
import DebriefPage from "@/pages/DebriefPage";
import TranscriptPage from "@/pages/TranscriptPage";
import ProgressPage from "@/pages/ProgressPage";
import HistoryPage from "@/pages/HistoryPage";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            {/* Conversation is the primary interface */}
            <Route path="/" element={<Navigate to="/conversation" replace />} />
            <Route path="/conversation" element={<ConversationPage />} />
            <Route path="/review" element={<ReviewPage />} />
            <Route path="/debrief/:sessionId" element={<DebriefPage />} />
            <Route path="/transcript/:sessionId" element={<TranscriptPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/progress" element={<ProgressPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
