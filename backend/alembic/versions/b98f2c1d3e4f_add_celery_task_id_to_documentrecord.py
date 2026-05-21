"""Add celery_task_id to DocumentRecord

Revision ID: b98f2c1d3e4f
Revises: af769e39e131
Create Date: 2026-05-19 08:52:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b98f2c1d3e4f'
down_revision = 'af769e39e131'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('documents', sa.Column('celery_task_id', sa.String(), nullable=True))


def downgrade():
    op.drop_column('documents', 'celery_task_id')
