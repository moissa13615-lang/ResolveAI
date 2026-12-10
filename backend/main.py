from typing import Literal
from pydantic import BaseModel
from fastapi import FastAPI, HTTPException
from database import get_connection
from fastapi.middleware.cors import CORSMiddleware

class TicketCreate(BaseModel):
    title: str
    description: str
    category: str
    submitted_by: int
app = FastAPI(
    title="ResolveAI API",
    description="AI-Powered IT Help Desk and Automation Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
class TicketStatusUpdate(BaseModel):
    status: Literal[
        "Open",
        "In Progress",
        "Pending",
        "Resolved",
        "Closed"
    ]


class TicketAssignment(BaseModel):
    assigned_to: int | None


class TicketPriorityUpdate(BaseModel):
    priority: Literal[
        "Low",
        "Medium",
        "High",
        "Critical"
    ]
@app.get("/")
def home():
    return {
        "message": "Welcome to ResolveAI!",
        "status": "running",
        "project": "AI-Powered IT Help Desk"
    }

@app.get("/tickets")
def get_tickets(
    status: Literal[
        "Open", "In Progress", "Pending", "Resolved", "Closed"
    ] | None = None,
    priority: Literal[
        "Low", "Medium", "High", "Critical"
    ] | None = None,
    search: str | None = None
):
    connection = get_connection()

    try:
        query = "SELECT * FROM tickets WHERE 1=1"
        parameters = []

        if status is not None:
            query += " AND status = ?"
            parameters.append(status)

        if priority is not None:
            query += " AND priority = ?"
            parameters.append(priority)

        if search is not None:
            query += " AND (title LIKE ? OR description LIKE ?)"
            parameters.extend([f"%{search}%", f"%{search}%"])

        rows = connection.execute(
            query, parameters
        ).fetchall()

        return [dict(row) for row in rows]

    finally:
        connection.close()

@app.get("/tickets/{ticket_id}")
def get_ticket(ticket_id: int):
    connection = get_connection()

    row = connection.execute(
        "SELECT * FROM tickets WHERE id = ?",
        (ticket_id,)
    ).fetchone()

    connection.close()

    if row is None:
        raise HTTPException(status_code=404, detail="Ticket not found")

    return dict(row)

@app.post("/tickets", status_code=201)
def create_ticket(ticket: TicketCreate):
    connection = get_connection()

    try:
        user = connection.execute(
            "SELECT id FROM users WHERE id = ?",
            (ticket.submitted_by,)
        ).fetchone()

        if user is None:
            raise HTTPException(
                status_code=404,
                detail="User not found"
            )

        cursor = connection.execute("""
            INSERT INTO tickets (
                title,
                description,
                category,
                submitted_by
            )
            VALUES (?, ?, ?, ?)
        """, (
            ticket.title,
            ticket.description,
            ticket.category,
            ticket.submitted_by
        ))

        connection.commit()

        new_ticket = connection.execute(
            "SELECT * FROM tickets WHERE id = ?",
            (cursor.lastrowid,)
        ).fetchone()

        return dict(new_ticket)

    finally:
        connection.close()

@app.patch("/tickets/{ticket_id}/status")
def update_ticket_status(ticket_id: int, ticket: TicketStatusUpdate):
    connection = get_connection()

    try:
        cursor = connection.execute("""
            UPDATE tickets
            SET status = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        """, (ticket.status, ticket_id))

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Ticket not found"
            )

        connection.commit()

        updated_ticket = connection.execute(
            "SELECT * FROM tickets WHERE id = ?",
            (ticket_id,)
        ).fetchone()

        return dict(updated_ticket)

    finally:
        connection.close()

@app.patch("/tickets/{ticket_id}/assign")
def assign_ticket(ticket_id: int, assignment: TicketAssignment):
    connection = get_connection()

    try:
        ticket = connection.execute(
            "SELECT id FROM tickets WHERE id = ?",
            (ticket_id,)
        ).fetchone()

        if ticket is None:
            raise HTTPException(
                status_code=404,
                detail="Ticket not found"
            )

        if assignment.assigned_to is not None:
            technician = connection.execute(
                "SELECT id, role FROM users WHERE id = ?",
                (assignment.assigned_to,)
            ).fetchone()

            if technician is None:
                raise HTTPException(
                    status_code=404,
                    detail="User not found"
                )

            if technician["role"] != "IT Technician":
                raise HTTPException(
                    status_code=400,
                    detail="User is not an IT Technician"
                )

        connection.execute("""
            UPDATE tickets
            SET assigned_to = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        """, (assignment.assigned_to, ticket_id))

        connection.commit()

        updated_ticket = connection.execute(
            "SELECT * FROM tickets WHERE id = ?",
            (ticket_id,)
        ).fetchone()

        return dict(updated_ticket)

    finally:
        connection.close()


@app.patch("/tickets/{ticket_id}/priority")
def update_ticket_priority(ticket_id: int, ticket: TicketPriorityUpdate):
    connection = get_connection()

    try:
        cursor = connection.execute("""
            UPDATE tickets
            SET priority = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        """, (ticket.priority, ticket_id))

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Ticket not found"
            )

        connection.commit()

        updated_ticket = connection.execute(
            "SELECT * FROM tickets WHERE id = ?",
            (ticket_id,)
        ).fetchone()

        return dict(updated_ticket)

    finally:
        connection.close()

@app.get("/users")
def get_users():
    connection = get_connection()

    try:
        users = connection.execute(
            "SELECT id, name, role FROM users ORDER BY name"
        ).fetchall()

        return [dict(user) for user in users]

    finally:
        connection.close()