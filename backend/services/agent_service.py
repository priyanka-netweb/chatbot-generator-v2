from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, select
from typing import List, Optional, Dict, Any
import json

from repositories.agent_repository import AgentRepository
from repositories.tenant_repository import TenantRepository
from models.agent import Agent, Conversation
from models.data_source import DataSource
from services.ingestion_service import IngestionService


class AgentService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.agent_repo = AgentRepository(db)
        self.tenant_repo = TenantRepository(db)
        self.ingestion_service = IngestionService(db)

    async def create_agent(self, tenant_id: str, request) -> Agent:
        """Create a new agent"""
        agent_data = {
            "tenant_id": tenant_id,
            "name": request.name,
            "description": request.description,
            "system_prompt": request.system_prompt,
            "model": request.model,
            "temperature": request.temperature,
            "max_tokens": request.max_tokens,
            "require_citations": request.require_citations,
            "status": "inactive"
        }
        
        return await self.agent_repo.create(agent_data)

    async def update_agent(self, agent_id: str, request) -> Agent:
        """Update an agent"""
        update_data = request.dict(exclude_unset=True)
        return await self.agent_repo.update(agent_id, update_data)

    async def update_agent_config(self, agent_id: str, config_data: Dict[str, Any]) -> Agent:
        """Update agent configuration"""
        # Map config keys to agent model fields
        agent_updates = {}
        
        if "model" in config_data:
            agent_updates["model"] = config_data["model"]
        if "temperature" in config_data:
            agent_updates["temperature"] = config_data["temperature"]
        if "maxTokens" in config_data:
            agent_updates["max_tokens"] = config_data["maxTokens"]
        if "systemPrompt" in config_data:
            agent_updates["system_prompt"] = config_data["systemPrompt"]
        if "requireCitations" in config_data:
            agent_updates["require_citations"] = config_data["requireCitations"]
        
        return await self.agent_repo.update(agent_id, agent_updates)

    async def delete_agent(self, agent_id: str) -> bool:
        """Delete an agent"""
        return await self.agent_repo.delete(agent_id)

    async def get_agent_sources(self, agent_id: str) -> List[DataSource]:
        """Get all data sources for an agent"""
        query = select(DataSource).where(DataSource.agent_id == agent_id)
        result = await self.db.execute(query)
        return result.scalars().all()

    async def ingest_data(
        self, 
        agent_id: str, 
        files=None, 
        text_content=None, 
        urls=None
    ) -> Dict[str, Any]:
        """Ingest data into an agent"""
        ingested_sources = []
        
        # Handle file uploads
        if files:
            for file in files:
                source = await self.ingestion_service.ingest_file(agent_id, file)
                ingested_sources.append(source)
        
        # Handle text content
        if text_content:
            source = await self.ingestion_service.ingest_text(agent_id, text_content)
            ingested_sources.append(source)
        
        # Handle URLs
        if urls:
            url_list = json.loads(urls) if isinstance(urls, str) else urls
            for url in url_list:
                source = await self.ingestion_service.ingest_url(agent_id, url)
                ingested_sources.append(source)
        
        # Update agent status to training if it has sources
        if ingested_sources:
            await self.agent_repo.update(agent_id, {"status": "training"})
        
        return {
            "message": f"Successfully ingested {len(ingested_sources)} data sources",
            "sources": ingested_sources
        }

    async def get_tenant_stats(self, tenant_id: str) -> Dict[str, Any]:
        """Get statistics for a tenant"""
        # Get agent counts
        agent_query = select(func.count(Agent.id)).where(Agent.tenant_id == tenant_id)
        total_agents = (await self.db.execute(agent_query)).scalar()
        
        active_agent_query = select(func.count(Agent.id)).where(
            Agent.tenant_id == tenant_id,
            Agent.status == "active"
        )
        active_agents = (await self.db.execute(active_agent_query)).scalar()
        
        # Get conversation count
        conversation_query = select(func.count(Conversation.id)).join(Agent).where(
            Agent.tenant_id == tenant_id
        )
        total_queries = (await self.db.execute(conversation_query)).scalar()
        
        # Get data source count
        data_source_query = select(func.count(DataSource.id)).join(Agent).where(
            Agent.tenant_id == tenant_id
        )
        data_sources = (await self.db.execute(data_source_query)).scalar()
        
        return {
            "totalAgents": total_agents or 0,
            "activeAgents": active_agents or 0,
            "totalQueries": total_queries or 0,
            "dataSources": data_sources or 0,
        }
