import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { type Agent, type PlaygroundResponse } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Send, FileText } from "lucide-react";

interface PlaygroundChatProps {
  agent: Agent;
  tenantId: string;
}

interface Message {
  id: string;
  type: "user" | "agent";
  content: string;
  sources?: Array<{
    name: string;
    content: string;
    confidence: number;
  }>;
  timestamp: Date;
}

export default function PlaygroundChat({ agent, tenantId }: PlaygroundChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");

  const sendMessageMutation = useMutation({
    mutationFn: async (query: string): Promise<PlaygroundResponse> => {
      const response = await apiRequest(
        "POST",
        `/api/v1/tenants/${tenantId}/agents/${agent.id}/playground/query`,
        { query }
      );
      return response.json();
    },
    onSuccess: (data, query) => {
      // Add user message
      const userMessage: Message = {
        id: `user-${Date.now()}`,
        type: "user",
        content: query,
        timestamp: new Date(),
      };

      // Add agent response
      const agentMessage: Message = {
        id: `agent-${Date.now()}`,
        type: "agent",
        content: data.response,
        sources: data.sources,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, userMessage, agentMessage]);
      setInputValue("");
    },
  });

  const handleSendMessage = () => {
    if (inputValue.trim()) {
      sendMessageMutation.mutate(inputValue.trim());
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50 rounded-xl">
      {/* Chat Header */}
      <div className="p-4 border-b border-slate-200 bg-white rounded-t-xl">
        <h4 className="font-semibold text-slate-800">Test Your Agent</h4>
        <p className="text-sm text-slate-600">Ask questions to see how your agent responds</p>
      </div>
      
      {/* Chat Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 min-h-0">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-500">
            <div className="text-center">
              <div className="text-lg mb-2">Start a conversation</div>
              <div className="text-sm">Ask your agent a question to see how it responds</div>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}
            >
              <div className={`max-w-xs lg:max-w-md ${message.type === "user" ? "" : "w-full max-w-none"}`}>
                {message.type === "user" ? (
                  <div className="px-4 py-2 bg-primary text-white rounded-lg">
                    <p className="text-sm">{message.content}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="px-4 py-2 bg-white border border-slate-200 rounded-lg shadow-sm">
                      <p className="text-sm text-slate-800">{message.content}</p>
                      
                      {/* Citation Sources */}
                      {message.sources && message.sources.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-100">
                          <p className="text-xs text-slate-500 mb-2">Sources:</p>
                          <div className="space-y-1">
                            {message.sources.map((source, index) => (
                              <div 
                                key={index}
                                className="flex items-center space-x-2 text-xs"
                                data-testid={`source-${index}`}
                              >
                                <FileText className="h-3 w-3 text-slate-400" />
                                <button className="text-primary hover:underline cursor-pointer">
                                  {source.name}
                                </button>
                                <Badge variant="secondary" className="text-xs">
                                  {Math.round(source.confidence * 100)}% confidence
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        
        {sendMessageMutation.isPending && (
          <div className="flex justify-start">
            <div className="px-4 py-2 bg-white border border-slate-200 rounded-lg shadow-sm">
              <div className="flex items-center space-x-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                </div>
                <span className="text-sm text-slate-500">Agent is thinking...</span>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Chat Input */}
      <div className="p-4 bg-white border-t border-slate-200 rounded-b-xl">
        <div className="flex space-x-2">
          <Input
            placeholder="Ask your agent a question..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={sendMessageMutation.isPending}
            data-testid="input-chat-message"
          />
          <Button 
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || sendMessageMutation.isPending}
            data-testid="button-send-message"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
