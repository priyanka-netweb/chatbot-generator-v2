import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Playground from "@/pages/playground";
import CreateAgent from "@/pages/create-agent";
import Analytics from "@/pages/analytics";
import DataSources from "@/pages/data-sources";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/create-agent" component={CreateAgent} />
      <Route path="/playground/:agentId" component={Playground} />
      <Route path="/analytics/:agentId" component={Analytics} />
      <Route path="/agents/:agentId/data-sources" component={DataSources} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
