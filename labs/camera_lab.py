"""킬리언 코트 카메라 실습. Python 3.8 이상과 표준 라이브러리만 사용한다.

길이는 m, 화면 좌표는 왼쪽 위에서 센 CSS 픽셀, 자세 각도는 rad이다.
T_AB = (R_AB, t_AB)는 B 좌표를 A 좌표로 바꾸며 점은 열벡터다.
W는 월드, G는 Three.js 카메라, C는 비전에서 쓰는 광학 좌표계이다.
"""

from math import cos, sin, tan, radians, dist


def add(a, b):
    return tuple(x + y for x, y in zip(a, b))


def scale(k, p):
    return tuple(k * x for x in p)


def matvec(R, p):
    return tuple(sum(a * b for a, b in zip(row, p)) for row in R)


def transform(pose, p):
    R, t = pose
    return add(matvec(R, p), t)


def inverse_pose(pose):
    """SE(3) 역변환에서 회전은 전치하고 이동은 -Rᵀt로 바꾼다."""
    R, t = pose
    Rt = tuple(zip(*R))
    return Rt, scale(-1, matvec(Rt, t))


def optical_pose(center, yaw=0.0, pitch=0.0):
    """R_WC = R_y(yaw) R_x(pitch) diag(1,-1,-1). 뷰어의 YXZ 순서와 roll=0을 쓴다."""
    c, s = cos(yaw), sin(yaw)
    a, b = cos(pitch), sin(pitch)
    R_WG = ((c, s*b, s*a), (0, a, -b), (-s, c*b, c*a))
    # G의 오른쪽·위·뒤 축을 C의 오른쪽·아래·앞 축으로 바꾼다.
    R_WC = tuple((x, -y, -z) for x, y, z in R_WG)
    return R_WC, center


def intrinsics(w, h, fov_deg, shift):
    f = h / (2 * tan(radians(fov_deg) / 2))
    return f, w / 2, h * shift


def photo_intrinsics(w, h):
    """첫 화면의 size()와 setViewOffset()을 따른다. 정사각 픽셀이라 fx=fy다."""
    bottom = 62 if h <= 520 else 95 if w < 560 else 83 if w <= 820 else max(72 + h*.04, 99)
    margin = .29 if h < 550 else .307 if w < 560 else .325
    limit = .545 if w < 560 else .557
    shift = min(limit, max(.46, 1 - bottom / h - margin))
    fov_deg = 70 if h < 550 else 67 if w < 560 else 64
    return intrinsics(w, h, fov_deg, shift)


def project(K, T_WC, point):
    """월드 점을 투영한다. 화면 밖 여부와 가림은 별도 검사 대상이다."""
    f, cx, cy = K
    x, y, z = transform(inverse_pose(T_WC), point)
    if z <= 0:
        raise ValueError("카메라 앞의 점을 선택하세요.")
    return cx + f*x/z, cy + f*y/z


def ground_hit(K, T_WC, pixel):
    """Y=0 지면과의 교점. 광선의 C 좌표 z를 1로 두면 매개변수가 광축 깊이다."""
    f, cx, cy = K
    u, v = pixel
    R_WC, center = T_WC
    ray = matvec(R_WC, ((u-cx)/f, (v-cy)/f, 1))
    if abs(ray[1]) < 1e-12:
        return None
    depth = -center[1] / ray[1]
    if depth <= 0:
        return None
    return add(center, scale(depth, ray)), depth


def main():
    K = photo_intrinsics(1500, 960)
    f, cx, cy = K
    center = (1.35, 1.35, 61.4)
    T_WC = optical_pose(center)
    pixel = (600, 680)
    P, depth = ground_hit(K, T_WC, pixel)
    # Q는 지면 아래에 있는 가상점이다. 투영식만으로는 같은 광선 위의 깊이를 구분할 수 없다.
    Q = add(center, scale(2, add(P, scale(-1, center))))
    print(f"f={f:.6f} px   cx={cx:.2f}   cy={cy:.2f}")
    print(f"P=({P[0]:.6f}, {P[1]:.6f}, {P[2]:.6f}) m")
    print(f"depth={depth:.6f} m   range={dist(P, center):.6f} m")

    # 수평 스테레오 실험. 두 카메라의 높이와 회전은 동일하다.
    baseline = .50
    T_WR = optical_pose(add(center, (baseline, 0, 0)))
    for name, point, z in (("P", P, depth), ("Q", Q, 2*depth)):
        u, v = project(K, T_WC, point)
        ur, vr = project(K, T_WR, point)
        disparity = u - ur
        print(f"{name}  ({u:.2f}, {v:.2f}) -> ({ur:.6f}, {vr:.2f})   d={disparity:.6f} px")
        assert dist((u, v), pixel) < 1e-8 and abs(v - vr) < 1e-8
        assert abs(f * baseline / disparity - z) < 1e-8

    # Three.js의 Raycaster와 Vector3.project로 별도 계산한 기준값을 대조한다.
    assert dist(P, (-.043860132159, 0, 54.261944005929)) < 1e-8
    assert ground_hit(K, T_WC, (cx, cy)) is None
    assert ground_hit(K, T_WC, (cx, cy - 10)) is None
    dome = optical_pose((-15.7, 4.36, 38.36), yaw=-.336, pitch=.214)
    uv = project(intrinsics(1500, 960, 52, .525), dome, (0, 10, 0))
    assert dist(uv, (801.381737612356, 581.487816665969)) < 1e-8
    print("Projection and stereo checks passed.")


if __name__ == "__main__":
    main()
