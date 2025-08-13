import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { type Agent } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import PlaygroundChat from "@/components/playground/playground-chat";
import PlaygroundSettings from "@/components/playground/playground-settings";

export default function Playground() {
  const { agentId } = useParams();
  const [, setLocation] = useLocation();
  
  const tenantId = "tenant-1"; // In a real app, this would come from auth context

  const { data: agent, isLoading } = useQuery<Agent>({
    queryKey: ["/api/v1/tenants", tenantId, "agents", agentId],
  });

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <div className="text-center mt-4 text-slate-600">Loading agent...</div>
        </div>
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 max-w-md">
          <div className="text-center">
            <div className="text-xl font-bold text-slate-800 mb-2">Agent Not Found</div>
            <div className="text-slate-600 mb-4">The requested agent could not be found.</div>
            <Button onClick={() => setLocation("/")} data-testid="button-back-to-dashboard">
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 overflow-y-auto">
      <div className="min-h-screen px-4 text-center">
        <span className="inline-block h-screen align-middle"></span>
        <div className="inline-block w-full max-w-7xl p-6 my-8 text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl">
          
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-xl font-bold text-slate-800">Agent Playground</h3>
              <p className="text-slate-600">{agent.name}</p>
            </div>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setLocation("/")}
              data-testid="button-close-playground"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex h-[600px] mt-6 space-x-6">
            <PlaygroundChat agent={agent} tenantId={tenantId} />
            <PlaygroundSettings agent={agent} tenantId={tenantId} />
          </div>
        </div>
      </div>
    </div>
  );
}
