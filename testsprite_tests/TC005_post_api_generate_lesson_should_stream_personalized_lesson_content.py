import requests
import time

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/auth/login"
GENERATE_LESSON_ENDPOINT = "/api/generate-lesson"
TIMEOUT = 30

AUTH_EMAIL = "demo@aicodementor.com"
AUTH_PASSWORD = "demo123"


def authenticate(email: str, password: str) -> str:
    """Authenticate user and return JWT token."""
    try:
        resp = requests.post(
            BASE_URL + LOGIN_ENDPOINT,
            json={"email": email, "password": password},
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        data = resp.json()
        token = data.get("token") or data.get("accessToken") or data.get("jwt")
        assert token, "JWT token not found in login response"
        return token
    except Exception as e:
        raise RuntimeError(f"Authentication failed: {e}")


def test_post_api_generate_lesson_should_stream_personalized_lesson_content():
    token = authenticate(AUTH_EMAIL, AUTH_PASSWORD)
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }

    # Corrected payload keys as per API spec: camelCase keys
    payload = {
        "topic": "RAG",
        "lessonType": "Smart Lesson",
        "preferences": {
            "includeCodeExamples": True
        }
    }

    # Attempt to trigger lesson generation and stream content
    try:
        response = requests.post(
            BASE_URL + GENERATE_LESSON_ENDPOINT,
            json=payload,
            headers=headers,
            timeout=TIMEOUT,
            stream=True,
        )

        # Acceptable response status can be 200 or 202 (Accepted for async/stream)
        assert response.status_code in (200, 202), f"Unexpected status code: {response.status_code}"

        # Validate streaming content and code examples in streamed response
        # Since streaming, we read the chunks and accumulate text content
        content_chunks = []
        for chunk in response.iter_content(chunk_size=1024, decode_unicode=True):
            if chunk:
                content_chunks.append(chunk)

        full_content = "".join(content_chunks)
        assert full_content, "No content streamed from lesson generation"
        # Check expected keywords indicating personalized lesson and code examples
        assert "lesson" in full_content.lower(), "Streamed content missing lesson text"
        assert "code example" in full_content.lower() or "```" in full_content, "Streamed content missing code examples"

    except requests.RequestException as e:
        # If there's a network or server error, check if error message and retry options are returned in JSON
        if e.response is not None:
            try:
                error_payload = e.response.json()
                error_msg = error_payload.get("message") or error_payload.get("error") or ""
                retry_option = error_payload.get("retry") or error_payload.get("canRetry") or False
                assert error_msg, "Error response missing error message"
                # retry_option should be a boolean indicating if retry is possible
                assert isinstance(retry_option, (bool, type(None)))
            except Exception:
                raise AssertionError(f"Error response not valid JSON or missing fields: {e.response.text}")
        else:
            raise

    except AssertionError:
        # Try a retry once after a short delay if error with retry option exists
        # We try again with same payload to verify retry works
        time.sleep(2)
        retry_resp = requests.post(
            BASE_URL + GENERATE_LESSON_ENDPOINT,
            json=payload,
            headers=headers,
            timeout=TIMEOUT,
            stream=True,
        )
        assert retry_resp.status_code in (200, 202), f"Retry failed with status code: {retry_resp.status_code}"
        retry_content_chunks = []
        for chunk in retry_resp.iter_content(chunk_size=1024, decode_unicode=True):
            if chunk:
                retry_content_chunks.append(chunk)
        retry_full_content = "".join(retry_content_chunks)
        assert retry_full_content, "No content streamed on retry"
        assert "lesson" in retry_full_content.lower(), "Retry streamed content missing lesson text"
        assert "code example" in retry_full_content.lower() or "```" in retry_full_content, "Retry streamed content missing code examples"


test_post_api_generate_lesson_should_stream_personalized_lesson_content()
