"""Run against a running Next.js workspace with Playwright and Chromium.

Uses a fresh browser context and deterministic fixtures for AI provider replies.
"""

import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

BASE = os.getenv("WORKSPACE_URL", "http://127.0.0.1:3000")
SOURCE = "def mean(xs):\n    return sum(xs) / len(xs)"
REVISED = "def mean(xs):\n    return sum(xs) / len(xs) if xs else 0"


def review(route):
    code = route.request.post_data_json["code"]
    score = 60 if code == SOURCE else 90
    route.fulfill(
        json={
            "aiReviewed": True,
            "score": score,
            "language": "python",
            "dimensions": {
                key: score - 5
                for key in (
                    "reliability",
                    "maintainability",
                    "readability",
                    "performance",
                    "testability",
                )
            },
            "issues": [
                {
                    "title": "Empty list",
                    "detail": "Check for empty input",
                    "severity": "High",
                    "line": 2,
                }
            ]
            if score == 60
            else [],
        }
    )


def exercise(page):
    expect.set_options(timeout=30000)
    page.set_default_timeout(45000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/api/workspace/review", review)
    page.route(
        "**/api/workspace/generate-tests",
        lambda route: route.fulfill(json={"tests": "assert mean([]) == 0"}),
    )
    page.route(
        "**/api/workspace/generate-perfect-code",
        lambda route: route.fulfill(
            json={
                "success": True,
                "perfectCode": REVISED,
                "stage": "reviewed",
                "explanation": "Handle empty lists",
                "localChecks": {"before": 1, "after": []},
            }
        ),
    )

    def click(text):
        page.get_by_role("button", name=text, exact=True).click()

    def paste(code):
        box = page.locator(".cm-content").first
        box.click()
        page.keyboard.press("Control+a")
        page.evaluate("code=>navigator.clipboard.writeText(code)", code)
        page.keyboard.press("Control+v")
        expect(box).to_contain_text(code.splitlines()[0])

    def layout(label):
        for width in (320, 390, 768, 1120, 1440):
            page.set_viewport_size({"width": width, "height": 980})
            page.wait_for_timeout(150)
            assert page.evaluate("document.documentElement.scrollWidth") <= width, (
                label,
                width,
            )
            if os.getenv("SCREEN_DIR") and width in (390, 1440):
                page.screenshot(
                    path=f"{os.environ['SCREEN_DIR']}/{label}-{width}.png",
                    full_page=True,
                )

    page.goto(BASE, wait_until="networkidle", timeout=60000)
    expect(page.locator(".kpis strong").first).to_have_text("0")
    layout("empty")
    click("New analysis")
    paste(SOURCE)
    click("History")
    expect(page.locator(".history-item")).to_have_count(1)
    page.goto(BASE + "/history", wait_until="networkidle")
    expect(page.locator(".history-item")).to_have_count(1)
    page.locator(".history-name").first.click()
    click("Analyze code")
    expect(page.locator(".finding-row")).to_have_count(1)
    click("Generate tests")
    expect(page.locator("dialog pre")).to_contain_text("mean([])")
    page.get_by_title("Close", exact=True).click()
    page.locator(".intro").get_by_text("Perfect Code").click()
    expect(page.locator(".check-summary")).to_be_visible()
    click("History")
    page.locator(".history-name").first.click()
    click("View fixed code")
    expect(page.locator(".fixinfo")).to_contain_text("Handle empty lists")
    paste(REVISED)
    click("Analyze code")
    expect(page.locator(".report-grid")).to_be_visible()
    click("View code")
    click("Analyze code")
    expect(page.locator(".report-grid")).to_be_visible()
    click("View code")
    paste(REVISED)
    click("Dashboard")
    expect(page.locator(".kpis strong").first).to_have_text("3")
    expect(page.locator(".kpis strong").nth(1)).to_contain_text("75")
    expect(page.locator(".kpis strong").nth(2)).to_have_text("0.5")
    expect(page.locator(".quality-line b").first).to_have_text("70")
    expect(page.locator(".plot .recharts-area-curve")).to_be_visible()
    layout("dashboard")
    click("Issues")
    page.get_by_title("Toggle theme").click()
    click("View history")
    expect(page.locator(".history-item")).to_have_count(3)
    page.get_by_label("Search history").fill("empty list")
    expect(page.locator(".history-item")).to_have_count(1)
    page.get_by_title("Bookmark", exact=True).click()
    page.get_by_label("Search history").fill("")
    page.get_by_label("Filter status").select_option("starred")
    expect(page.locator(".history-item")).to_have_count(1)
    page.get_by_label("Filter status").select_option("")
    page.get_by_label("Filter language").select_option("js")
    expect(page.locator(".history-item")).to_have_count(0)
    page.get_by_label("Filter language").select_option("")
    checks = page.locator(".history-item input")
    checks.last.check()
    checks.nth(1).check()
    expect(page.locator(".comparison .added")).to_contain_text("else 0")
    layout("compare")
    added = page.locator(".comparison .added").bounding_box()
    removed = page.locator(".comparison .removed").bounding_box()
    assert added["y"] >= removed["y"] + removed["height"] - 1
    click("Clear")
    page.get_by_title("Entry details").last.click()
    expect(page.locator(".entry-details summary")).to_have_count(3)
    page.locator(".entry-details summary").last.click()
    expect(page.locator(".past-findings")).to_contain_text("Check for empty input")
    with TemporaryDirectory() as folder:
        with page.expect_download() as download:
            click("Export results (3)")
        filename = Path(folder) / "history.json"
        download.value.save_as(filename)
        data = json.loads(filename.read_text())
        assert data[-1]["code"] == SOURCE and data[-1]["fix"]["perfectCode"] == REVISED
        assert data[-1]["runs"][1]["result"] == "assert mean([]) == 0"
    click("Delete")
    click("Confirm deletion")
    expect(page.locator(".history-item")).to_have_count(2)
    page.goto(BASE + "/dashboard", wait_until="networkidle")
    expect(page.locator(".kpis strong").first).to_have_text("2")
    expect(page.locator(".kpis strong").nth(1)).to_contain_text("90")
    click("Deep Analyzer")
    paste("x = 1")
    page.keyboard.press("Control+End")
    page.evaluate("navigator.clipboard.writeText(' + 2')")
    page.keyboard.press("Control+v")
    click("History")
    expect(page.locator(".history-item")).to_have_count(4)
    page.get_by_title("Entry details").first.click()
    expect(page.locator(".entry-details pre").first).to_have_text("x = 1 + 2")
    # The legacy bookmark is old enough to fall outside the 7-day window.
    page.evaluate("""() => localStorage.setItem("codeguardian:saved", JSON.stringify([{
        name:"legacy.py", code:"print(1)", ext:"py", time:Date.now()-30*86400000,
        report:{issues:[],aiReviewed:true,score:80}
    }]))""")
    page.goto(BASE + "/history", wait_until="networkidle")
    expect(page.locator(".history-item")).to_have_count(5)
    assert page.evaluate("localStorage.getItem('codeguardian:saved')") is None
    click("Dashboard")
    page.get_by_label("Submission source").select_option("all")
    expect(page.locator(".kpis strong").nth(1)).to_contain_text("85")
    page.get_by_label("Time range").select_option("7")
    expect(page.locator(".kpis strong").nth(1)).to_contain_text("90")
    assert not errors, errors
    print(
        "History, restore, analytics, comparison, export, deletion and layouts passed."
    )


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        page = browser.new_page(
            viewport={"width": 1440, "height": 980},
            permissions=["clipboard-read", "clipboard-write"],
        )
        exercise(page)
        browser.close()
