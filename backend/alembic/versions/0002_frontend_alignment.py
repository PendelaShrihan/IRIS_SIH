"""frontend alignment schema updates

Revision ID: 0002_frontend_alignment
Revises: 0001_initial_schema
Create Date: 2026-12-17

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_frontend_alignment"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("zone", sa.String(length=128), nullable=True))

    op.add_column(
        "inspections",
        sa.Column("source", sa.String(length=32), nullable=False, server_default="SCAN"),
    )
    op.add_column("inspections", sa.Column("product_name", sa.String(length=255), nullable=True))
    op.add_column("inspections", sa.Column("barcode", sa.String(length=64), nullable=True))
    op.add_column("inspections", sa.Column("location", sa.String(length=255), nullable=True))

    with op.batch_alter_table("extracted_fields") as batch_op:
        batch_op.alter_column("image_id", existing_type=sa.String(length=36), nullable=True)

    op.create_table(
        "consumer_complaints",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=True),
        sa.Column("barcode", sa.String(length=64), nullable=True),
        sa.Column("product_name", sa.String(length=255), nullable=False),
        sa.Column("field_name", sa.String(length=64), nullable=True),
        sa.Column("issue_summary", sa.Text(), nullable=False),
        sa.Column("location", sa.String(length=255), nullable=True),
        sa.Column("reporter_contact", sa.String(length=128), nullable=True),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_consumer_complaints_user_id", "consumer_complaints", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_consumer_complaints_user_id", table_name="consumer_complaints")
    op.drop_table("consumer_complaints")

    with op.batch_alter_table("extracted_fields") as batch_op:
        batch_op.alter_column("image_id", existing_type=sa.String(length=36), nullable=False)

    op.drop_column("inspections", "location")
    op.drop_column("inspections", "barcode")
    op.drop_column("inspections", "product_name")
    op.drop_column("inspections", "source")
    op.drop_column("users", "zone")
