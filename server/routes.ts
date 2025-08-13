import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAgentSchema, insertDataSourceSchema, type AgentConfig, type PlaygroundQuery } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Tenant routes
  app.get("/api/v1/tenants/:tenantId", async (req, res) => {
    try {
      const tenant = await storage.getTenant(req.params.tenantId);
      if (!tenant) {
        return res.status(404).json({ message: "Tenant not found" });
      }
      res.json(tenant);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Agent routes
  app.get("/api/v1/tenants/:tenantId/agents", async (req, res) => {
    try {
      const agents = await storage.getAgentsByTenant(req.params.tenantId);
      res.json(agents);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/v1/tenants/:tenantId/agents/:agentId", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.agentId);
      if (!agent || agent.tenantId !== req.params.tenantId) {
        return res.status(404).json({ message: "Agent not found" });
      }
      res.json(agent);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/v1/tenants/:tenantId/agents", async (req, res) => {
    try {
      const validation = insertAgentSchema.safeParse({
        ...req.body,
        tenantId: req.params.tenantId,
      });
      
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid request data", errors: validation.error.errors });
      }

      const agent = await storage.createAgent(validation.data);
      res.status(201).json(agent);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/v1/tenants/:tenantId/agents/:agentId", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.agentId);
      if (!agent || agent.tenantId !== req.params.tenantId) {
        return res.status(404).json({ message: "Agent not found" });
      }

      const updatedAgent = await storage.updateAgent(req.params.agentId, req.body);
      res.json(updatedAgent);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/v1/tenants/:tenantId/agents/:agentId", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.agentId);
      if (!agent || agent.tenantId !== req.params.tenantId) {
        return res.status(404).json({ message: "Agent not found" });
      }

      const deleted = await storage.deleteAgent(req.params.agentId);
      if (deleted) {
        res.status(204).send();
      } else {
        res.status(404).json({ message: "Agent not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Agent configuration routes
  app.get("/api/v1/tenants/:tenantId/agents/:agentId/config", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.agentId);
      if (!agent || agent.tenantId !== req.params.tenantId) {
        return res.status(404).json({ message: "Agent not found" });
      }

      const config: AgentConfig = {
        model: agent.model,
        temperature: (agent.temperature || 70) / 100, // Convert back to 0-1 range
        maxTokens: agent.maxTokens || 500,
        systemPrompt: agent.systemPrompt,
        requireCitations: agent.requireCitations || true,
      };

      res.json(config);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/v1/tenants/:tenantId/agents/:agentId/config", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.agentId);
      if (!agent || agent.tenantId !== req.params.tenantId) {
        return res.status(404).json({ message: "Agent not found" });
      }

      const updates: Partial<typeof agent> = {};
      if (req.body.model) updates.model = req.body.model;
      if (req.body.temperature !== undefined) updates.temperature = Math.round(req.body.temperature * 100); // Convert to 0-100
      if (req.body.maxTokens) updates.maxTokens = req.body.maxTokens;
      if (req.body.systemPrompt) updates.systemPrompt = req.body.systemPrompt;
      if (req.body.requireCitations !== undefined) updates.requireCitations = req.body.requireCitations;

      const updatedAgent = await storage.updateAgent(req.params.agentId, updates);
      res.json(updatedAgent);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Data sources routes
  app.get("/api/v1/tenants/:tenantId/agents/:agentId/sources", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.agentId);
      if (!agent || agent.tenantId !== req.params.tenantId) {
        return res.status(404).json({ message: "Agent not found" });
      }

      const sources = await storage.getDataSourcesByAgent(req.params.agentId);
      res.json(sources);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/v1/tenants/:tenantId/agents/:agentId/ingest", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.agentId);
      if (!agent || agent.tenantId !== req.params.tenantId) {
        return res.status(404).json({ message: "Agent not found" });
      }

      const validation = insertDataSourceSchema.safeParse({
        ...req.body,
        agentId: req.params.agentId,
      });

      if (!validation.success) {
        return res.status(400).json({ message: "Invalid request data", errors: validation.error.errors });
      }

      const dataSource = await storage.createDataSource(validation.data);
      res.status(201).json(dataSource);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Playground routes
  app.post("/api/v1/tenants/:tenantId/agents/:agentId/playground/query", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.agentId);
      if (!agent || agent.tenantId !== req.params.tenantId) {
        return res.status(404).json({ message: "Agent not found" });
      }

      const { query } = req.body as PlaygroundQuery;
      if (!query) {
        return res.status(400).json({ message: "Query is required" });
      }

      // Simulate RAG response
      const response = {
        response: `This is a simulated response to: "${query}". The agent would process this query using the configured RAG pipeline with the agent's knowledge base.`,
        sources: [
          {
            name: "support-policies.pdf",
            content: "Relevant excerpt from the support policies document...",
            confidence: 0.94
          }
        ]
      };

      // Store conversation
      await storage.createConversation({
        agentId: req.params.agentId,
        query,
        response: response.response,
        sources: response.sources,
      });

      res.json(response);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Analytics routes
  app.get("/api/v1/tenants/:tenantId/agents/:agentId/analytics", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.agentId);
      if (!agent || agent.tenantId !== req.params.tenantId) {
        return res.status(404).json({ message: "Agent not found" });
      }

      const conversations = await storage.getConversationsByAgent(req.params.agentId);
      
      // Generate analytics from conversations
      const analytics = {
        totalQueries: conversations.length,
        averageResponseTime: 1.2, // seconds
        satisfactionRate: 0.85,
        topQueries: [
          { query: "How do I reset my password?", count: 15 },
          { query: "What are your business hours?", count: 12 },
          { query: "How can I contact support?", count: 8 }
        ],
        queryTrends: [
          { date: "2024-01-15", queries: 45 },
          { date: "2024-01-16", queries: 52 },
          { date: "2024-01-17", queries: 38 },
          { date: "2024-01-18", queries: 61 },
          { date: "2024-01-19", queries: 47 }
        ]
      };
      
      res.json(analytics);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Data source management routes
  app.delete("/api/v1/tenants/:tenantId/agents/:agentId/sources/:sourceId", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.agentId);
      if (!agent || agent.tenantId !== req.params.tenantId) {
        return res.status(404).json({ message: "Agent not found" });
      }

      const source = await storage.getDataSource(req.params.sourceId);
      if (!source || source.agentId !== req.params.agentId) {
        return res.status(404).json({ message: "Data source not found" });
      }

      await storage.deleteDataSource(req.params.sourceId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Stats routes
  app.get("/api/v1/tenants/:tenantId/stats", async (req, res) => {
    try {
      const stats = await storage.getAgentStats(req.params.tenantId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
