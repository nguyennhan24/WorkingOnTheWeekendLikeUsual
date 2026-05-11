import argparse
import json
import sys

import httpx


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Demo Sprint 2 streaming chat endpoint.")
    parser.add_argument("question", help="Question to send to the RAG API.")
    parser.add_argument("--session-id", default="demo-sprint2", help="Chat session id.")
    parser.add_argument("--top-k", type=int, default=5, help="Number of chunks to retrieve.")
    parser.add_argument("--base-url", default="http://localhost:8000", help="FastAPI base URL.")
    parser.add_argument(
        "--format",
        choices=["text", "sse"],
        default="text",
        help="Use text for terminal demos or sse for frontend-style events.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    url = f"{args.base_url.rstrip('/')}/api/v1/chat/stream"
    payload = {
        "session_id": args.session_id,
        "question": args.question,
        "top_k": args.top_k,
        "stream_format": args.format,
    }

    try:
        with httpx.stream("POST", url, json=payload, timeout=None) as response:
            response.raise_for_status()
            print(f"[session] {response.headers.get('x-chat-session-id', args.session_id)}")
            print("[answer] ", end="", flush=True)
            for chunk in response.iter_text():
                print(chunk, end="", flush=True)
            print()
    except httpx.HTTPError as exc:
        print(f"[error] {exc}", file=sys.stderr)
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
