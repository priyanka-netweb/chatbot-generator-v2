import { 
  type Agent, 
  type InsertAgent, 
  type Tenant, 
  type InsertTenant, 
  type User, 
  type InsertUser,
  type DataSource,
  type InsertDataSource,
  type Conversation,
  type InsertConversation,
  type AgentStats
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Tenants
  getTenant(id: string): Promise<Tenant | undefined>;
  getTenantBySlug(slug: string): Promise<Tenant | undefined>;
  createTenant(tenant: InsertTenant): Promise<Tenant>;
  
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Agents
  getAgent(id: string): Promise<Agent | undefined>;
  getAgentsByTenant(tenantId: string): Promise<Agent[]>;
  createAgent(agent: InsertAgent): Promise<Agent>;
  updateAgent(id: string, updates: Partial<Agent>): Promise<Agent | undefined>;
  deleteAgent(id: string): Promise<boolean>;
  
  // Data Sources
  getDataSource(id: string): Promise<DataSource | undefined>;
  getDataSourcesByAgent(agentId: string): Promise<DataSource[]>;
  createDataSource(dataSource: InsertDataSource): Promise<DataSource>;
  updateDataSource(id: string, updates: Partial<DataSource>): Promise<DataSource | undefined>;
  
  // Conversations
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  getConversationsByAgent(agentId: string): Promise<Conversation[]>;
  
  // Data Source deletion
  deleteDataSource(id: string): Promise<boolean>;
  
  // Stats
  getAgentStats(tenantId: string): Promise<AgentStats>;
}

export class MemStorage implements IStorage {
  private tenants: Map<string, Tenant>;
  private users: Map<string, User>;
  private agents: Map<string, Agent>;
  private dataSources: Map<string, DataSource>;
  private conversations: Map<string, Conversation>;

  constructor() {
    this.tenants = new Map();
    this.users = new Map();
    this.agents = new Map();
    this.dataSources = new Map();
    this.conversations = new Map();
    
    // Initialize with sample data
    this.initializeSampleData();
  }

  private initializeSampleData() {
    // Sample tenant
    const tenant: Tenant = {
      id: "tenant-1",
      name: "Acme Corporation",
      slug: "acme",
      settings: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.tenants.set(tenant.id, tenant);

    // Sample user
    const user: User = {
      id: "user-1",
      username: "john.doe",
      email: "john@acme.com",
      password: "hashed_password",
      tenantId: tenant.id,
      role: "admin",
      createdAt: new Date(),
    };
    this.users.set(user.id, user);

    // Sample agents
    const agents: Agent[] = [
      {
        id: "agent-1",
        tenantId: tenant.id,
        name: "Customer Support Agent",
        description: "Handles customer inquiries and support tickets",
        systemPrompt: "You are a helpful customer support assistant. Always be polite and provide accurate information.",
        model: "gpt-4",
        temperature: 70,
        maxTokens: 500,
        requireCitations: true,
        status: "active",
        config: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "agent-2",
        tenantId: tenant.id,
        name: "Documentation Assistant",
        description: "Helps users find information from company docs",
        systemPrompt: "You are a documentation assistant. Help users find relevant information from the knowledge base.",
        model: "gpt-3.5-turbo",
        temperature: 50,
        maxTokens: 400,
        requireCitations: true,
        status: "training",
        config: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "agent-3",
        tenantId: tenant.id,
        name: "Sales Assistant",
        description: "Provides product information and recommendations",
        systemPrompt: "You are a sales assistant. Help customers with product information and recommendations.",
        model: "gpt-4",
        temperature: 80,
        maxTokens: 600,
        requireCitations: true,
        status: "active",
        config: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    agents.forEach(agent => this.agents.set(agent.id, agent));

    // Sample data sources
    const dataSources: DataSource[] = [
      {
        id: "ds-1",
        agentId: "agent-1",
        type: "file",
        name: "support-policies.pdf",
        content: "Customer support policies and procedures...",
        metadata: { fileSize: 1024000, pages: 25 },
        status: "indexed",
        checksum: "abc123",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "ds-2",
        agentId: "agent-1",
        type: "url",
        name: "FAQ Page",
        content: "Frequently asked questions...",
        metadata: { url: "https://acme.com/faq" },
        status: "indexed",
        checksum: "def456",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    dataSources.forEach(ds => this.dataSources.set(ds.id, ds));
  }

  // Tenant methods
  async getTenant(id: string): Promise<Tenant | undefined> {
    return this.tenants.get(id);
  }

  async getTenantBySlug(slug: string): Promise<Tenant | undefined> {
    return Array.from(this.tenants.values()).find(t => t.slug === slug);
  }

  async createTenant(insertTenant: InsertTenant): Promise<Tenant> {
    const id = randomUUID();
    const tenant: Tenant = {
      ...insertTenant,
      id,
      settings: insertTenant.settings ?? {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.tenants.set(id, tenant);
    return tenant;
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.username === username);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...insertUser,
      id,
      tenantId: insertUser.tenantId ?? null,
      role: insertUser.role ?? "user",
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  // Agent methods
  async getAgent(id: string): Promise<Agent | undefined> {
    return this.agents.get(id);
  }

  async getAgentsByTenant(tenantId: string): Promise<Agent[]> {
    return Array.from(this.agents.values()).filter(a => a.tenantId === tenantId);
  }

  async createAgent(insertAgent: InsertAgent): Promise<Agent> {
    const id = randomUUID();
    const agent: Agent = {
      ...insertAgent,
      id,
      description: insertAgent.description ?? null,
      model: insertAgent.model ?? "gpt-3.5-turbo",
      temperature: insertAgent.temperature ?? 70,
      maxTokens: insertAgent.maxTokens ?? 500,
      requireCitations: insertAgent.requireCitations ?? true,
      status: insertAgent.status ?? "inactive",
      config: insertAgent.config ?? {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.agents.set(id, agent);
    return agent;
  }

  async updateAgent(id: string, updates: Partial<Agent>): Promise<Agent | undefined> {
    const agent = this.agents.get(id);
    if (!agent) return undefined;

    const updatedAgent = {
      ...agent,
      ...updates,
      updatedAt: new Date(),
    };
    this.agents.set(id, updatedAgent);
    return updatedAgent;
  }

  async deleteAgent(id: string): Promise<boolean> {
    return this.agents.delete(id);
  }

  // Data Source methods
  async getDataSource(id: string): Promise<DataSource | undefined> {
    return this.dataSources.get(id);
  }

  async getDataSourcesByAgent(agentId: string): Promise<DataSource[]> {
    return Array.from(this.dataSources.values()).filter(ds => ds.agentId === agentId);
  }

  async createDataSource(insertDataSource: InsertDataSource): Promise<DataSource> {
    const id = randomUUID();
    const dataSource: DataSource = {
      ...insertDataSource,
      id,
      content: insertDataSource.content ?? null,
      status: insertDataSource.status ?? "pending",
      metadata: insertDataSource.metadata ?? {},
      checksum: insertDataSource.checksum ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.dataSources.set(id, dataSource);
    return dataSource;
  }

  async updateDataSource(id: string, updates: Partial<DataSource>): Promise<DataSource | undefined> {
    const dataSource = this.dataSources.get(id);
    if (!dataSource) return undefined;

    const updatedDataSource = {
      ...dataSource,
      ...updates,
      updatedAt: new Date(),
    };
    this.dataSources.set(id, updatedDataSource);
    return updatedDataSource;
  }

  // Data source deletion
  async deleteDataSource(id: string): Promise<boolean> {
    return this.dataSources.delete(id);
  }

  // Conversation methods
  async createConversation(insertConversation: InsertConversation): Promise<Conversation> {
    const id = randomUUID();
    const conversation: Conversation = {
      ...insertConversation,
      id,
      sources: insertConversation.sources ?? [],
      feedback: insertConversation.feedback ?? null,
      createdAt: new Date(),
    };
    this.conversations.set(id, conversation);
    return conversation;
  }

  async getConversationsByAgent(agentId: string): Promise<Conversation[]> {
    return Array.from(this.conversations.values()).filter(c => c.agentId === agentId);
  }

  // Stats methods
  async getAgentStats(tenantId: string): Promise<AgentStats> {
    const agents = await this.getAgentsByTenant(tenantId);
    const activeAgents = agents.filter(a => a.status === "active");
    const conversations = Array.from(this.conversations.values());
    const dataSources = Array.from(this.dataSources.values());

    return {
      totalAgents: agents.length,
      activeAgents: activeAgents.length,
      totalQueries: conversations.length,
      dataSources: dataSources.length,
    };
  }
}

export const storage = new MemStorage();
