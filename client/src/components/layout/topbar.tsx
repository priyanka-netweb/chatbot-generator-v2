import { Button } from "@/components/ui/button";
import { Bell, Plus } from "lucide-react";

interface TopBarProps {
  onCreateAgent: () => void;
}

export default function TopBar({ onCreateAgent }: TopBarProps) {
  return (
    <header className="bg-white border-b border-slate-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">AI Agents</h2>
          <p className="text-slate-600">Manage and configure your custom AI agents</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <Button 
            variant="ghost" 
            size="icon"
            className="relative"
            data-testid="button-notifications"
          >
            <Bell className="h-5 w-5" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full"></span>
          </Button>
          
          <Button 
            onClick={onCreateAgent}
            className="bg-primary hover:bg-blue-700 text-white"
            data-testid="button-create-agent"
          >
            <Plus className="mr-2 h-4 w-4" />
            Create Agent
          </Button>
        </div>
      </div>
    </header>
  );
}
