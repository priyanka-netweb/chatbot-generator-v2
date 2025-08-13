import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertAgentSchema, type InsertAgent } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/topbar";
import { 
  Bot, 
  Upload, 
  Link as LinkIcon, 
  Type, 
  Settings2, 
  Brain, 
  FileText, 
  Globe,
  ArrowLeft,
  CheckCircle,
  Lightbulb,
  Zap
} from "lucide-react";

const createAgentFormSchema = insertAgentSchema.extend({
  files: z.array(z.any()).optional(),
  textContent: z.string().optional(),
  urls: z.array(z.string().url()).optional(),
});

type CreateAgentForm = z.infer<typeof createAgentFormSchema>;

export default function CreateAgent() {
  const [currentStep, setCurrentStep] = useState(0);
  const [urlInput, setUrlInput] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const tenantId = "tenant-1"; // In a real app, this would come from auth context

  const steps = [
    {
      id: "basics",
      title: "Agent Basics",
      description: "Define your agent's purpose and identity",
      icon: Bot,
    },
    {
      id: "knowledge",
      title: "Knowledge Base",
      description: "Upload data sources to train your agent",
      icon: Brain,
    },
    {
      id: "configuration",
      title: "Configuration",
      description: "Fine-tune your agent's behavior",
      icon: Settings2,
    },
    {
      id: "review",
      title: "Review & Deploy",
      description: "Review settings and create your agent",
      icon: CheckCircle,
    },
  ];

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
      toast({
        title: "Agent created successfully!",
        description: "Your agent is being set up and will be ready shortly.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/tenants", tenantId, "agents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/tenants", tenantId, "stats"] });
      navigate("/");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create agent",
        description: error?.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateAgentForm) => {
    createAgentMutation.mutate(data);
  };

  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    
    try {
      new URL(urlInput);
      const currentUrls = form.getValues("urls") || [];
      if (!currentUrls.includes(urlInput)) {
        form.setValue("urls", [...currentUrls, urlInput]);
        setUrlInput("");
      }
    } catch {
      toast({
        title: "Invalid URL",
        description: "Please enter a valid URL",
        variant: "destructive",
      });
    }
  };

  const handleRemoveUrl = (index: number) => {
    const currentUrls = form.getValues("urls") || [];
    form.setValue("urls", currentUrls.filter((_, i) => i !== index));
  };

  const agentTemplates = [
    {
      name: "Customer Support",
      description: "Handle customer inquiries and provide support",
      systemPrompt: "You are a helpful customer support agent. Always be polite, professional, and try to resolve customer issues quickly and efficiently.",
      icon: "💬",
    },
    {
      name: "Documentation Assistant",
      description: "Help users navigate and understand documentation",
      systemPrompt: "You are a documentation assistant. Help users find information in documentation and explain complex concepts clearly.",
      icon: "📚",
    },
    {
      name: "Sales Assistant",
      description: "Guide prospects through the sales process",
      systemPrompt: "You are a sales assistant. Help potential customers understand products, answer questions, and guide them toward making informed decisions.",
      icon: "💼",
    },
    {
      name: "Knowledge Assistant",
      description: "Answer questions based on company knowledge",
      systemPrompt: "You are a knowledgeable assistant. Use the provided documents to answer questions accurately and cite your sources when possible.",
      icon: "🧠",
    },
  ];

  const useTemplate = (template: typeof agentTemplates[0]) => {
    form.setValue("name", template.name);
    form.setValue("description", template.description);
    form.setValue("systemPrompt", template.systemPrompt);
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />
      
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => navigate("/")}
                className="flex items-center space-x-2"
                data-testid="button-back-to-dashboard"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Dashboard</span>
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Create New Agent</h1>
                <p className="text-slate-600">Build your custom AI assistant step by step</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-sm text-slate-600">
                Step {currentStep + 1} of {steps.length}
              </div>
              <Progress value={progress} className="w-32" />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <div className="max-w-4xl mx-auto p-6">
            {/* Step Navigation */}
            <div className="flex items-center justify-center mb-8">
              <div className="flex items-center space-x-4">
                {steps.map((step, index) => {
                  const Icon = step.icon;
                  const isCompleted = index < currentStep;
                  const isCurrent = index === currentStep;
                  
                  return (
                    <div key={step.id} className="flex items-center">
                      <div
                        className={`flex items-center justify-center w-12 h-12 rounded-full border-2 transition-colors ${
                          isCompleted
                            ? "bg-green-500 border-green-500 text-white"
                            : isCurrent
                            ? "bg-primary border-primary text-white"
                            : "bg-white border-slate-300 text-slate-400"
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle className="w-6 h-6" />
                        ) : (
                          <Icon className="w-6 h-6" />
                        )}
                      </div>
                      {index < steps.length - 1 && (
                        <div
                          className={`w-16 h-1 mx-2 rounded ${
                            isCompleted ? "bg-green-500" : "bg-slate-200"
                          }`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                {/* Step 1: Agent Basics */}
                {currentStep === 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Bot className="w-5 h-5" />
                        <span>Agent Basics</span>
                      </CardTitle>
                      <CardDescription>
                        Define your agent's identity and purpose. You can start with a template or create from scratch.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Templates */}
                      <div className="space-y-4">
                        <div className="flex items-center space-x-2">
                          <Lightbulb className="w-4 h-4 text-amber-500" />
                          <h3 className="font-medium text-slate-900">Quick Start Templates</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {agentTemplates.map((template) => (
                            <Card 
                              key={template.name} 
                              className="cursor-pointer hover:shadow-md transition-shadow border-2 hover:border-primary/20"
                              onClick={() => useTemplate(template)}
                              data-testid={`template-${template.name.toLowerCase().replace(/\s+/g, '-')}`}
                            >
                              <CardContent className="p-4">
                                <div className="flex items-start space-x-3">
                                  <div className="text-2xl">{template.icon}</div>
                                  <div className="flex-1">
                                    <h4 className="font-medium text-slate-900 mb-1">{template.name}</h4>
                                    <p className="text-sm text-slate-600">{template.description}</p>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>

                      <div className="border-t pt-6">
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
                              <FormDescription>
                                Choose a descriptive name that reflects your agent's purpose
                              </FormDescription>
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
                              <FormDescription>
                                Explain what your agent does and how it can help users
                              </FormDescription>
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
                              <FormDescription>
                                Define your agent's personality and behavior. This tells the AI how to respond.
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Step 2: Knowledge Base */}
                {currentStep === 1 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Brain className="w-5 h-5" />
                        <span>Knowledge Base</span>
                      </CardTitle>
                      <CardDescription>
                        Upload documents, add text content, or provide URLs to train your agent with specific knowledge.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Tabs defaultValue="files" className="w-full">
                        <TabsList className="grid w-full grid-cols-3">
                          <TabsTrigger value="files" className="flex items-center space-x-2">
                            <Upload className="w-4 h-4" />
                            <span>Files</span>
                          </TabsTrigger>
                          <TabsTrigger value="text" className="flex items-center space-x-2">
                            <Type className="w-4 h-4" />
                            <span>Text</span>
                          </TabsTrigger>
                          <TabsTrigger value="urls" className="flex items-center space-x-2">
                            <Globe className="w-4 h-4" />
                            <span>URLs</span>
                          </TabsTrigger>
                        </TabsList>

                        <TabsContent value="files" className="space-y-4">
                          <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-primary transition-colors">
                            <Upload className="mx-auto h-12 w-12 text-slate-400 mb-4" />
                            <h3 className="text-lg font-medium text-slate-900 mb-2">Upload Documents</h3>
                            <p className="text-slate-600 mb-4">Drop files here or click to upload</p>
                            <p className="text-sm text-slate-500">Supports PDF, DOC, DOCX, TXT files up to 100MB</p>
                            <Button variant="outline" className="mt-4" data-testid="button-upload-files">
                              Choose Files
                            </Button>
                          </div>
                        </TabsContent>

                        <TabsContent value="text" className="space-y-4">
                          <FormField
                            control={form.control}
                            name="textContent"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Raw Text Content</FormLabel>
                                <FormControl>
                                  <Textarea 
                                    placeholder="Paste your text content here. This could be FAQs, policies, product information, or any other text you want your agent to know about..."
                                    rows={12}
                                    {...field}
                                    value={field.value || ""}
                                    data-testid="input-text-content"
                                  />
                                </FormControl>
                                <FormDescription>
                                  Add any text-based knowledge directly. This is useful for FAQs, policies, or other structured content.
                                </FormDescription>
                              </FormItem>
                            )}
                          />
                        </TabsContent>

                        <TabsContent value="urls" className="space-y-4">
                          <div className="space-y-4">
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
                                Add URL
                              </Button>
                            </div>
                            
                            {form.watch("urls") && form.watch("urls")!.length > 0 && (
                              <div className="space-y-2">
                                <h4 className="font-medium text-slate-900">Added URLs:</h4>
                                <div className="space-y-2">
                                  {form.watch("urls")!.map((url, index) => (
                                    <div key={index} className="flex items-center justify-between bg-slate-50 p-3 rounded-lg">
                                      <div className="flex items-center space-x-2">
                                        <Globe className="w-4 h-4 text-slate-500" />
                                        <span className="text-sm text-slate-700">{url}</span>
                                      </div>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleRemoveUrl(index)}
                                        data-testid={`button-remove-url-${index}`}
                                      >
                                        Remove
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </TabsContent>
                      </Tabs>
                    </CardContent>
                  </Card>
                )}

                {/* Step 3: Configuration */}
                {currentStep === 2 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Settings2 className="w-5 h-5" />
                        <span>Agent Configuration</span>
                      </CardTitle>
                      <CardDescription>
                        Fine-tune your agent's behavior and response settings.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                          control={form.control}
                          name="model"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>AI Model</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-model">
                                    <SelectValue placeholder="Select a model" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo (Fast)</SelectItem>
                                  <SelectItem value="gpt-4">GPT-4 (More Capable)</SelectItem>
                                  <SelectItem value="gpt-4-turbo">GPT-4 Turbo (Best)</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormDescription>
                                Choose the AI model that best fits your needs and budget
                              </FormDescription>
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="maxTokens"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Max Response Length</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || null)}
                                  data-testid="input-max-tokens"
                                />
                              </FormControl>
                              <FormDescription>
                                Maximum tokens per response (100-4000)
                              </FormDescription>
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="temperature"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Creativity Level: {field.value}</FormLabel>
                            <FormControl>
                              <Slider
                                min={0}
                                max={100}
                                step={5}
                                value={[field.value || 70]}
                                onValueChange={(value) => field.onChange(value[0])}
                                data-testid="slider-temperature"
                              />
                            </FormControl>
                            <FormDescription>
                              Lower values make responses more focused and deterministic. Higher values make them more creative.
                            </FormDescription>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="requireCitations"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Require Citations</FormLabel>
                              <FormDescription>
                                When enabled, the agent will cite sources from your knowledge base
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value || false}
                                onCheckedChange={field.onChange}
                                data-testid="switch-citations"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                )}

                {/* Step 4: Review */}
                {currentStep === 3 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <CheckCircle className="w-5 h-5" />
                        <span>Review & Deploy</span>
                      </CardTitle>
                      <CardDescription>
                        Review your agent configuration and deploy when ready.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <h3 className="font-medium text-slate-900">Agent Details</h3>
                          <div className="space-y-2">
                            <div>
                              <span className="font-medium text-sm text-slate-600">Name:</span>
                              <p className="text-slate-900">{form.watch("name") || "Unnamed Agent"}</p>
                            </div>
                            <div>
                              <span className="font-medium text-sm text-slate-600">Description:</span>
                              <p className="text-slate-900">{form.watch("description") || "No description"}</p>
                            </div>
                            <div>
                              <span className="font-medium text-sm text-slate-600">Model:</span>
                              <p className="text-slate-900">{form.watch("model")}</p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h3 className="font-medium text-slate-900">Configuration</h3>
                          <div className="space-y-2">
                            <div>
                              <span className="font-medium text-sm text-slate-600">Creativity Level:</span>
                              <p className="text-slate-900">{form.watch("temperature")}/100</p>
                            </div>
                            <div>
                              <span className="font-medium text-sm text-slate-600">Max Response Length:</span>
                              <p className="text-slate-900">{form.watch("maxTokens")} tokens</p>
                            </div>
                            <div>
                              <span className="font-medium text-sm text-slate-600">Citations:</span>
                              <p className="text-slate-900">{form.watch("requireCitations") ? "Enabled" : "Disabled"}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {form.watch("systemPrompt") && (
                        <div>
                          <h3 className="font-medium text-slate-900 mb-2">System Prompt</h3>
                          <div className="bg-slate-50 p-4 rounded-lg">
                            <p className="text-slate-700 text-sm">{form.watch("systemPrompt")}</p>
                          </div>
                        </div>
                      )}

                      <div className="bg-blue-50 p-4 rounded-lg">
                        <div className="flex items-start space-x-2">
                          <Zap className="w-5 h-5 text-blue-600 mt-0.5" />
                          <div>
                            <h4 className="font-medium text-blue-900">Ready to Deploy!</h4>
                            <p className="text-sm text-blue-700 mt-1">
                              Your agent will be created and can start processing data immediately. You can always modify these settings later.
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Navigation Buttons */}
                <div className="flex justify-between pt-6">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={prevStep}
                    disabled={currentStep === 0}
                    data-testid="button-previous-step"
                  >
                    Previous
                  </Button>
                  
                  {currentStep < steps.length - 1 ? (
                    <Button 
                      type="button" 
                      onClick={nextStep}
                      data-testid="button-next-step"
                    >
                      Next Step
                    </Button>
                  ) : (
                    <Button 
                      type="submit" 
                      disabled={createAgentMutation.isPending}
                      className="flex items-center space-x-2"
                      data-testid="button-create-agent"
                    >
                      {createAgentMutation.isPending ? (
                        <>
                          <span>Creating...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          <span>Create Agent</span>
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          </div>
        </div>
      </main>
    </div>
  );
}