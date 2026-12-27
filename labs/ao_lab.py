"""항공 뷰의 가로줄을 재현하고 측정한다. 프로젝트 루트에서 실행한다.

    node build.cjs --qa
    python labs/ao_lab.py

동일한 장면을 두 번 그린다. 첫 번째만 임시 HTML에서 깊이 표본 위치를 바꾼다.
두 장 모두 카메라를 고정하고 이동 중 렌더링 경로를 강제로 선택한다.
"""

import base64
import hashlib
import io
from pathlib import Path
import tempfile

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright


WIDTH, HEIGHT = 1920, 945
CLIP = dict(x=0, y=84, width=1056, height=528)
OUT = Path("tmp/ao-lab")
PHOTO_SHA = "906a3eded4c810f6221f672ece98fe05cd8d2b93e45df91287afbb7a088acb94"


def verified_html():
    photo = Path("assets/vision-pro.png").read_bytes()
    html = Path("qa.html").read_text(encoding="utf-8")
    if (hashlib.sha256(photo).hexdigest() != PHOTO_SHA
            or html.count("data:image/png") != 1
            or html.count(base64.b64encode(photo).decode("ascii")) != 1
            or "window.qa=" not in html):
        raise ValueError("v5 편집 사진을 포함한 QA 빌드를 확인하세요.")
    return html


def asymmetric_sampling(html):
    """화면 UV에서 양쪽으로 움직인 뒤 각각 가까운 깊이 픽셀을 선택한다."""
    source = Path("src/lens.js").read_text(encoding="utf-8")
    shader = source.split("fragmentShader:`", 1)[1].split("`", 1)[0]
    if html.count(shader) != 1:
        raise ValueError("셰이더가 달라졌습니다. node build.cjs --qa 를 다시 실행하세요.")
    start = shader.index("ivec2 offset=")
    end = shader.index("dir=mat2(", start)
    # GPU의 NEAREST 표본 선택을 정수 좌표로 명시한다.
    # 바깥쪽 두 점을 개별 반올림하면 같은 평면에서도 거리가 비대칭이 될 수 있다.
    flawed = shader[:start] + """
        vec2 uvStep=dir*(radius*l*l)/vec2(dims);
        ivec2 a=clamp(ivec2((v+uvStep)*vec2(dims)),ivec2(0),dims-1);
        ivec2 b=clamp(ivec2((v-uvStep)*vec2(dims)),ivec2(0),dims-1);
        float r=max(.018,k*l*l);
        float d=delta(z,a,r)+delta(z,b,r);
        amount+=max(0.,d-.065);
        """ + shader[end:]
    return html.replace(shader, flawed, 1)


def capture(browser, filename):
    errors = []
    page = browser.new_page(viewport=dict(width=WIDTH, height=HEIGHT),
                            device_scale_factor=1, reduced_motion="reduce")
    page.context.set_offline(True)
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("console", lambda msg: errors.append(msg.text[:500]) if msg.type == "error" else None)
    page.goto(filename.resolve().as_uri())
    page.wait_for_selector("#intro", state="detached", timeout=60000)
    page.keyboard.press("h")
    page.evaluate("qa.show(3)")
    # qa.show가 예약한 다음 프레임까지 끝낸 뒤 한 프레임만 비교한다.
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
    dims = page.evaluate("""() => {
        const yaw=1.61, pitch=-.762, q=138.12*Math.cos(pitch);
        const r=qa.renderer, original=r.setRenderTarget;
        let dims;
        r.setRenderTarget=function(t,...args) {
            if (t?.depthTexture) dims=[t.width,t.height];
            return original.call(this,t,...args);
        };
        qa.pose({x:q*Math.sin(yaw),y:1.29-138.12*Math.sin(pitch),
                 z:36.2+q*Math.cos(yaw),yaw,pitch},true);
        r.setRenderTarget=original;
        return dims;
    }""")
    data = page.screenshot(clip=CLIP, animations="disabled")
    page.close()
    if errors or dims != [1734, 853]:
        raise RuntimeError((errors, dims))
    return data, dims[1]


def amplitude(data, frequency):
    # 전체 화면 좌표 x ∈ [7,147), y ∈ [122,406)의 강물 영역.
    # 행별 G 채널 중앙값으로 수면의 작은 반짝임을 줄인다.
    image = np.asarray(Image.open(io.BytesIO(data)))
    water = image[122-CLIP["y"]:406-CLIP["y"], 7:147, 1]
    rows = np.median(water, axis=1)
    y = np.arange(len(rows))
    phase = 2 * np.pi * frequency * y
    # 느린 밝기 변화는 2차식이 설명하고 줄무늬는 사인·코사인 항이 설명한다.
    design = np.column_stack((np.ones_like(y), y, y*y, np.cos(phase), np.sin(phase)))
    weights = np.linalg.lstsq(design, rows, rcond=None)[0]
    return float(np.hypot(*weights[-2:]))


def main():
    html = verified_html()
    OUT.mkdir(parents=True, exist_ok=True)
    results = []
    with tempfile.TemporaryDirectory(dir=OUT) as folder, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=["--enable-webgl", "--enable-unsafe-swiftshader"])
        temp = Path(folder) / "frame.html"
        for label, content in [("before", asymmetric_sampling(html)), ("after", html)]:
            temp.write_text(content, encoding="utf-8")
            data, height = capture(browser, temp)
            frequency = 1 - height / HEIGHT
            score = amplitude(data, frequency)
            results.append(score)
            (OUT / f"{label}.png").write_bytes(data)
            print(f"{label}  주기 {1/frequency:.3f} px  G 채널 진폭 {score:.3f} / 255")
        browser.close()
    before, after = results
    if before < 2 or after > before * 0.2:
        raise AssertionError("기존 줄무늬 재현 또는 진폭 80% 감소 기준을 충족하지 못했습니다.")
    print(f"이 강물 구간에서 측정한 주기 성분의 진폭이 {100*(1-after/before):.1f}% 감소했습니다.")


if __name__ == "__main__":
    main()
