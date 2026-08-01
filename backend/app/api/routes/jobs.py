from fastapi import APIRouter, HTTPException, Depends
from rq.job import Job
from app.workers.queue import redis_conn
from app.schemas.base import SuccessResponse, ErrorResponse

router = APIRouter()

@router.get("/{job_id}", response_model=SuccessResponse[dict])
async def get_job_status(job_id: str):
    """Fetch the status and result of a background job."""
    try:
        job = Job.fetch(job_id, connection=redis_conn)
        
        return SuccessResponse(
            data={
                "id": job.id,
                "status": job.get_status(),
                "created_at": job.created_at.isoformat() if job.created_at else None,
                "enqueued_at": job.enqueued_at.isoformat() if job.enqueued_at else None,
                "started_at": job.started_at.isoformat() if job.started_at else None,
                "ended_at": job.ended_at.isoformat() if job.ended_at else None,
                "result": job.result if job.is_finished else None,
                "error": job.exc_info if job.is_failed else None,
            }
        )
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"Job not found: {str(e)}")
