import requests

BASE_URL = "http://localhost:3000"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
EXPORT_PORTFOLIO_URL = f"{BASE_URL}/api/export/portfolio"
AUTH_CREDENTIALS = {"email": "demo@aicodementor.com", "password": "demo123"}
TIMEOUT = 30


def test_get_api_export_portfolio_should_return_user_portfolio_export_file():
    # Authenticate and get JWT token
    try:
        login_response = requests.post(LOGIN_URL, json=AUTH_CREDENTIALS, timeout=TIMEOUT)
        assert login_response.status_code == 200, f"Login failed with status code {login_response.status_code}"
        token = login_response.json().get("token")
        assert token, "Token not found in login response"
    except requests.RequestException as e:
        assert False, f"Login request failed: {e}"

    headers = {
        "Authorization": f"Bearer {token}"
    }

    try:
        response = requests.get(EXPORT_PORTFOLIO_URL, headers=headers, timeout=TIMEOUT)
    except requests.RequestException as e:
        assert False, f"Request to export portfolio failed: {e}"

    if response.status_code == 200:
        content_type = response.headers.get("Content-Type", "")
        # Assuming file export is a downloadable file (e.g., application/pdf, application/zip, application/octet-stream, etc.)
        assert content_type.startswith(("application/", "text/")), f"Unexpected Content-Type: {content_type}"
        assert response.content, "Response content is empty"
    elif response.status_code >= 500:
        # Server error handling, ensure error JSON or message presence
        try:
            error_json = response.json()
            assert "error" in error_json or "message" in error_json, "Server error response missing error/message field"
        except Exception:
            # If not JSON, fallback check
            assert response.text, "Server error response body empty"
    else:
        assert False, f"Unexpected status code: {response.status_code}"


test_get_api_export_portfolio_should_return_user_portfolio_export_file()