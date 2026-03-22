import requests

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/auth/login"
MODULES_ENDPOINT = "/api/modules"

AUTH_EMAIL = "demo@aicodementor.com"
AUTH_PASSWORD = "demo123"

def test_get_api_modules_moduleid_should_return_module_details_or_error():
    session = requests.Session()
    try:
        # Authenticate to get JWT token
        login_resp = session.post(
            BASE_URL + LOGIN_ENDPOINT,
            json={"email": AUTH_EMAIL, "password": AUTH_PASSWORD},
            timeout=30
        )
        assert login_resp.status_code == 200, "Login failed"
        token = login_resp.json().get("token")
        assert token, "JWT token missing in login response"

        headers = {
            "Authorization": f"Bearer {token}"
        }

        # Step 1: Get list of modules to obtain a valid moduleId
        list_resp = session.get(
            BASE_URL + "/api/get-modules",
            headers=headers,
            timeout=30
        )
        assert list_resp.status_code == 200, f"Failed to get modules list: {list_resp.text}"
        modules_resp = list_resp.json()

        # The response might be a list directly or an object with a 'modules' key
        if isinstance(modules_resp, dict) and "modules" in modules_resp:
            modules = modules_resp["modules"]
        else:
            modules = modules_resp

        assert isinstance(modules, list), "Modules list response is not an array"

        if not modules:
            raise AssertionError("No modules found to test with valid moduleId")

        valid_module_id = None
        # Try to extract a moduleId from the first module with an 'id' attribute or key
        first_module = modules[0]
        if isinstance(first_module, dict):
            # Common field names for id could be 'id' or 'moduleId'
            if "id" in first_module:
                valid_module_id = first_module["id"]
            elif "moduleId" in first_module:
                valid_module_id = first_module["moduleId"]
            else:
                # Try keys of first_module, take first key value that looks like an id
                for key in first_module:
                    if isinstance(first_module[key], (str, int)):
                        valid_module_id = first_module[key]
                        break

        # Validate we extracted an id
        assert valid_module_id is not None, "Could not find a valid moduleId in module list"

        # Step 2: GET /api/modules/:moduleId with valid moduleId
        valid_resp = session.get(
            f"{BASE_URL}{MODULES_ENDPOINT}/{valid_module_id}",
            headers=headers,
            timeout=30
        )
        assert valid_resp.status_code == 200, f"Valid moduleId request failed with status {valid_resp.status_code}"
        valid_data = valid_resp.json()
        assert isinstance(valid_data, dict), "Response for valid moduleId is not a JSON object"
        # Check expected keys exist (example: 'id', 'name', 'lessons')
        assert "id" in valid_data, "Module detail missing 'id'"
        assert str(valid_data.get("id")) == str(valid_module_id), "Response module ID doesn't match requested ID"
        # Lessons might be a list
        assert "lessons" in valid_data or "lessonPlans" in valid_data, "Module detail missing lessons or lessonPlans key"

        # Step 3: GET /api/modules/:moduleId with invalid moduleId
        invalid_module_id = "invalid-module-id-xyz123"
        invalid_resp = session.get(
            f"{BASE_URL}{MODULES_ENDPOINT}/{invalid_module_id}",
            headers=headers,
            timeout=30
        )
        # Expecting error or empty state - could be 404 or 400 or 200 with empty result
        assert invalid_resp.status_code in (400, 404, 200), f"Unexpected status for invalid moduleId: {invalid_resp.status_code}"
        # If 200, expect error message or empty response
        if invalid_resp.status_code == 200:
            invalid_data = invalid_resp.json()
            # Could be empty dict or have error key/message
            assert (
                invalid_data == {} or
                "error" in invalid_data or
                "message" in invalid_data or
                (isinstance(invalid_data, dict) and len(invalid_data) == 0)
            ), "Invalid moduleId response does not indicate error or empty state"

    finally:
        session.close()

test_get_api_modules_moduleid_should_return_module_details_or_error()
