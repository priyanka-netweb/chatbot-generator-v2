import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type Agent, type AgentConfig } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Save } from "lucide-react";

interface PlaygroundSettingsProps {
  agent: Agent;
  tenantId: string;
}

export default function PlaygroundSettings({ agent, tenantId }: PlaygroundSettingsProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [config, setConfig] = useState<AgentConfig>({
    model: agent.model,
    temperature: agent.temperature / 100,
    maxTokens: agent.maxTokens,
    systemPrompt: agent.systemPrompt,
    requireCitations: agent.requireCitations,
  });

  const { data: currentConfig } = useQuery<AgentConfig>({
    queryKey: ["/api/v1/tenants", tenantId, "agents", agent.id, "config"],
  });

  useEffect(() => {
    if (currentConfig) {
      setConfig(currentConfig);
    }
  }, [currentConfig]);

  const updateConfigMutation = useMutation({
    mutationFn: async (newConfig: AgentConfig) => {
      const response = await apiRequest(
        "PATCH",
        `/api/v1/tenants/${tenantId}/agents/${agent.id}/config`,
        newConfig
      );
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ["/api/v1/tenants", tenantId, "agents", agent.id, "config"] 
      });
      queryClient.invalidateQueries({ 
        queryKey: ["/api/v1/tenants", tenantId, "agents", agent.id] 
      });
      toast({
        title: "Configuration saved",
        description: "Your agent configuration has been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to save configuration",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateConfigMutation.mutate(config);
  };

  const updateConfig = <K extends keyof AgentConfig>(key: K, value: AgentConfig[K]) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="w-80 bg-white border border-slate-200 rounded-xl">
      <div className="p-4 border-b border-slate-200">
        <h4 className="font-semibold text-slate-800">Agent Configuration</h4>
        <p className="text-sm text-slate-600">Adjust settings and see changes in real-time</p>
      </div>
      
      <div className="p-4 space-y-6 max-h-[500px] overflow-y-auto">
        {/* AI Model Selection */}
        <div className="space-y-2">
          <Label className="text-sm font-medium text-slate-700">AI Model</Label>
          <Select 
            value={config.model} 
            onValueChange={(value) => updateConfig("model", value)}
          >
            <SelectTrigger data-testid="select-model">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="gpt-4">GPT-4</SelectItem>
              <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo</SelectItem>
              <SelectItem value="claude-2">Claude 2</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {/* Temperature */}
        <div className="space-y-3">
          <Label className="text-sm font-medium text-slate-700">Temperature</Label>
          <div className="space-y-2">
            <Slider
              value={[config.temperature]}
              onValueChange={([value]) => updateConfig("temperature", value)}
              max={1}
              min={0}
              step={0.1}
              className="w-full"
              data-testid="slider-temperature"
            />
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-500">Creative</span>
              <span className="text-sm font-medium text-slate-600">{config.temperature.toFixed(1)}</span>
              <span className="text-sm text-slate-500">Focused</span>
            </div>
          </div>
          <p className="text-xs text-slate-500">Higher values make output more creative</p>
        </div>
        
        {/* Max Tokens */}
        <div className="space-y-2">
          <Label className="text-sm font-medium text-slate-700">Max Tokens</Label>
          <Input
            type="number"
            value={config.maxTokens}
            onChange={(e) => updateConfig("maxTokens", parseInt(e.target.value))}
            min={50}
            max={2000}
            data-testid="input-max-tokens"
          />
        </div>
        
        {/* System Prompt */}
        <div className="space-y-2">
          <Label className="text-sm font-medium text-slate-700">System Prompt</Label>
          <Textarea
            rows={4}
            value={config.systemPrompt}
            onChange={(e) => updateConfig("systemPrompt", e.target.value)}
            placeholder="You are a helpful assistant..."
            data-testid="textarea-system-prompt"
          />
        </div>
        
        {/* Citation Requirement */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium text-slate-700">Require Citations</Label>
            <Switch
              checked={config.requireCitations}
              onCheckedChange={(checked) => updateConfig("requireCitations", checked)}
              data-testid="switch-citations"
            />
          </div>
          <p className="text-xs text-slate-500">Always include source citations in responses</p>
        </div>
        
        {/* Save Button */}
        <Button 
          onClick={handleSave}
          disabled={updateConfigMutation.isPending}
          className="w-full"
          data-testid="button-save-config"
        >
          <Save className="mr-2 h-4 w-4" />
          {updateConfigMutation.isPending ? "Saving..." : "Save Configuration"}
        </Button>
      </div>
    </div>
  );
}
