import requests

BASE_URL = "http://localhost:3000"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
SANDBOX_GENERATE_URL = f"{BASE_URL}/api/sandbox/generate"
AUTH_EMAIL = "demo@aicodementor.com"
AUTH_PASSWORD = "demo123"
TIMEOUT = 30

def test_post_api_sandbox_generate_should_run_code_and_return_output_or_errors():
    # Authenticate and get JWT token
    try:
        login_resp = requests.post(
            LOGIN_URL,
            json={"email": AUTH_EMAIL, "password": AUTH_PASSWORD},
            timeout=TIMEOUT
        )
        login_resp.raise_for_status()
        token = login_resp.json().get("token")
        assert token, "JWT token not found in login response"
    except requests.RequestException as e:
        assert False, f"Authentication request failed: {e}"
    except ValueError:
        assert False, "Invalid JSON response from login"

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }

    # Test 1: Submit valid code that should run successfully
    valid_code_payload = {
        "code": "print('Hello, AI Code Mentor!')",
        "language": "python"
    }

    try:
        resp = requests.post(
            SANDBOX_GENERATE_URL,
            json=valid_code_payload,
            headers=headers,
            timeout=TIMEOUT
        )
        resp.raise_for_status()
        resp_json = resp.json()
    except requests.RequestException as e:
        assert False, f"POST /api/sandbox/generate with valid code failed: {e}"
    except ValueError:
        assert False, "Invalid JSON response from sandbox generate endpoint"

    # Validate response contains program output on success
    assert "output" in resp_json, "Response missing 'output' field on success"
    output = resp_json["output"]
    assert isinstance(output, str), "'output' field should be a string"
    assert "Hello, AI Code Mentor!" in output, "Output does not contain expected printed text"

    # Test 2: Submit code that raises a runtime error
    error_code_payload = {
        "code": "print(unknown_variable)",  # undefined variable causes runtime error
        "language": "python"
    }

    try:
        resp_err = requests.post(
            SANDBOX_GENERATE_URL,
            json=error_code_payload,
            headers=headers,
            timeout=TIMEOUT
        )
        # The endpoint might respond with 200 and error info in JSON or an error HTTP status
        try:
            resp_err.raise_for_status()
        except requests.HTTPError:
            # Could be error status, so parse whatever received
            pass

        resp_err_json = resp_err.json()
    except requests.RequestException as e:
        assert False, f"POST /api/sandbox/generate with error code failed: {e}"
    except ValueError:
        assert False, "Invalid JSON response from sandbox generate endpoint on error test"

    # Validate response includes runtime error stacktrace or error field
    # The API should return either an 'error' or 'stacktrace' or similar field describing the runtime error
    error_fields = ["error", "stacktrace", "runtime_error", "stderr", "traceback"]
    has_error_info = any(field in resp_err_json for field in error_fields)
    assert has_error_info, f"Response missing runtime error information fields: expected one of {error_fields}"

    # Optionally check that the error message indicates undefined variable or NameError
    combined_error_text = " ".join(
        str(resp_err_json.get(field, "")) for field in error_fields if field in resp_err_json
    ).lower()
    assert ("nameerror" in combined_error_text or "undefined" in combined_error_text or "error" in combined_error_text), "Error output does not describe a runtime error as expected"

test_post_api_sandbox_generate_should_run_code_and_return_output_or_errors()
