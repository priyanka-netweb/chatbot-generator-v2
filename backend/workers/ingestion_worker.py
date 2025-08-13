import asyncio
import logging
from typing import Dict, Any, List
from rq import Worker, Queue
from redis import Redis
import json
import hashlib

from database import async_session
from models.data_source import DataSource
from services.vector_service import VectorService
from services.chunking_service import ChunkingService
from repositories.agent_repository import AgentRepository
from config import settings

logger = logging.getLogger(__name__)


class IngestionWorker:
    def __init__(self):
        self.redis_client = Redis.from_url(settings.redis_url)
        self.queue = Queue('ingestion', connection=self.redis_client)
        self.vector_service = VectorService()
        self.chunking_service = ChunkingService()

    def start_worker(self):
        """Start the RQ worker"""
        worker = Worker([self.queue], connection=self.redis_client)
        logger.info("Starting ingestion worker...")
        worker.work()

    async def enqueue_processing(
        self, 
        data_source_id: str, 
        agent_id: str, 
        tenant_id: str
    ) -> str:
        """Enqueue a data source for processing"""
        job = self.queue.enqueue(
            'process_data_source_job',
            data_source_id,
            agent_id,
            tenant_id,
            job_timeout='10m'
        )
        logger.info(f"Enqueued processing job {job.id} for data source {data_source_id}")
        return job.id

    async def process_data_source(
        self, 
        data_source_id: str, 
        agent_id: str, 
        tenant_id: str
    ) -> bool:
        """Process a data source: chunk, embed, and index"""
        async with async_session() as db:
            try:
                # Get data source
                data_source = await db.get(DataSource, data_source_id)
                if not data_source:
                    logger.error(f"Data source {data_source_id} not found")
                    return False

                # Update status to processing
                data_source.status = "processing"
                await db.commit()

                logger.info(f"Processing data source: {data_source.name}")

                # Step 1: Smart chunking
                chunks = await self._chunk_content(data_source)
                logger.info(f"Created {len(chunks)} chunks")

                # Step 2: Generate embeddings
                embeddings = await self.vector_service.generate_embeddings(
                    [chunk["text"] for chunk in chunks]
                )
                logger.info(f"Generated {len(embeddings)} embeddings")

                # Step 3: Store in vector database
                await self.vector_service.store_embeddings(
                    tenant_id=tenant_id,
                    agent_id=agent_id,
                    data_source_id=data_source_id,
                    chunks=[chunk["text"] for chunk in chunks],
                    embeddings=embeddings
                )
                logger.info("Stored embeddings in vector database")

                # Step 4: Update metadata
                data_source.metadata = {
                    **data_source.metadata,
                    "chunks_count": len(chunks),
                    "processing_completed_at": asyncio.get_event_loop().time(),
                    "embedding_model": "text-embedding-ada-002"  # or detect from settings
                }
                data_source.status = "indexed"
                await db.commit()

                # Step 5: Check if agent should be activated
                await self._check_agent_activation(agent_id, db)

                logger.info(f"Successfully processed data source {data_source_id}")
                return True

            except Exception as e:
                logger.error(f"Error processing data source {data_source_id}: {e}")
                
                # Update status to failed
                if data_source:
                    data_source.status = "failed"
                    data_source.metadata = {
                        **data_source.metadata,
                        "error": str(e),
                        "failed_at": asyncio.get_event_loop().time()
                    }
                    await db.commit()
                
                return False

    async def _chunk_content(self, data_source: DataSource) -> List[Dict[str, Any]]:
        """Smart chunking with sentence awareness and metadata preservation"""
        content = data_source.content
        
        # Use chunking service based on data source type
        if data_source.type == "file":
            return await self.chunking_service.chunk_document(
                content, 
                data_source.name,
                data_source.metadata
            )
        elif data_source.type == "url":
            return await self.chunking_service.chunk_web_content(
                content,
                data_source.metadata.get("url", "")
            )
        else:  # text
            return await self.chunking_service.chunk_text(content)

    async def _check_agent_activation(self, agent_id: str, db):
        """Check if agent should be activated after processing"""
        agent_repo = AgentRepository(db)
        agent = await agent_repo.get_agent_with_sources(agent_id)
        
        if not agent:
            return

        # Count indexed sources
        indexed_sources = sum(
            1 for source in agent.data_sources 
            if source.status == "indexed"
        )

        # If agent has indexed sources and is in training status, activate it
        if indexed_sources > 0 and agent.status == "training":
            await agent_repo.update_status(agent_id, "active")
            logger.info(f"Activated agent {agent_id} with {indexed_sources} indexed sources")

    async def reprocess_data_source(
        self, 
        data_source_id: str, 
        agent_id: str, 
        tenant_id: str
    ) -> bool:
        """Reprocess a data source (for updates or failures)"""
        # First, clean up existing embeddings
        await self.vector_service.delete_data_source_embeddings(
            tenant_id, agent_id, data_source_id
        )
        
        # Then process normally
        return await self.process_data_source(data_source_id, agent_id, tenant_id)

    def get_job_status(self, job_id: str) -> Dict[str, Any]:
        """Get the status of a processing job"""
        from rq.job import Job
        
        try:
            job = Job.fetch(job_id, connection=self.redis_client)
            return {
                "job_id": job_id,
                "status": job.get_status(),
                "result": job.result,
                "created_at": job.created_at.isoformat() if job.created_at else None,
                "started_at": job.started_at.isoformat() if job.started_at else None,
                "ended_at": job.ended_at.isoformat() if job.ended_at else None,
                "exc_info": job.exc_info
            }
        except Exception as e:
            return {
                "job_id": job_id,
                "status": "not_found",
                "error": str(e)
            }


# Job function for RQ (must be importable at module level)
async def process_data_source_job(data_source_id: str, agent_id: str, tenant_id: str):
    """RQ job function for processing data sources"""
    worker = IngestionWorker()
    return await worker.process_data_source(data_source_id, agent_id, tenant_id)


class ChunkingService:
    """Service for intelligent text chunking"""
    
    def __init__(self):
        self.chunk_size = settings.default_chunk_size
        self.overlap_ratio = settings.chunk_overlap_percentage

    async def chunk_document(
        self, 
        content: str, 
        filename: str, 
        metadata: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """Chunk document content with file-specific logic"""
        # Detect file type and apply appropriate chunking
        if filename.endswith('.pdf'):
            return await self._chunk_pdf_content(content, metadata)
        elif filename.endswith(('.doc', '.docx')):
            return await self._chunk_word_content(content, metadata)
        else:
            return await self.chunk_text(content)

    async def chunk_text(self, content: str) -> List[Dict[str, Any]]:
        """Basic text chunking with sentence awareness"""
        # Split into sentences first
        sentences = self._split_into_sentences(content)
        
        chunks = []
        current_chunk = []
        current_length = 0
        
        for sentence in sentences:
            sentence_length = len(sentence.split())
            
            # If adding this sentence would exceed chunk size, start new chunk
            if current_length + sentence_length > self.chunk_size and current_chunk:
                chunk_text = ' '.join(current_chunk)
                chunks.append({
                    "text": chunk_text,
                    "metadata": {
                        "chunk_index": len(chunks),
                        "token_count": current_length,
                        "sentence_count": len(current_chunk)
                    }
                })
                
                # Handle overlap
                overlap_size = int(len(current_chunk) * self.overlap_ratio)
                current_chunk = current_chunk[-overlap_size:] if overlap_size > 0 else []
                current_length = sum(len(s.split()) for s in current_chunk)
            
            current_chunk.append(sentence)
            current_length += sentence_length
        
        # Add final chunk
        if current_chunk:
            chunk_text = ' '.join(current_chunk)
            chunks.append({
                "text": chunk_text,
                "metadata": {
                    "chunk_index": len(chunks),
                    "token_count": current_length,
                    "sentence_count": len(current_chunk)
                }
            })
        
        return chunks

    async def chunk_web_content(self, content: str, url: str) -> List[Dict[str, Any]]:
        """Chunk web content with URL metadata"""
        base_chunks = await self.chunk_text(content)
        
        # Add URL metadata to each chunk
        for chunk in base_chunks:
            chunk["metadata"]["source_url"] = url
            chunk["metadata"]["content_type"] = "web"
        
        return base_chunks

    def _split_into_sentences(self, text: str) -> List[str]:
        """Simple sentence splitting - in production, use NLTK or spaCy"""
        import re
        
        # Basic sentence splitting - handles common cases
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        
        return sentences

    async def _chunk_pdf_content(
        self, 
        content: str, 
        metadata: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """PDF-specific chunking logic"""
        chunks = await self.chunk_text(content)
        
        # Add PDF-specific metadata
        for chunk in chunks:
            chunk["metadata"]["content_type"] = "pdf"
            chunk["metadata"]["file_size"] = metadata.get("file_size", 0)
        
        return chunks

    async def _chunk_word_content(
        self, 
        content: str, 
        metadata: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """Word document specific chunking logic"""
        chunks = await self.chunk_text(content)
        
        # Add Word-specific metadata
        for chunk in chunks:
            chunk["metadata"]["content_type"] = "word"
            chunk["metadata"]["file_size"] = metadata.get("file_size", 0)
        
        return chunks
