import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertAgentSchema, type InsertAgent } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { X, Upload, Link as LinkIcon, Type } from "lucide-react";

const createAgentFormSchema = insertAgentSchema.extend({
  files: z.array(z.any()).optional(),
  textContent: z.string().optional(),
  urls: z.array(z.string().url()).optional(),
});

type CreateAgentForm = z.infer<typeof createAgentFormSchema>;

interface CreateAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenantId: string;
}

export default function CreateAgentModal({ isOpen, onClose, tenantId }: CreateAgentModalProps) {
  const [urlInput, setUrlInput] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<CreateAgentForm>({
    resolver: zodResolver(createAgentFormSchema),
    defaultValues: {
      tenantId,
      name: "",
      description: "",
      systemPrompt: "",
      model: "gpt-3.5-turbo",
      temperature: 70,
      maxTokens: 500,
      requireCitations: true,
      status: "inactive",
      textContent: "",
      urls: [],
    },
  });

  const createAgentMutation = useMutation({
    mutationFn: async (data: CreateAgentForm) => {
      const { files, textContent, urls, ...agentData } = data;
      
      const response = await apiRequest(
        "POST",
        `/api/v1/tenants/${tenantId}/agents`,
        agentData
      );
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/v1/tenants", tenantId, "agents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/tenants", tenantId, "stats"] });
      toast({
        title: "Agent created successfully",
        description: "Your new AI agent has been created and is ready for configuration.",
      });
      onClose();
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Failed to create agent",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddUrl = () => {
    if (urlInput.trim()) {
      const currentUrls = form.getValues("urls") || [];
      form.setValue("urls", [...currentUrls, urlInput.trim()]);
      setUrlInput("");
    }
  };

  const handleRemoveUrl = (index: number) => {
    const currentUrls = form.getValues("urls") || [];
    form.setValue("urls", currentUrls.filter((_, i) => i !== index));
  };

  const onSubmit = (data: CreateAgentForm) => {
    createAgentMutation.mutate(data);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            Create New AI Agent
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={onClose}
              data-testid="button-close-create-modal"
            >
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Agent Name</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="e.g., Customer Support Agent" 
                      {...field} 
                      data-testid="input-agent-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe what this agent will help with..." 
                      rows={3}
                      {...field}
                      value={field.value || ""}
                      data-testid="input-agent-description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="systemPrompt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>System Prompt</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="You are a helpful assistant that..." 
                      rows={4}
                      {...field} 
                      data-testid="input-system-prompt"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Data Sources Section */}
            <div className="space-y-4">
              <FormLabel>Initial Data Sources</FormLabel>
              
              {/* File Upload */}
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-primary transition-colors">
                <Upload className="mx-auto h-12 w-12 text-slate-400 mb-3" />
                <p className="text-slate-600 mb-2">Drop files here or click to upload</p>
                <p className="text-xs text-slate-500">Supports PDF, DOC, DOCX, TXT files up to 100MB</p>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.txt"
                  className="hidden"
                  data-testid="input-file-upload"
                />
              </div>

              {/* Text Input */}
              <FormField
                control={form.control}
                name="textContent"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center space-x-2">
                      <Type className="h-4 w-4" />
                      <span>Or paste text content</span>
                    </FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Paste your content here..." 
                        rows={4}
                        {...field} 
                        data-testid="input-text-content"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {/* URL Input */}
              <div className="space-y-2">
                <FormLabel className="flex items-center space-x-2">
                  <LinkIcon className="h-4 w-4" />
                  <span>Or add website URLs</span>
                </FormLabel>
                <div className="flex space-x-2">
                  <Input
                    type="url"
                    placeholder="https://example.com/docs"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    data-testid="input-url"
                  />
                  <Button 
                    type="button" 
                    onClick={handleAddUrl}
                    disabled={!urlInput.trim()}
                    data-testid="button-add-url"
                  >
                    Add
                  </Button>
                </div>
                
                {form.watch("urls") && form.watch("urls")!.length > 0 && (
                  <div className="space-y-2 mt-2">
                    {form.watch("urls")!.map((url, index) => (
                      <div key={index} className="flex items-center justify-between bg-slate-50 p-2 rounded">
                        <span className="text-sm text-slate-700">{url}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveUrl(index)}
                          data-testid={`button-remove-url-${index}`}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                data-testid="button-cancel-create"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createAgentMutation.isPending}
                data-testid="button-submit-create"
              >
                {createAgentMutation.isPending ? "Creating..." : "Create Agent"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
