# AI Agent Platform

## Overview

This is an enterprise AI Agent platform that allows companies to create and manage custom AI agents with multi-tenant architecture and RAG (Retrieval Augmented Generation) capabilities. The platform enables users to build knowledge-based AI agents by ingesting various data sources (files, text, URLs), configure agent behavior, and test them through an interactive playground interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack**: React with TypeScript, using Vite as the build tool and Wouter for client-side routing.

**UI Framework**: Built with shadcn/ui components based on Radix UI primitives, styled with Tailwind CSS for a modern, accessible interface.

**State Management**: Uses TanStack Query (React Query) for server state management, providing caching, synchronization, and background updates.

**Component Structure**: 
- Layout components (Sidebar, TopBar) for consistent navigation
- Feature-specific components for agents, playground, and data management
- Reusable UI components following the shadcn/ui design system

**Key Pages**:
- Dashboard: Main interface for managing AI agents with stats overview
- Playground: Interactive testing environment for agents with real-time chat and settings configuration

### Backend Architecture

**Dual Backend Approach**: 
- **Node.js/Express** server for primary API endpoints and development tooling
- **FastAPI (Python)** backend for AI-specific operations and ML integrations

**Data Layer**: 
- In-memory storage implementation with interface-based design for easy database migration
- Drizzle ORM configured for PostgreSQL with type-safe schema definitions
- Multi-tenant data isolation built into the storage layer

**API Design**: RESTful endpoints organized by feature domains (tenants, agents, playground) with consistent error handling and request validation using Zod schemas.

### Database Design

**PostgreSQL Schema** with the following core entities:
- **Tenants**: Company-level isolation with settings and metadata
- **Users**: User accounts linked to tenants with role-based access
- **Agents**: AI agent configurations including model settings, prompts, and status
- **Data Sources**: Content ingestion tracking with metadata and processing status
- **Conversations**: Query/response history for analytics and improvement

**Multi-tenancy**: Enforced at the database level with tenant_id foreign keys and collection namespacing for vector data.

### Vector Database Integration

**ChromaDB** for semantic search capabilities:
- Tenant-isolated collections using naming convention `tenant_{id}_agent_{id}`
- Configurable embedding providers (OpenAI, Cohere) with pluggable architecture
- Hybrid search combining vector similarity with BM25 lexical matching

### AI/ML Pipeline

**LangChain-based** orchestration for:
- Document processing and smart chunking (500 tokens with 20% overlap)
- Multi-provider embedding generation with fallback support
- RAG query processing with source attribution and confidence scoring

**Background Processing**: 
- Redis + RQ for asynchronous document ingestion and indexing
- Incremental indexing support with versioning and checksum validation

### Authentication & Security

**Multi-tenant Security**:
- Tenant-level data isolation across all system components
- Short-lived tokens for embedded widgets
- Configurable quotas and rate limiting per tenant/agent

**Data Privacy**:
- PII detection and redaction capabilities during ingestion
- Audit logging for compliance and monitoring
- Encryption at rest for sensitive data

## External Dependencies

**Database Services**:
- PostgreSQL for relational data storage
- ChromaDB for vector embeddings and semantic search
- Redis for caching and background job processing

**AI/ML Services**:
- OpenAI API for embeddings and language model inference
- Cohere API as alternative embedding provider
- LangChain framework for RAG orchestration

**Development Tools**:
- Vite for frontend build tooling and development server
- Drizzle Kit for database migrations and schema management
- TanStack Query for client-side data fetching and caching

**UI/UX Libraries**:
- Radix UI for accessible component primitives
- Tailwind CSS for styling and responsive design
- Lucide React for consistent iconography

**Background Processing**:
- RQ (Redis Queue) for Python-based background workers
- Connect-pg-simple for session storage

**Type Safety**:
- TypeScript across the entire stack
- Zod for runtime type validation and schema definitions
- Shared schema definitions between frontend and backend