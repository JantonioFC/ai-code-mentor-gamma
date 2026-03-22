import requests

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/auth/login"
DASHBOARD_ENDPOINT = "/api/dashboard"
EMAIL = "demo@aicodementor.com"
PASSWORD = "demo123"
TIMEOUT = 30

def test_get_api_dashboard_should_return_user_progress_and_recent_activity():
    try:
        # Step 1: Authenticate and obtain JWT token
        login_payload = {
            "email": EMAIL,
            "password": PASSWORD
        }
        login_resp = requests.post(
            f"{BASE_URL}{LOGIN_ENDPOINT}",
            json=login_payload,
            timeout=TIMEOUT
        )
        assert login_resp.status_code == 200, f"Login failed with status {login_resp.status_code}"
        login_json = login_resp.json()
        token = login_json.get("token") or login_json.get("accessToken") or login_json.get("jwt")
        assert token, "JWT token not found in login response"

        headers = {
            "Authorization": f"Bearer {token}"
        }

        # Step 2: Call the dashboard endpoint
        dashboard_resp = requests.get(
            f"{BASE_URL}{DASHBOARD_ENDPOINT}",
            headers=headers,
            timeout=TIMEOUT
        )
        assert dashboard_resp.status_code == 200, f"Dashboard request failed with status {dashboard_resp.status_code}"
        data = dashboard_resp.json()

        # Step 3: Validate expected keys in response
        # Validate weekly progress summary presence and type (could be dict or list)
        assert "weeklyProgressSummary" in data, "Missing 'weeklyProgressSummary' in dashboard response"
        assert isinstance(data["weeklyProgressSummary"], (dict, list)), "'weeklyProgressSummary' should be dict or list"

        # Validate completed lessons count presence and type (integer >= 0)
        assert "completedLessonsCount" in data, "Missing 'completedLessonsCount' in dashboard response"
        completed_count = data["completedLessonsCount"]
        assert isinstance(completed_count, int), "'completedLessonsCount' should be an integer"
        assert completed_count >= 0, "'completedLessonsCount' should be non-negative"

        # Validate recent activity feed presence and type (list)
        assert "recentActivityFeed" in data, "Missing 'recentActivityFeed' in dashboard response"
        recent_activity = data["recentActivityFeed"]
        assert isinstance(recent_activity, list), "'recentActivityFeed' should be a list"

        # Optionally validate some elements in recent activity if present
        if recent_activity:
            # For example, checking that each activity item has an id and a type or similar
            for activity in recent_activity:
                assert isinstance(activity, dict), "Each item in 'recentActivityFeed' should be a dict"
                assert "id" in activity, "Activity item missing 'id'"
                assert "type" in activity or "description" in activity or "timestamp" in activity, \
                    "Activity item should have at least 'type', 'description', or 'timestamp'"

    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_get_api_dashboard_should_return_user_progress_and_recent_activity()
