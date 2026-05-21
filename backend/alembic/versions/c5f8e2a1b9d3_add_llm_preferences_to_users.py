"""Add LLM preferences to users table

Revision ID: c5f8e2a1b9d3
Revises: b98f2c1d3e4f
Create Date: 2026-05-20 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'c5f8e2a1b9d3'
down_revision = 'b98f2c1d3e4f'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('users',
        sa.Column('preferred_llm_provider', sa.String(), server_default='gemini'))
    op.add_column('users',
        sa.Column('preferred_llm_model', sa.String(), server_default='gemini-2.5-flash'))


def downgrade():
    op.drop_column('users', 'preferred_llm_model')
    op.drop_column('users', 'preferred_llm_provider')
