from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete
from sqlalchemy.orm import selectinload
from typing import Optional, List
from uuid import UUID

from models.agent import Agent, Conversation
from models.data_source import DataSource


class AgentRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, agent_id: str) -> Optional[Agent]:
        """Get agent by ID with relationships loaded"""
        try:
            query = select(Agent).options(
                selectinload(Agent.data_sources),
                selectinload(Agent.conversations)
            ).where(Agent.id == UUID(agent_id))
            result = await self.db.execute(query)
            return result.scalar_one_or_none()
        except Exception:
            return None

    async def get_by_tenant_id(self, tenant_id: str) -> List[Agent]:
        """Get all agents for a tenant"""
        query = select(Agent).where(Agent.tenant_id == UUID(tenant_id))
        result = await self.db.execute(query)
        return result.scalars().all()

    async def create(self, agent_data: dict) -> Agent:
        """Create a new agent"""
        # Convert string tenant_id to UUID if needed
        if "tenant_id" in agent_data and isinstance(agent_data["tenant_id"], str):
            agent_data["tenant_id"] = UUID(agent_data["tenant_id"])
        
        agent = Agent(**agent_data)
        self.db.add(agent)
        await self.db.commit()
        await self.db.refresh(agent)
        return agent

    async def update(self, agent_id: str, updates: dict) -> Optional[Agent]:
        """Update agent"""
        query = update(Agent).where(Agent.id == UUID(agent_id)).values(**updates)
        await self.db.execute(query)
        await self.db.commit()
        
        return await self.get_by_id(agent_id)

    async def delete(self, agent_id: str) -> bool:
        """Delete agent and all related data"""
        query = delete(Agent).where(Agent.id == UUID(agent_id))
        result = await self.db.execute(query)
        await self.db.commit()
        
        return result.rowcount > 0

    async def get_by_name_and_tenant(self, name: str, tenant_id: str) -> Optional[Agent]:
        """Get agent by name within a tenant"""
        query = select(Agent).where(
            Agent.name == name,
            Agent.tenant_id == UUID(tenant_id)
        )
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def list_by_status(self, tenant_id: str, status: str) -> List[Agent]:
        """List agents by status for a tenant"""
        query = select(Agent).where(
            Agent.tenant_id == UUID(tenant_id),
            Agent.status == status
        )
        result = await self.db.execute(query)
        return result.scalars().all()

    async def update_status(self, agent_id: str, status: str) -> bool:
        """Update agent status"""
        query = update(Agent).where(Agent.id == UUID(agent_id)).values(status=status)
        result = await self.db.execute(query)
        await self.db.commit()
        
        return result.rowcount > 0

    async def get_agent_with_sources(self, agent_id: str) -> Optional[Agent]:
        """Get agent with all data sources loaded"""
        query = select(Agent).options(
            selectinload(Agent.data_sources)
        ).where(Agent.id == UUID(agent_id))
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def get_conversations(self, agent_id: str, limit: int = 50) -> List[Conversation]:
        """Get conversations for an agent"""
        query = select(Conversation).where(
            Conversation.agent_id == UUID(agent_id)
        ).order_by(Conversation.created_at.desc()).limit(limit)
        result = await self.db.execute(query)
        return result.scalars().all()

    async def count_by_tenant(self, tenant_id: str) -> int:
        """Count agents for a tenant"""
        query = select(Agent).where(Agent.tenant_id == UUID(tenant_id))
        result = await self.db.execute(query)
        return len(result.scalars().all())

    async def count_active_by_tenant(self, tenant_id: str) -> int:
        """Count active agents for a tenant"""
        query = select(Agent).where(
            Agent.tenant_id == UUID(tenant_id),
            Agent.status == "active"
        )
        result = await self.db.execute(query)
        return len(result.scalars().all())
