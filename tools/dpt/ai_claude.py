# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — gọi Claude (Anthropic) cho ai_assist.py. Sư cho dùng Claude API 02/12/2026.
# Khoá đọc từ biến môi trường ANTHROPIC_API_KEY (GitHub Secrets), không bao giờ vào kho.
# Mô hình: CLAUDE_MODEL (mặc định claude-opus-5-5). Độ suy nghĩ: CLAUDE_EFFORT (low, medium, high; mặc định medium).
# Đầu ra ép theo lược đồ JSON (structured outputs), nên không còn lỗi "JSON hỏng" như với Gemini.
# Cần gói `anthropic` (workflow cài khi chọn nhà cung cấp claude).
import json, os

import anthropic

# Giá công bố của Anthropic, USD cho 1 triệu token (vào, ra). Token suy nghĩ tính như token ra.
PRICE = {
    "claude-opus-5-5":   (4.00, 20.00),
    "claude-sonnet-5-5": (2.00, 10.00),
    "claude-haiku-5-5":  (0.10, 0.50),
}

SCHEMA = {
    "type": "object",
    "properties": {
        "pairs": {"type": "array", "items": {
            "type": "object",
            "properties": {
                "p": {"type": "array", "items": {"type": "string"}},
                "v": {"type": "array", "items": {"type": "integer"}},
                "reason": {"type": "string"},
                "evidence": {"type": "array", "items": {"type": "array", "items": {"type": "string"}}},
            },
            "required": ["p", "v", "reason", "evidence"],
            "additionalProperties": False,
        }},
        "agrees_with_machine": {"type": "boolean"},
        "note": {"type": "string"},
    },
    "required": ["pairs", "agrees_with_machine", "note"],
    "additionalProperties": False,
}

_client = None

def model_name():
    return os.environ.get("CLAUDE_MODEL") or "claude-opus-5-5"

def cost(model, tin, tout):
    pi, po = PRICE.get(model, PRICE["claude-opus-5-5"])
    return tin / 1e6 * pi + tout / 1e6 * po

def ask_claude(prompt, schema=None, model=None, effort=None):
    """Một lượt hỏi. Trả (mô hình đã trả lời, đáp án dạng dict, {"in": token vào, "out": token ra})."""
    global _client
    if _client is None:
        if not os.environ.get("ANTHROPIC_API_KEY"):
            raise SystemExit("Thiếu khoá ANTHROPIC_API_KEY trong biến môi trường.")
        _client = anthropic.Anthropic(max_retries=3)   # SDK tự thử lại khi 429, 5xx; lượt lỗi không bị tính tiền
    try:
        r = _client.beta.messages.create(
            model=model or model_name(),
            max_tokens=16000,
            output_config={"effort": effort or os.environ.get("CLAUDE_EFFORT") or "medium",
                           "format": {"type": "json_schema", "schema": schema or SCHEMA}},
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",   # nếu bộ lọc an toàn từ chối nhầm, máy chủ tự hỏi lại bằng mô hình dự phòng
            messages=[{"role": "user", "content": prompt}],
        )
    except (anthropic.AuthenticationError, anthropic.PermissionDeniedError, anthropic.NotFoundError) as e:
        raise SystemExit(f"Claude từ chối ({e.status_code}): {e.message}. Dừng lại; kiểm tra khoá, mô hình hoặc tài khoản.")
    except anthropic.BadRequestError as e:
        if "credit" in str(e.message).lower() or "billing" in str(e.message).lower():
            raise SystemExit(f"Tài khoản Claude hết tiền hoặc chưa bật thanh toán: {e.message}")
        raise
    usage = {"in": r.usage.input_tokens + (r.usage.cache_read_input_tokens or 0) + (r.usage.cache_creation_input_tokens or 0),
             "out": r.usage.output_tokens}
    if r.stop_reason == "refusal":
        raise RuntimeError(f"Claude không trả lời hàng này (refusal: {getattr(r.stop_details, 'category', None)})")
    if r.stop_reason == "max_tokens":
        raise RuntimeError("câu trả lời bị cắt (max_tokens)")
    text = next(b.text for b in r.content if b.type == "text")
    return r.model, json.loads(text), usage
