from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
import hashlib
import uuid

from models.data_source import DataSource
from services.vector_service import VectorService


class IngestionService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.vector_service = VectorService()

    async def ingest_file(self, agent_id: str, file) -> DataSource:
        """Ingest a file upload"""
        # Read file content
        content = await file.read()
        content_str = content.decode('utf-8')
        
        # Generate checksum
        checksum = hashlib.md5(content).hexdigest()
        
        # Create data source
        data_source = DataSource(
            agent_id=agent_id,
            type="file",
            name=file.filename,
            content=content_str,
            metadata={
                "file_size": len(content),
                "content_type": file.content_type
            },
            status="processing",
            checksum=checksum
        )
        
        self.db.add(data_source)
        await self.db.commit()
        await self.db.refresh(data_source)
        
        # Start background processing
        await self._process_data_source(data_source)
        
        return data_source

    async def ingest_text(self, agent_id: str, text_content: str) -> DataSource:
        """Ingest raw text content"""
        # Generate checksum
        checksum = hashlib.md5(text_content.encode()).hexdigest()
        
        # Create data source
        data_source = DataSource(
            agent_id=agent_id,
            type="text",
            name=f"Text Content {str(uuid.uuid4())[:8]}",
            content=text_content,
            metadata={
                "character_count": len(text_content)
            },
            status="processing",
            checksum=checksum
        )
        
        self.db.add(data_source)
        await self.db.commit()
        await self.db.refresh(data_source)
        
        # Start background processing
        await self._process_data_source(data_source)
        
        return data_source

    async def ingest_url(self, agent_id: str, url: str) -> DataSource:
        """Ingest content from a URL"""
        # For now, simulate URL content extraction
        # In real implementation, would fetch and parse URL content
        content = f"Content extracted from {url}..."
        checksum = hashlib.md5(content.encode()).hexdigest()
        
        # Create data source
        data_source = DataSource(
            agent_id=agent_id,
            type="url",
            name=url,
            content=content,
            metadata={
                "url": url,
                "extracted_at": "2024-01-01T00:00:00Z"
            },
            status="processing",
            checksum=checksum
        )
        
        self.db.add(data_source)
        await self.db.commit()
        await self.db.refresh(data_source)
        
        # Start background processing
        await self._process_data_source(data_source)
        
        return data_source

    async def _process_data_source(self, data_source: DataSource):
        """Process a data source (chunking, embedding, indexing)"""
        try:
            # 1. Smart chunking
            chunks = await self._chunk_content(data_source.content)
            
            # 2. Generate embeddings
            embeddings = await self.vector_service.generate_embeddings(chunks)
            
            # 3. Store in vector database
            await self.vector_service.store_embeddings(
                data_source.agent_id,
                data_source.id,
                chunks,
                embeddings
            )
            
            # 4. Update status
            data_source.status = "indexed"
            await self.db.commit()
            
        except Exception as e:
            # Update status to failed
            data_source.status = "failed"
            data_source.metadata = {
                **data_source.metadata,
                "error": str(e)
            }
            await self.db.commit()

    async def _chunk_content(self, content: str) -> list:
        """Smart chunking with sentence awareness"""
        # Simplified chunking - in real implementation would use
        # LangChain text splitters, sentence boundary detection, etc.
        
        chunk_size = 500  # tokens
        overlap = int(chunk_size * 0.2)  # 20% overlap
        
        words = content.split()
        chunks = []
        
        for i in range(0, len(words), chunk_size - overlap):
            chunk = ' '.join(words[i:i + chunk_size])
            chunks.append(chunk)
        
        return chunks
