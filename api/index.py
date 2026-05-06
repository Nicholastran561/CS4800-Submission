from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
import httpx
import os
from dotenv import load_dotenv

load_dotenv(".env.local")

app = FastAPI(title="CPP Discord Directory API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        o for o in ["http://localhost:3000", os.getenv("NEXT_PUBLIC_SITE_URL", "")] if o
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DISCORD_API = "https://discord.com/api/v10"


@app.get("/api/py/health")
def health():
    return {"status": "ok"}


@app.get("/api/py/discord/invite/{invite_code}")
async def fetch_invite(invite_code: str):
    """Fetch server metadata from a Discord invite code."""
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            f"{DISCORD_API}/invites/{invite_code}?with_counts=true"
        )
    if resp.status_code == 404:
        raise HTTPException(status_code=404, detail="Invite not found or expired")
    if resp.status_code != 200:
        raise HTTPException(status_code=400, detail="Could not fetch invite")

    data = resp.json()
    guild = data.get("guild", {})
    icon_hash = guild.get("icon")
    guild_id = guild.get("id")

    return {
        "guild_id": guild_id,
        "name": guild.get("name"),
        "description": guild.get("description"),
        "member_count": data.get("approximate_member_count"),
        "icon_url": (
            f"https://cdn.discordapp.com/icons/{guild_id}/{icon_hash}.png"
            if icon_hash
            else None
        ),
    }
