import requests

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/auth/login"
GET_MODULES_ENDPOINT = "/api/get-modules"
AUTH_EMAIL = "demo@aicodementor.com"
AUTH_PASSWORD = "demo123"
TIMEOUT = 30

def test_get_api_get_modules_should_return_list_of_learning_modules():
    # Step 1: Authenticate and get JWT token
    login_url = BASE_URL + LOGIN_ENDPOINT
    login_payload = {
        "email": AUTH_EMAIL,
        "password": AUTH_PASSWORD
    }
    try:
        login_resp = requests.post(login_url, json=login_payload, timeout=TIMEOUT)
        login_resp.raise_for_status()
    except requests.RequestException as e:
        assert False, f"Login request failed: {e}"
    login_data = login_resp.json()
    assert "token" in login_data, "No token found in login response"
    token = login_data["token"]
    auth_headers = {
        "Authorization": f"Bearer {token}"
    }

    # Step 2: Call GET /api/get-modules endpoint with auth
    modules_url = BASE_URL + GET_MODULES_ENDPOINT
    try:
        modules_resp = requests.get(modules_url, headers=auth_headers, timeout=TIMEOUT)
        modules_resp.raise_for_status()
    except requests.RequestException as e:
        assert False, f"GET /api/get-modules request failed: {e}"

    # Step 3: Validate response JSON structure
    try:
        modules_data = modules_resp.json()
    except ValueError:
        assert False, "Response is not a valid JSON"

    assert isinstance(modules_data, dict), "Response JSON is not an object"
    # The list of modules should be inside the object under a key like 'modules'
    # Try common possible keys
    modules_list = modules_data.get("modules") or modules_data.get("data") or modules_data.get("items")
    assert modules_list is not None, "No modules list found in response object"
    assert isinstance(modules_list, list), "Modules list is not a JSON list"
    assert len(modules_list) > 0, "No learning modules returned"

    for module in modules_list:
        assert isinstance(module, dict), "Module data item is not a JSON object"
        assert "id" in module or "moduleId" in module, "Module item missing 'id' or 'moduleId'"
        assert "title" in module or "name" in module, "Module item missing 'title' or 'name'"

test_get_api_get_modules_should_return_list_of_learning_modules()
