"""Browser acceptance test. Run against a packaged static preview with Playwright installed."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("SRE_PREVIEW_URL", "http://127.0.0.1:3000/Soft-Robotics-Exploration/")
PATH = Path(__file__).resolve().parents[1]
ARTIFACTS = os.environ.get("SRE_SCREENSHOT_DIR")


def go(page, route, heading=None):
    page.goto(BASE + route, wait_until="domcontentloaded")
    if heading:
        expect(page.get_by_role("heading", name=heading, exact=True)).to_be_visible()


def wait_result(page, name="실행 완료"):
    expect(page.locator("#runner-status")).to_have_text(name, timeout=100000)


def save_image(page, name):
    if ARTIFACTS:
        page.evaluate("document.fonts.ready")
        page.screenshot(path=str(Path(ARTIFACTS) / name), full_page=True)


with sync_playwright() as playwright, TemporaryDirectory() as temp_dir:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("SRE_CHROMIUM", "/usr/bin/chromium"),
        args=["--no-sandbox"],
    )
    desktop = browser.new_context(viewport={"width":1440,"height":980}, accept_downloads=True)
    page = desktop.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append((page.url,error.stack or str(error))))

    go(page,"#dashboard","학습 대시보드")
    page.evaluate("navigator.serviceWorker.ready")
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    save_image(page,"dashboard.png")
    page.get_by_role("link",name="학습 계속하기").click()
    expect(page.get_by_role("heading",name="자유도와 좌표계")).to_be_visible()
    expect(page.locator(".katex").first).to_be_visible()
    for lesson in ["dof","fk","ik","workspace","singularity"]:
        go(page,"#learning/theory/" + lesson,"학습 공간")
        page.locator("#complete-lesson").click()
        expect(page.locator("#complete-lesson")).to_be_disabled()

    go(page,"#learning/assessment","이론 평가")
    for index, option in enumerate([1,2,1,1,0]):
        page.locator(f'input[name=q{index}][value="{option}"]').check()
    page.get_by_role("button",name="평가 제출").click()
    expect(page.locator("#quiz-result")).to_contain_text("100점")

    for exercise in ["two-solutions","outside","singular"]:
        go(page,"#learning/simulation/" + exercise,"로봇 팔 시뮬레이터")
        page.locator("#reset-sim").click()
        if exercise == "two-solutions":
            page.get_by_role("button",name="양의 분기 적용").click()
            expect(page.locator("#sim-values")).to_contain_text("1.200, 0.650")
            save_image(page,"simulation.png")
        if exercise == "singular":
            page.get_by_role("button",name="IK 해 적용").click()
            expect(page.locator("#sim-values")).to_contain_text("0.000e+0")
        page.locator("#record-sim").click()
        if exercise == "two-solutions":
            page.get_by_role("button",name="음의 분기 적용").click()
        elif exercise == "outside":
            page.locator("#sim-x").fill("0.1")
            expect(page.locator("#sim-message")).to_contain_text("안쪽 도달 불가")
        else:
            page.locator("#sim-x").fill("1.7")
            page.get_by_role("button",name="양의 분기 적용").click()
        page.locator("#record-sim").click()
        page.locator('input[name=interpretation][value="0"]').check()
        page.locator("#complete-experiment").click()
        expect(page.locator("#experiment-result")).to_contain_text("실험 완료")

    go(page,"#learning/coding/fk-code","순기구학 함수 작성")
    page.locator("#editor").fill("import numpy as np\nprint(np.arange(3) ** 2)\n")
    page.locator("#run").click()
    wait_result(page)
    expect(page.locator("#console")).to_contain_text("[0 1 4]")
    page.locator("#editor").fill("def invalid(\n")
    page.locator("#run").click()
    wait_result(page,"실행 오류")
    expect(page.locator("#feedback")).to_contain_text("들여쓰기")
    page.locator("#editor").fill("while True:\n    pass\n")
    page.locator("#run").click()
    expect(page.locator("#runner-status")).to_have_text("Python 실행 중…", timeout=90000)
    page.locator("#stop").click()
    wait_result(page,"실행 중지")
    page.locator("#run").click()
    wait_result(page,"시간 초과")
    page.get_by_text("NumPy · Matplotlib 그래프 예제",exact=True).click()
    page.locator("#demo-plot").click()
    wait_result(page)
    expect(page.locator("img.plot")).to_be_visible()

    # The worker has opaque storage and no access to the app or an arbitrary network URL.
    page.locator("#editor").fill("""import js
print("origin", js.origin)
try:
    await js.fetch("https://example.org/test")
except Exception:
    print("network blocked")
try:
    await js.indexedDB.databases()
except Exception:
    print("database blocked")
""")
    page.locator("#run").click()
    wait_result(page)
    expect(page.locator("#console")).to_contain_text("origin null")
    expect(page.locator("#console")).to_contain_text("network blocked")
    expect(page.locator("#console")).to_contain_text("database blocked")

    reference = (PATH / "projects/01-kinematics/reference.py").read_text()
    for exercise, count in [("fk-code",4),("workspace-code",9),("ik-code",9),("final-code",9)]:
        go(page,"#learning/coding/" + exercise,"학습 공간")
        page.locator("#editor").fill(reference)
        page.locator("#test").click()
        wait_result(page)
        expect(page.locator("#grades")).to_contain_text(f"{count} / {count} 테스트 통과")

    go(page,"#roadmap","학습 로드맵")
    expect(page.get_by_text("Ready for Development",exact=True)).to_be_visible()
    go(page,"#dashboard","학습 대시보드")
    expect(page.get_by_text("100%",exact=True)).to_be_visible()
    go(page,"#journal","학습 일지")
    expect(page.get_by_text("자동 요약",exact=True)).to_be_visible()
    expect(page.get_by_text("Project 01 완료",exact=True)).to_be_visible()
    for heading in ["주간 보고서","월간 보고서","누적 통계"]:
        page.get_by_role("button",name=heading,exact=True).click()
        expect(page.get_by_role("heading",name=heading,exact=True)).to_be_visible()
    go(page,"#settings","설정")
    page.locator("#theme").select_option("dark")
    with page.expect_download() as download_result:
        page.locator("#backup").click()
    backup = Path(temp_dir) / "backup.json"
    download_result.value.save_as(backup)
    page.reload()
    expect(page.locator("#theme")).to_have_value("dark")
    desktop.set_offline(True)
    go(page,"#learning/theory/fk","순기구학 (Forward Kinematics)")
    desktop.set_offline(False)

    phone = browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    mobile = phone.new_page()
    mobile.on("pageerror", lambda error: errors.append((mobile.url,error.stack or str(error))))
    go(mobile,"#dashboard","학습 대시보드")
    save_image(mobile,"mobile.png")
    for route in ["#dashboard","#learning/theory/ik","#learning/simulation","#learning/coding/fk-code","#journal","#roadmap","#settings"]:
        go(mobile,route)
        expect(mobile.locator("#page h1")).to_be_visible()
        assert mobile.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), route
    mobile.on("dialog",lambda dialog: dialog.accept())
    mobile.locator("#backup-file").set_input_files(backup)
    expect(mobile.locator("#backup-status")).to_contain_text("새 기록")
    mobile.locator("#backup-file").set_input_files(backup)
    expect(mobile.locator("#backup-status")).to_contain_text("새 기록 0개")
    go(mobile,"#learning/coding/fk-code","순기구학 함수 작성")
    expect(mobile.locator("#editor")).to_have_value(reference)
    go(mobile,"#dashboard","학습 대시보드")
    expect(mobile.get_by_text("100%",exact=True)).to_be_visible()
    tablet = browser.new_page(viewport={"width":768,"height":1024})
    go(tablet,"#learning/simulation","로봇 팔 시뮬레이터")
    assert tablet.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    assert not errors, errors
    browser.close()
    print("Browser OK: desktop/tablet/mobile, Project 01 completion, Pyodide/NumPy/Matplotlib, Stop/timeout, isolation, offline restore, journal, backup merge.")
