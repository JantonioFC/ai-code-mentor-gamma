import requests

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/auth/login"
EXERCISES_ENDPOINT = "/api/exercises"
AUTH_EMAIL = "demo@aicodementor.com"
AUTH_PASSWORD = "demo123"
TIMEOUT = 30

def test_get_api_exercises_should_return_list_of_coding_challenges():
    # Authenticate and get JWT token
    login_url = BASE_URL + LOGIN_ENDPOINT
    login_payload = {
        "email": AUTH_EMAIL,
        "password": AUTH_PASSWORD
    }
    try:
        login_response = requests.post(login_url, json=login_payload, timeout=TIMEOUT)
        login_response.raise_for_status()
    except requests.RequestException as e:
        assert False, f"Login request failed: {e}"
    login_data = login_response.json()
    token = login_data.get("token")
    assert token is not None and isinstance(token, str) and len(token) > 0, "JWT token not found in login response"

    # Access /api/exercises endpoint with authentication
    exercises_url = BASE_URL + EXERCISES_ENDPOINT
    headers = {
        "Authorization": f"Bearer {token}"
    }
    try:
        exercises_response = requests.get(exercises_url, headers=headers, timeout=TIMEOUT)
        exercises_response.raise_for_status()
    except requests.RequestException as e:
        assert False, f"GET /api/exercises request failed: {e}"

    # Validate the response content type and status code
    assert exercises_response.status_code == 200, f"Expected status code 200, got {exercises_response.status_code}"
    content_type = exercises_response.headers.get("Content-Type", "")
    assert "application/json" in content_type.lower(), "Response Content-Type is not application/json"

    # Validate response body is a list of coding challenges (at least check it's a list and not empty or empty is acceptable)
    try:
        exercises_data = exercises_response.json()
    except ValueError:
        assert False, "Response body is not a valid JSON"

    assert isinstance(exercises_data, list), "Response JSON is not a list"
    # Optionally assert elements have expected keys (e.g., id, title, description)
    if len(exercises_data) > 0:
        first = exercises_data[0]
        assert isinstance(first, dict), "Each exercise should be a dict"
        for key in ['id', 'title', 'description']:
            assert key in first, f"Key '{key}' missing in exercise item"

test_get_api_exercises_should_return_list_of_coding_challenges()