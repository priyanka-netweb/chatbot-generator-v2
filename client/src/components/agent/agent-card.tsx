import { useState } from "react";
import { useLocation } from "wouter";
import { type Agent } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Bot, Play, Settings, TrendingUp, MoreHorizontal, Clock } from "lucide-react";

interface AgentCardProps {
  agent: Agent;
  tenantId: string;
}

export default function AgentCard({ agent, tenantId }: AgentCardProps) {
  const [, setLocation] = useLocation();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-accent text-white";
      case "training":
        return "bg-warning text-white";
      default:
        return "bg-slate-300 text-slate-700";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <Play className="w-3 h-3" />;
      case "training":
        return <Clock className="w-3 h-3" />;
      default:
        return null;
    }
  };

  const getGradientClass = (index: number) => {
    const gradients = [
      "from-blue-500 to-purple-600",
      "from-green-500 to-teal-600",
      "from-purple-500 to-pink-600",
      "from-orange-500 to-red-600",
      "from-teal-500 to-blue-600",
    ];
    return gradients[index % gradients.length];
  };

  const gradientIndex = agent.name.length % 5;

  const handlePlayground = () => {
    setLocation(`/playground/${agent.id}`);
  };

  const handleAnalytics = () => {
    setLocation(`/analytics/${agent.id}`);
  };

  const handleSettings = () => {
    setLocation(`/agents/${agent.id}/settings`);
  };

  const handleDataSources = () => {
    setLocation(`/agents/${agent.id}/data-sources`);
  };

  return (
    <div 
      className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
      data-testid={`agent-card-${agent.id}`}
    >
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 bg-gradient-to-br ${getGradientClass(gradientIndex)} rounded-lg flex items-center justify-center`}>
              <Bot className="text-white w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-slate-800">{agent.name}</h4>
              <p className="text-sm text-slate-500">{agent.description}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge className={`text-xs font-medium ${getStatusColor(agent.status)}`}>
              {getStatusIcon(agent.status)}
              <span className="ml-1 capitalize">{agent.status}</span>
            </Badge>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8"
                  data-testid={`agent-menu-${agent.id}`}
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem>View Details</DropdownMenuItem>
                <DropdownMenuItem>Export Data</DropdownMenuItem>
                <DropdownMenuItem className="text-destructive">Delete Agent</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        
        <div className="space-y-3 mb-4">
          <div className="flex items-center justify-between text-sm cursor-pointer hover:bg-slate-50 p-2 -m-2 rounded" onClick={handleDataSources}>
            <span className="text-slate-600">Data Sources</span>
            <span className="font-medium">24 documents</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">Last Query</span>
            <span className="font-medium">2 hours ago</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">Model</span>
            <span className="font-medium">{agent.model}</span>
          </div>
          
          {agent.status === "training" && (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Training Progress</span>
                <span className="font-medium">67%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div className="bg-warning h-2 rounded-full" style={{ width: "67%" }}></div>
              </div>
            </>
          )}
        </div>
        
        <div className="flex space-x-2">
          {agent.status === "active" ? (
            <Button 
              className="flex-1 bg-primary hover:bg-blue-700 text-white"
              onClick={handlePlayground}
              data-testid={`button-playground-${agent.id}`}
            >
              <Play className="mr-2 h-4 w-4" />
              Playground
            </Button>
          ) : agent.status === "training" ? (
            <Button 
              className="flex-1 bg-slate-100 text-slate-400 cursor-not-allowed"
              disabled
              data-testid={`button-training-${agent.id}`}
            >
              <Clock className="mr-2 h-4 w-4" />
              Training...
            </Button>
          ) : (
            <Button 
              className="flex-1 bg-slate-100 text-slate-600"
              data-testid={`button-configure-${agent.id}`}
            >
              <Settings className="mr-2 h-4 w-4" />
              Configure
            </Button>
          )}
          
          <Button 
            variant="outline" 
            size="icon"
            onClick={handleSettings}
            data-testid={`button-settings-${agent.id}`}
          >
            <Settings className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="icon"
            onClick={handleAnalytics}
            data-testid={`button-analytics-${agent.id}`}
          >
            <TrendingUp className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
