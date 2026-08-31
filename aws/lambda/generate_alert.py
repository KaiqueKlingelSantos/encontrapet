import json
import logging
import os
from typing import Any

import boto3
from botocore.exceptions import BotoCoreError, ClientError

logger = logging.getLogger()
logger.setLevel(logging.INFO)

MODEL_ID = os.getenv("MODEL_ID", "amazon.nova-lite-v1:0")
ALLOWED_ORIGIN = os.getenv("ALLOWED_ORIGIN", "*")
MAX_FIELD_LENGTH = 500

bedrock = boto3.client("bedrock-runtime")


def _headers() -> dict[str, str]:
    return {
        "content-type": "application/json; charset=utf-8",
        "access-control-allow-origin": ALLOWED_ORIGIN,
        "access-control-allow-headers": "content-type",
        "access-control-allow-methods": "POST,OPTIONS",
    }


def _response(status_code: int, body: dict[str, Any]) -> dict[str, Any]:
    return {
        "statusCode": status_code,
        "headers": _headers(),
        "body": json.dumps(body, ensure_ascii=False),
    }


def _clean(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip()[:MAX_FIELD_LENGTH]


def _parse_body(event: dict[str, Any]) -> dict[str, Any]:
    body = event.get("body") or "{}"
    if event.get("isBase64Encoded"):
        import base64

        body = base64.b64decode(body).decode("utf-8")
    return json.loads(body)


def lambda_handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    method = (
        event.get("requestContext", {})
        .get("http", {})
        .get("method", event.get("httpMethod", "POST"))
    )

    if method == "OPTIONS":
        return _response(204, {})

    if method != "POST":
        return _response(405, {"error": "Método não permitido."})

    try:
        payload = _parse_body(event)
    except (json.JSONDecodeError, UnicodeDecodeError, ValueError):
        return _response(400, {"error": "JSON inválido."})

    status = _clean(payload.get("status"))
    species = _clean(payload.get("species"))
    color = _clean(payload.get("color"))
    size = _clean(payload.get("size"))
    description = _clean(payload.get("description"))

    if status not in {"lost", "seen"}:
        return _response(400, {"error": "Tipo de alerta inválido."})

    if not species or not color or not size or not description:
        return _response(
            400,
            {"error": "Espécie, cor, porte e descrição são obrigatórios."},
        )

    report = {
        "tipo": "animal desaparecido" if status == "lost" else "animal avistado/encontrado",
        "nome": _clean(payload.get("name")) or "não informado",
        "espécie": species,
        "raça": _clean(payload.get("breed")) or "não informada",
        "cor": color,
        "porte": size,
        "sexo": _clean(payload.get("gender")) or "não informado",
        "cidade": _clean(payload.get("city")) or "não informada",
        "bairro": _clean(payload.get("neighborhood")) or "não informado",
        "referência": _clean(payload.get("reference")) or "não informada",
        "data": _clean(payload.get("eventDate")) or "não informada",
        "descrição": description,
    }

    system_prompt = (
        "Você é o assistente de comunicação do EncontraPet. "
        "Sua tarefa é transformar dados fornecidos pelo usuário em um alerta curto, claro e útil em português do Brasil. "
        "Use somente os fatos presentes nos dados. Nunca invente raça, local, data, comportamento, condição de saúde ou qualquer característica. "
        "Nunca afirme que dois animais são a mesma entidade. "
        "Não inclua telefone, nome do responsável ou qualquer dado pessoal. "
        "Escreva entre 45 e 90 palavras, em tom objetivo e humano, adequado para compartilhamento comunitário. "
        "Se algum dado estiver marcado como não informado, simplesmente omita esse detalhe. "
        "Finalize com uma orientação segura e neutra para que a pessoa registre a pista no EncontraPet."
    )

    user_prompt = "Dados do alerta:\n" + json.dumps(report, ensure_ascii=False, indent=2)

    try:
        response = bedrock.converse(
            modelId=MODEL_ID,
            system=[{"text": system_prompt}],
            messages=[
                {
                    "role": "user",
                    "content": [{"text": user_prompt}],
                }
            ],
            inferenceConfig={
                "maxTokens": 220,
                "temperature": 0.2,
                "topP": 0.9,
            },
        )

        content = response.get("output", {}).get("message", {}).get("content", [])
        alert = "".join(part.get("text", "") for part in content).strip()

        if not alert:
            raise ValueError("Resposta vazia do modelo")

        logger.info(
            "Alert generated successfully request_id=%s model=%s",
            getattr(context, "aws_request_id", "unknown"),
            MODEL_ID,
        )
        return _response(200, {"alert": alert, "model": MODEL_ID})

    except (ClientError, BotoCoreError, ValueError) as exc:
        logger.exception("Bedrock invocation failed: %s", exc)
        return _response(
            502,
            {"error": "Não foi possível gerar o alerta com IA neste momento."},
        )
