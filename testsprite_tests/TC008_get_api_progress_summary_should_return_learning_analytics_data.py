import requests

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/auth/login"
PROGRESS_SUMMARY_ENDPOINT = "/api/progress/summary"
EMAIL = "demo@aicodementor.com"
PASSWORD = "demo123"
TIMEOUT = 30

def test_get_api_progress_summary_should_return_learning_analytics_data():
    # Authenticate user to get JWT token
    login_payload = {"email": EMAIL, "password": PASSWORD}
    try:
        login_response = requests.post(
            BASE_URL + LOGIN_ENDPOINT,
            json=login_payload,
            timeout=TIMEOUT
        )
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"
        login_data = login_response.json()
        assert "token" in login_data, "JWT token missing in login response"
        token = login_data["token"]
    except (requests.RequestException, AssertionError) as e:
        raise AssertionError(f"Authentication failed: {e}")

    headers = {
        "Authorization": f"Bearer {token}"
    }

    try:
        # Call GET /api/progress/summary with optional query parameters for filtering
        params = {
            "period": "last_30_days"
        }
        progress_response = requests.get(
            BASE_URL + PROGRESS_SUMMARY_ENDPOINT,
            headers=headers,
            params=params,
            timeout=TIMEOUT
        )
    except requests.RequestException as e:
        raise AssertionError(f"Request to /api/progress/summary failed: {e}")

    assert progress_response.status_code == 200, f"Unexpected status code: {progress_response.status_code}"
    data = progress_response.json()

    # Validate response structure
    assert isinstance(data, dict), "Response is not a JSON object"

    # Validate competencyBreakdown or competency_breakdown
    if "competencyBreakdown" in data:
        competency_breakdown = data["competencyBreakdown"]
    elif "competency_breakdown" in data:
        competency_breakdown = data["competency_breakdown"]
    else:
        assert False, "'competencyBreakdown' key missing in response"

    assert isinstance(competency_breakdown, dict), "'competencyBreakdown' is not an object"
    assert len(competency_breakdown) > 0, "'competencyBreakdown' is empty"

    # Validate filters likely used - e.g. time periods
    assert "filters" in data, "'filters' key missing in response"
    filters = data["filters"]
    assert isinstance(filters, dict), "'filters' is not an object"
    assert "period" in filters, "'period' filter missing in response filters"

    # Validate that the filter applied matches requested period if returned
    if filters.get("period"):
        assert filters["period"] == "last_30_days", "Returned filter period does not match request"


test_get_api_progress_summary_should_return_learning_analytics_data()
