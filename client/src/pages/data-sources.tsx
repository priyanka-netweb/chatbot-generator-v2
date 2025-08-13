import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/topbar";
import { ArrowLeft, FileText, Globe, Upload, Trash2, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { type DataSource } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export default function DataSources() {
  const [match, params] = useRoute("/agents/:agentId/data-sources");
  const agentId = params?.agentId;
  const tenantId = "tenant-1"; // In a real app, this would come from auth context
  const { toast } = useToast();

  const { data: sources = [], isLoading, refetch } = useQuery<DataSource[]>({
    queryKey: ["/api/v1/tenants", tenantId, "agents", agentId, "sources"],
    enabled: !!agentId,
  });

  const deleteMutation = useMutation({
    mutationFn: async (sourceId: string) => {
      await apiRequest(`/api/v1/tenants/${tenantId}/agents/${agentId}/sources/${sourceId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Data source deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/tenants", tenantId, "agents", agentId, "sources"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete data source",
        variant: "destructive",
      });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "indexed":
        return "bg-green-100 text-green-800";
      case "processing":
        return "bg-yellow-100 text-yellow-800";
      case "failed":
        return "bg-red-100 text-red-800";
      default:
        return "bg-slate-100 text-slate-800";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "url":
        return <Globe className="h-4 w-4" />;
      case "file":
      case "text":
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  if (!match || !agentId) {
    return <div>Agent not found</div>;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />
      
      <main className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        
        <div className="flex-1 overflow-auto p-6">
          <div className="mb-6">
            <Link href="/">
              <Button variant="ghost" className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-slate-900">Data Sources</h1>
                <p className="text-slate-600 mt-2">Manage your agent's knowledge base</p>
              </div>
              <div className="flex space-x-2">
                <Button variant="outline" onClick={() => refetch()}>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh
                </Button>
                <Button>
                  <Upload className="mr-2 h-4 w-4" />
                  Add Data Source
                </Button>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-4">
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="h-5 bg-slate-200 rounded w-1/3"></div>
                      <div className="h-6 bg-slate-200 rounded w-16"></div>
                    </div>
                    <div className="h-4 bg-slate-200 rounded w-2/3 mt-2"></div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : sources.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <FileText className="mx-auto h-12 w-12 text-slate-400 mb-4" />
                <h3 className="text-lg font-semibold text-slate-900 mb-2">No data sources</h3>
                <p className="text-slate-600 mb-6">
                  Add documents, websites, or text content to train your agent
                </p>
                <Button>
                  <Upload className="mr-2 h-4 w-4" />
                  Add Your First Data Source
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {sources.map((source) => (
                <Card key={source.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-slate-100 rounded-lg">
                          {getTypeIcon(source.type)}
                        </div>
                        <div>
                          <CardTitle className="text-lg">{source.name}</CardTitle>
                          <CardDescription>
                            Type: {source.type} • Added {new Date(source.createdAt!).toLocaleDateString()}
                          </CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge className={getStatusColor(source.status)}>
                          {source.status}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(source.id)}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  {source.content && (
                    <CardContent>
                      <div className="text-sm text-slate-600">
                        <p className="line-clamp-3">{source.content}</p>
                      </div>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}