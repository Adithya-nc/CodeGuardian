import redis
from rq import Queue
from app.core.config import settings

# Setup Redis connection
redis_conn = redis.from_url(settings.REDIS_URL)

# Setup RQ Queues
# High priority queue for quick, UI-blocking tasks
high_queue = Queue('high', connection=redis_conn)
# Default queue for standard background analysis
default_queue = Queue('default', connection=redis_conn)
# Low priority queue for batch indexing or massive report generation
low_queue = Queue('low', connection=redis_conn)

def enqueue_task(func, *args, queue_name='default', **kwargs):
    """Helper to enqueue a task to a specific queue."""
    queues = {
        'high': high_queue,
        'default': default_queue,
        'low': low_queue
    }
    target_queue = queues.get(queue_name, default_queue)
    job = target_queue.enqueue(func, *args, **kwargs)
    return job.id
