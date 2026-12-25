"""Four CRT monitors in a row on the desk, two of them on video recorders."""

from bpy.types import Object

from stage.curves import tube
from stage.materials import emissive, paint
from stage.mesh import move
from stage.shapes import ALONG_Y, box, cylinder, sphere
from studio.crt import Case, Monitor, crt_monitor
from studio.layout import DESK_HEIGHT, MONITORS
from studio.materials import (
    beige_plastic,
    black_plastic,
    brown_wood,
    chrome,
    dark_steel,
    grey_plastic,
    matt_black,
    silver_plastic,
    steel,
    yellowed_paper,
)
from studio.tapes import video_recorder

ROW_Y = 6.32


def monitor_row() -> list[Monitor]:
    """From left to right, each with what it stands on."""
    builders = (_studio_monitor, _living_room_set, _office_monitor, _large_monitor)
    return [build(x) for build, x in zip(builders, MONITORS, strict=True)]


def _studio_monitor(x: float) -> Monitor:
    """Metal case with knobs, a handle and a tally lamp."""
    case = Case(0.60, 0.555, 0.47, screen_width=0.47, screen_height=0.3525, screen_z=0.325)
    recorder = move(
        video_recorder(0.43, 0.092, 0.30, silver_plastic()),
        (x, ROW_Y + 0.02, DESK_HEIGHT + 0.012),
        (0, 0, 8),
    )
    width, height = case.width, case.height
    tally = emissive("tally lamp", (0.2, 1, 0.3), 1.5)
    handle = [
        (-0.13, 0.16, height - 0.004),
        (-0.13, 0.16, height + 0.040),
        (0.13, 0.16, height + 0.040),
        (0.13, 0.16, height - 0.004),
    ]
    details = [
        *_knobs(),
        box("strip", (width - 0.05, 0.002, 0.062), dark_steel(), (0, -0.0008, 0.048), bevel=0),
        box(
            "switch",
            (0.026, 0.012, 0.018),
            matt_black(),
            (-width * 0.40, -0.004, 0.048),
            bevel=0.003,
        ),
        tube("handle", handle, 0.008, dark_steel(), roundness=3, curved=False),
        box("tally lamp", (0.018, 0.004, 0.010), tally, (width * 0.40, -0.002, 0.048), bevel=0.002),
        *_screws(width, height),
    ]
    return crt_monitor(
        case,
        (x, ROW_Y, DESK_HEIGHT + 0.125),
        9,
        front=grey_plastic(),
        back=dark_steel(),
        details=details,
        base=recorder,
    )


def _knobs() -> list[Object]:
    radius, z = 0.013, 0.048
    columns = [-0.10 + i * 0.052 for i in range(5)]
    knobs = [
        cylinder(
            "knob",
            radius,
            0.016,
            black_plastic(),
            (x, -0.008, z),
            rotation=ALONG_Y,
            segments=24,
            bevel=0.003,
        )
        for x in columns
    ]
    pointers = [
        box(
            "pointer",
            (0.002, 0.003, radius),
            yellowed_paper(),
            (x, -0.0165, z + radius / 2),
            bevel=0,
        )
        for x in columns
    ]
    return knobs + pointers


def _screws(width: float, height: float) -> list[Object]:
    """One in each corner of the front."""
    return [
        cylinder(
            "screw",
            0.006,
            0.004,
            steel(),
            (side * (width / 2 - 0.022), -0.001, z),
            rotation=ALONG_Y,
            segments=12,
            bevel=0.001,
        )
        for side in (-1, 1)
        for z in (0.10, height - 0.022)
    ]


def _living_room_set(x: float) -> Monitor:
    """Television with loudspeaker slots on both sides, a small door and rabbit ears."""
    case = Case(0.82, 0.600, 0.50, screen_width=0.60, screen_height=0.450, screen_z=0.335)
    details = []
    for side in (-1, 1):
        for i in range(34):
            center = (side * (case.width / 2 - 0.048), -0.001, 0.10 + i * 0.0125)
            details.append(
                box("speaker slot", (0.050, 0.003, 0.0035), matt_black(), center, bevel=0)
            )
    details += [
        box("door", (0.20, 0.004, 0.030), black_plastic(), (-0.05, -0.0015, 0.040), bevel=0.003),
        cylinder(
            "power button",
            0.011,
            0.008,
            silver_plastic(),
            (0.23, -0.003, 0.040),
            rotation=ALONG_Y,
            segments=24,
            bevel=0.002,
        ),
        *_rabbit_ears(case.height),
    ]
    return crt_monitor(
        case,
        (x, ROW_Y + 0.03, DESK_HEIGHT + 0.020),
        3,
        front=black_plastic(),
        back=black_plastic(),
        details=details,
    )


def _rabbit_ears(height: float) -> list[Object]:
    foot = cylinder(
        "antenna foot",
        0.06,
        0.024,
        black_plastic(),
        (0.10, 0.15, height + 0.010),
        segments=36,
        bevel=0.008,
    )
    rods, tips = [], []
    for side, reach, rise in ((1, 0.26, 0.42), (-1, 0.30, 0.30)):
        start = (0.10 + side * 0.012, 0.15, height + 0.02)
        tip = (start[0] + side * reach, 0.16, start[2] + rise)
        rods.append(tube("antenna", [start, tip], 0.0028, chrome(), roundness=2, curved=False))
        tips.append(sphere("antenna tip", 0.006, chrome(), tip, subdivisions=2))
    return [foot, *rods, *tips]


def _office_monitor(x: float) -> Monitor:
    """Beige computer monitor on a swivel foot, on top of two recorders."""
    case = Case(0.565, 0.500, 0.46, screen_width=0.47, screen_height=0.3525, screen_z=0.285)
    recorders = [
        *move(
            video_recorder(0.43, 0.085, 0.31, black_plastic(), recording=True),
            (x, ROW_Y + 0.03, DESK_HEIGHT + 0.012),
            (0, 0, -4),
        ),
        *move(
            video_recorder(0.40, 0.070, 0.29, grey_plastic()),
            (x + 0.015, ROW_Y + 0.04, DESK_HEIGHT + 0.112),
            (0, 0, -1.5),
        ),
    ]
    yellow = paint("sticky note", (0.62, 0.50, 0.12), 0.8, wear=0.3)
    note = (-case.width * 0.43, -0.0008, case.height * 0.30)
    details = [
        *(
            box(
                "button",
                (0.020, 0.006, 0.009),
                beige_plastic(),
                (0.05 + i * 0.03, -0.002, 0.030),
                bevel=0.003,
            )
            for i in range(5)
        ),
        cylinder(
            "power button",
            0.012,
            0.008,
            beige_plastic(),
            (case.width * 0.42, -0.003, 0.030),
            rotation=ALONG_Y,
            segments=24,
            bevel=0.002,
        ),
        cylinder("swivel foot", 0.13, 0.025, beige_plastic(), (0, 0.19, -0.022), bevel=0.006),
        box("sticky note", (0.05, 0.001, 0.06), yellow, note, rotation=(0, 5, 0), bevel=0),
    ]
    return crt_monitor(
        case,
        (x, ROW_Y + 0.02, DESK_HEIGHT + 0.235),
        -3,
        front=beige_plastic(),
        back=beige_plastic(),
        details=details,
        base=recorders,
    )


def _large_monitor(x: float) -> Monitor:
    """The big one that catches fire: silver front with a perforated bar under the glass."""
    case = Case(0.94, 0.760, 0.56, screen_width=0.74, screen_height=0.555, screen_z=0.430)
    plinth = box(
        "plinth",
        (0.86, 0.44, 0.05),
        brown_wood("x"),
        (x, ROW_Y + 0.27, DESK_HEIGHT + 0.026),
        rotation=(0, 0, -8),
        bevel=0.006,
    )
    width = case.width
    red = emissive("standby lamp", (1, 0.05, 0.02), 3)
    right = width / 2 - 0.032
    details = [
        box("bar", (width - 0.10, 0.004, 0.052), matt_black(), (0, -0.0008, 0.052), bevel=0.004),
        *_holes(width - 0.14),
        cylinder(
            "power button",
            0.015,
            0.012,
            chrome(),
            (right, -0.004, 0.110),
            rotation=ALONG_Y,
            segments=28,
            bevel=0.003,
        ),
        box("standby lamp", (0.006, 0.004, 0.006), red, (right, -0.002, 0.135), bevel=0),
    ]
    return crt_monitor(
        case,
        (x, ROW_Y - 0.03, DESK_HEIGHT + 0.070),
        -9,
        front=silver_plastic(),
        back=black_plastic(),
        details=details,
        base=[plinth],
        bulge=0.030,
    )


def _holes(width: float) -> list[Object]:
    """Three rows of dots on the bar."""
    return [
        cylinder(
            "hole",
            0.0042,
            0.004,
            silver_plastic(),
            (-width / 2 + column * (width / 45), -0.003, 0.036 + row * 0.016),
            rotation=ALONG_Y,
            segments=6,
            bevel=0,
        )
        for column in range(46)
        for row in range(3)
    ]


def spare_recorders() -> list[Object]:
    """Two recorders at the right end of the desk."""
    lower = video_recorder(0.43, 0.11, 0.33, black_plastic(), recording=True)
    upper = video_recorder(0.42, 0.09, 0.32, silver_plastic())
    return [
        *move(lower, (2.03, ROW_Y + 0.10, DESK_HEIGHT + 0.012), (0, 0, -14)),
        *move(upper, (2.05, ROW_Y + 0.13, DESK_HEIGHT + 0.136), (0, 0, -10)),
    ]
