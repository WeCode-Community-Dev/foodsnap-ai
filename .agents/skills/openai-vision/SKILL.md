---
name: openai-vision
description: Knowledge about using OpenAI GPT-4o API for food image analysis
---

# OpenAI GPT-4o Vision API for Food Analysis

## Endpoint
POST https://api.openai.com/v1/chat/completions

## Required Headers
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json

## Request Format for Image Analysis
```json
{
  "model": "gpt-4o",
  "messages": [
    {
      "role": "system",
      "content": "You are a food identification system. [see full prompt in project docs]"
    },
    {
      "role": "user",
      "content": [
        {
          "type": "image_url",
          "image_url": {
            "url": "data:image/jpeg;base64,{base64_image}",
            "detail": "low"
          }
        },
        {
          "type": "text",
          "text": "Identify all food items in this image."
        }
      ]
    }
  ],
  "max_tokens": 1000,
  "response_format": { "type": "json_object" }
}
```

## Cost (as of 2026)
- Input: ~$0.0025 per image (low detail)
- Input: ~$0.01 per image (high detail)
- Output: ~$0.01 per 1K tokens
- Total per analysis: $0.01-$0.03

## Important Notes
- Use detail: "low" for cost savings (512x512 resize)
- Use detail: "high" only when identification fails on low
- Always request JSON output format
- The model can hallucinate food items — always cross-reference with USDA
- Set max_tokens to 1000 — food responses are typically 200-400 tokens
