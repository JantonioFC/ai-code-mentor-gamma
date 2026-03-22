import requests

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/auth/login"
TIMEOUT = 30

def test_post_api_auth_login_should_authenticate_user_and_return_jwt():
    url = BASE_URL + LOGIN_ENDPOINT
    headers = {
        "Content-Type": "application/json"
    }

    # Valid credentials
    valid_payload = {
        "email": "demo@aicodementor.com",
        "password": "demo123"
    }

    # Invalid credentials
    invalid_payload = {
        "email": "demo@aicodementor.com",
        "password": "wrongpassword"
    }

    # Test success case: valid credentials
    try:
        response = requests.post(url, json=valid_payload, headers=headers, timeout=TIMEOUT)
        response.raise_for_status()
    except requests.RequestException as e:
        assert False, f"Request failed with valid credentials: {e}"
    else:
        # Expect HTTP 200
        assert response.status_code == 200, f"Expected 200 OK, got {response.status_code}"
        json_resp = response.json()
        # Expect token key in response and it should be non-empty string
        assert "token" in json_resp, "Response JSON does not contain 'token'"
        assert isinstance(json_resp["token"], str) and len(json_resp["token"]) > 0, "'token' is not a valid non-empty string"

    # Test failure case: invalid credentials
    try:
        response = requests.post(url, json=invalid_payload, headers=headers, timeout=TIMEOUT)
        # Do NOT raise for status to allow checking for 4XX responses
    except requests.RequestException as e:
        # Network or other error => test fails here
        assert False, f"Request failed with invalid credentials: {e}"
    else:
        # Expect 401 Unauthorized or 400 Bad Request typically
        assert response.status_code in (400, 401), f"Expected 400 or 401 for invalid credentials, got {response.status_code}"
        json_resp = response.json()
        # Expect presence of error message indicating invalid credentials
        error_msgs = ["invalid", "unauthorized", "credentials", "fail", "denied", "credenciales", "inválidas"]
        error_msg = json_resp.get("message") or json_resp.get("error") or ""
        error_msg_lower = error_msg.lower()
        assert any(keyword in error_msg_lower for keyword in error_msgs), f"Expected error message indicating invalid credentials, got: {error_msg}"

test_post_api_auth_login_should_authenticate_user_and_return_jwt()
