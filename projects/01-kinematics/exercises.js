export const exercises = [
  {
    id: 'fk-code', title: '순기구학 함수 작성', level: '가이드 실습', concept: '함수 정의 · 변수 · NumPy 삼각함수',
    task: 'forward(q1, q2, l1, l2)를 완성하세요. 각도는 rad, 링크 길이는 m입니다. 끝점 (x, y)를 반환하세요.',
    expect: 'forward(0, 0, 1, 0.75) → (1.75, 0.0). 두 번째 각은 첫 번째 링크에 대한 상대각입니다.',
    start: 'import numpy as np\n\n\ndef forward(q1, q2, l1, l2):\n    # TODO: 둘째 링크의 절대 각도를 계산하세요.\n    # TODO: 두 링크의 x, y 성분을 더하고 반환하세요.\n    raise NotImplementedError("forward")\n\n\nprint(forward(0, 0, 1, 0.75))\n',
    hints: ['def는 함수, return은 그 함수에서 돌려줄 값을 정의합니다.', '각 링크의 x 성분은 길이 × cos(절대각), y 성분은 길이 × sin(절대각)입니다.', 'np는 NumPy 이름의 별칭입니다. np.cos(q1 + q2)에서 라디안을 사용하세요.'],
    debug: 'q₁=90°, q₂=−90°에서 y가 1.00 m여야 합니다. y가 더 작다면 두 번째 링크의 회전 기준을 확인하세요.',
    solution: 'import numpy as np\n\n\ndef forward(q1, q2, l1, l2):\n    theta = q1 + q2\n    x = l1 * np.cos(q1) + l2 * np.cos(theta)\n    y = l1 * np.sin(q1) + l2 * np.sin(theta)\n    return x, y\n',
  },
  {
    id: 'workspace-code', title: '작업공간 분류기 만들기', level: '부분 가이드', concept: '조건문 · 거리 · 수치 허용 오차',
    task: 'classify_workspace(x, y, l1, l2)는 inner, outer, infinite, boundary, reachable 중 하나를 반환합니다. 이 순서로 일반 경계와 같은 길이의 원점을 구분하세요.',
    expect: '(0.1, 0), L₁=1, L₂=0.75 → inner. (1.75, 0) → boundary. 한계는 10⁻⁹(L₁+L₂)입니다.',
    start: 'import numpy as np\n\n\ndef classify_workspace(x, y, l1, l2):\n    r = np.hypot(x, y)\n    # TODO: 허용 오차와 반경을 비교하세요.\n    raise NotImplementedError("classify_workspace")\n',
    hints: ['if 조건이 참이면 return으로 함수를 바로 끝낼 수 있습니다.', '거리에서 작고 큰 두 반경까지의 차이를 검사하세요.', '도달 불가 → 같은 길이의 원점 → 경계 → 내부 순으로 판정하세요.'],
    debug: '반경 1.7500000001 m는 경계로 간주하되 1.75000001 m는 바깥쪽으로 분류되어야 합니다.',
    solution: 'import numpy as np\n\n\ndef classify_workspace(x, y, l1, l2):\n    r = np.hypot(x, y)\n    lo, hi = abs(l1 - l2), l1 + l2\n    tol = 1e-9 * hi\n    if r < lo - tol:\n        return "inner"\n    if r > hi + tol:\n        return "outer"\n    if r == 0 and l1 == l2:\n        return "infinite"\n    if min(abs(r - lo), abs(r - hi)) <= tol:\n        return "boundary"\n    return "reachable"\n',
  },
  {
    id: 'ik-code', title: '두 역기구학 해 계산', level: '독립 실습', concept: '삼각함수 역함수 · 목록 · 분기 · 검산',
    task: 'inverse(x, y, l1, l2)는 (q₁,q₂) 튜플의 목록을 반환합니다. 내부는 두 분기, 경계는 한 분기, 도달 불가는 빈 목록을 반환하세요. 같은 길이의 원점은 (0, π) 한 개로 대표합니다. 이전 분류 함수를 가져오거나 다시 작성하세요.',
    expect: '(1.2, 0.65), (1, 0.75)에는 두 해가 있습니다. (1.75, 0), (1, 0.75)에는 (0,0) 한 해가 있습니다.',
    start: 'import numpy as np\n\n\ndef inverse(x, y, l1, l2):\n    # TODO: 작업공간 분류를 적용하고 각 분기의 q1, q2를 계산하세요.\n    raise NotImplementedError("inverse")\n',
    hints: ['append로 각 관절각 쌍을 결과 목록에 추가합니다.', 'cos q₂를 계산하고, 도달 가능한 경우에만 np.clip 후 arccos를 계산하세요.', '경계에서 q₂는 0 또는 π입니다. q₁ = atan2(y, x) − atan2(l₂ sin q₂, L₁+l₂ cos q₂)입니다.'],
    debug: '음의 x, y에서 np.arctan(y/x)는 올바른 사분면을 잃습니다. np.arctan2(y, x)와 비교하세요.',
    solution: '프로젝트의 전체 Python 참조 구현에서 classify_workspace와 inverse를 확인하세요.',
  },
  {
    id: 'final-code', title: '최종 검증 · 기구학 분석기', level: '최종 평가', concept: '통합 테스트 · 잔차 · 야코비안',
    task: '이전 실습의 함수로 analyze(x, y, l1, l2)를 직접 작성하세요. state(분류 문자열), solutions(각도 쌍), errors(FK 목표 거리), determinants(det J) 키가 있는 딕셔너리를 반환합니다. 해가 없으면 해당 목록은 비어 있습니다.',
    expect: '(1.75, 0), (1, 0.75) → state boundary, solutions [(0,0)], errors [0], determinants [0].',
    start: 'import numpy as np\n\n# 이전 연습에서 작성한 함수를 여기에 붙여 넣으세요.\n\n\ndef analyze(x, y, l1, l2):\n    # TODO: state, solutions, errors, determinants를 구해 딕셔너리로 반환하세요.\n    raise NotImplementedError("analyze")\n',
    hints: ['딕셔너리는 {"키": 값}을 묶어 여러 결과를 반환합니다.', 'np.linalg.norm(끝점 − 목표)를 사용해 각 해의 잔차를 계산하세요.', 'det J = L₁L₂ sin(q₂)입니다. 두 해의 부호가 반대인 결과를 확인하세요.'],
    debug: '오차가 거의 0이어도 행렬식이 0이면 특이 자세입니다. 결과 목록은 각 해 순서와 반드시 일치해야 합니다.',
    solution: '프로젝트의 전체 Python 참조 구현에서 analyze를 확인하세요.',
  },
];

export const starterPlot = 'import numpy as np\nimport matplotlib.pyplot as plt\n\nq = np.linspace(0, 2*np.pi, 100)\nplt.plot(np.cos(q), np.sin(q))\nplt.axis("equal")\nplt.title("Unit circle")\nplt.show()\n';

export const grader = String.raw`
import json
import numpy as np

def validate(exercise, cases, user):
    reports = []
    tests = cases["forward"] if exercise == "fk-code" else cases["inverse"]
    for case in tests:
        try:
            if exercise == "fk-code":
                angles = np.deg2rad(case["angle"])
                point = np.asarray(user["forward"](*angles, *case["length"]))
                assert point.shape == (2,) and np.allclose(point, case["point"], atol=1e-8, rtol=0), "끝점 좌표가 다릅니다."
            else:
                args = (*case["point"], *case["length"])
                if exercise == "workspace-code":
                    assert user["classify_workspace"](*args) == case["state"], "작업공간 분류가 다릅니다."
                else:
                    analysis = user["analyze"](*args) if exercise == "final-code" else None
                    solutions = analysis["solutions"] if analysis is not None else user["inverse"](*args)
                    assert len(solutions) == case["count"], "해의 개수가 다릅니다."
                    if case["count"] == 2:
                        assert np.sin(solutions[0][1]) * np.sin(solutions[1][1]) < 0, "두 관절 분기를 반환하세요."
                    if analysis is not None:
                        assert analysis["state"] == case["state"], "작업공간 분류가 다릅니다."
                        assert len(analysis["errors"]) == len(analysis["determinants"]) == len(solutions), "해마다 잔차와 행렬식이 필요합니다."
                    for index, (q1, q2) in enumerate(solutions):
                        l1, l2 = case["length"]
                        point = l1 * np.array([np.cos(q1), np.sin(q1)]) + l2 * np.array([np.cos(q1 + q2), np.sin(q1 + q2)])
                        error = float(np.linalg.norm(point - case["point"]))
                        assert error < 1e-8, "FK에 다시 넣었을 때 목표와 다릅니다."
                        if analysis is not None:
                            assert np.isclose(analysis["errors"][index], error, atol=1e-9, rtol=0), "잔차 계산을 확인하세요."
                            assert np.isclose(analysis["determinants"][index], l1*l2*np.sin(q2), atol=1e-9, rtol=0), "행렬식의 크기와 부호를 확인하세요."
            reports.append({"name": case["name"], "pass": True})
        except Exception as exc:
            reports.append({"name": case["name"], "pass": False, "reason": f"{type(exc).__name__}: {str(exc)[:180]}"})
    return json.dumps(reports, ensure_ascii=False)
`;
