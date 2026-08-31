# EncontraPet AI — AWS deployment

This folder contains the AWS portion of the EncontraPet AI Alert Assistant used for the AWS Builder Center Weekend Showcase Challenge.

## Architecture

```text
EncontraPet browser
      |
      | POST JSON
      v
Amazon API Gateway (HTTP API)
      |
      v
AWS Lambda (Python 3.13)
      |
      v
Amazon Bedrock
      |
      v
Amazon Nova Lite
```

## 1. Choose a region

Use a region where Amazon Nova Lite is available in Amazon Bedrock. Keep Lambda and API Gateway in the same region.

## 2. Create the Lambda function

1. Open **AWS Lambda** in the AWS Console.
2. Choose **Create function**.
3. Select **Author from scratch**.
4. Function name: `encontrapet-ai-alert`.
5. Runtime: **Python 3.13** (Python 3.12 also works).
6. Architecture: `x86_64`.
7. Create the function.
8. Replace the content of `lambda_function.py` with the code from `aws/lambda/generate_alert.py`.
9. If the Lambda handler field is configurable, set it to `lambda_function.lambda_handler`.
10. Deploy the code.

## 3. Add permission to invoke Amazon Bedrock

Open the Lambda function and go to **Configuration > Permissions**. Open the execution role in IAM.

Add an inline policy using `aws/iam-bedrock-policy.json`.

The function needs only `bedrock:InvokeModel` for the Nova model used by this project, in addition to the basic CloudWatch Logs permissions automatically created by Lambda.

## 4. Configure environment variables

In Lambda, open **Configuration > Environment variables** and add:

- `MODEL_ID` = `amazon.nova-lite-v1:0`
- `ALLOWED_ORIGIN` = the public origin of the EncontraPet app, for example `https://your-domain.example`

For a temporary local test, `ALLOWED_ORIGIN` can be `http://localhost:5173`.

## 5. Verify model access in Bedrock

Open **Amazon Bedrock** in the same region and confirm that the Amazon Nova model is available to your account. Bedrock model availability and access can vary by region/account.

## 6. Create an HTTP API in API Gateway

1. Open **Amazon API Gateway**.
2. Choose **Create API**.
3. Under **HTTP API**, choose **Build**.
4. Add an integration and select the Lambda function `encontrapet-ai-alert`.
5. API name: `encontrapet-ai-api`.
6. Add route: `POST /generate-alert`.
7. Configure CORS:
   - Allowed origin: your EncontraPet origin.
   - Allowed method: `POST`.
   - Allowed header: `content-type`.
8. Create/deploy the API.
9. Copy the invoke URL and append `/generate-alert` when necessary.

Example:

```text
https://abc123.execute-api.us-east-1.amazonaws.com/generate-alert
```

## 7. Configure EncontraPet

Add the API endpoint to the application environment:

```env
NEXT_PUBLIC_AWS_AI_ALERT_ENDPOINT=https://abc123.execute-api.us-east-1.amazonaws.com/generate-alert
```

Restart/redeploy the EncontraPet application after changing the environment variable.

## 8. Test the Lambda directly

Use this test event in the Lambda console:

```json
{
  "requestContext": {"http": {"method": "POST"}},
  "body": "{\"status\":\"lost\",\"name\":\"Thor\",\"species\":\"Cachorro\",\"breed\":\"SRD\",\"color\":\"preto e branco\",\"size\":\"Médio\",\"gender\":\"Macho\",\"city\":\"Ourinhos\",\"neighborhood\":\"Centro\",\"reference\":\"próximo à praça\",\"eventDate\":\"2026-08-31\",\"description\":\"Usa coleira azul e é dócil\"}"
}
```

Expected response: HTTP 200 with JSON containing an `alert` field and the model identifier.

## Security choices

- AWS credentials are never sent to the browser.
- The Lambda execution role is restricted to model invocation.
- The model is instructed not to invent facts or expose contact details.
- Inputs are trimmed and size-limited before model invocation.
- CORS should be restricted to the actual EncontraPet origin before publishing.
- The database remains the source of truth; the generated text is an assistive summary only.

## CloudWatch

Lambda automatically sends execution logs to Amazon CloudWatch Logs when using its default basic execution role. Use those logs to capture a successful invocation for the challenge article and to diagnose Bedrock/API errors.
