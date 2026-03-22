import requests

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/auth/login"
DEVICE_CODE_ENDPOINT = "/api/auth/device/code"
TIMEOUT = 30

def test_post_api_auth_device_code_should_generate_device_code_for_extension():
    session = requests.Session()
    login_payload = {
        "email": "demo@aicodementor.com",
        "password": "demo123"
    }

    try:
        # Authenticate and get JWT token
        login_response = session.post(
            BASE_URL + LOGIN_ENDPOINT,
            json=login_payload,
            timeout=TIMEOUT
        )
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"
        login_json = login_response.json()
        assert "token" in login_json and isinstance(login_json["token"], str), "JWT token missing in login response"

        token = login_json["token"]
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }

        # Call the device code generation endpoint
        device_code_response = session.post(
            BASE_URL + DEVICE_CODE_ENDPOINT,
            headers=headers,
            timeout=TIMEOUT
        )
        assert device_code_response.status_code == 200, f"Device code generation failed: {device_code_response.text}"

        device_code_json = device_code_response.json()
        # Validate device code presence and format
        assert "device_code" in device_code_json, "Device code missing in response"
        device_code = device_code_json["device_code"]
        assert isinstance(device_code, str) and len(device_code) > 0, "Invalid device code format"

        # Optionally check other returned fields if any (not specified in PRD)

    finally:
        session.close()

test_post_api_auth_device_code_should_generate_device_code_for_extension()