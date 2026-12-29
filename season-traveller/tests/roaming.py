"""A legitimate W6 checkpoint for optional activities, independent of unlocking tests."""
import json

THREAD = dict(day=7,
              done="S1 S2 S3 S4 S5 H1 H2 H3 H4 H5 A1 A2 A3 A4 A5 W1 W2 W3 W4 W5 W6".split(),
              dates="R1 R2 R3 R4 R5 R6 R7 R8".split())
OPEN = "version:5,thread:" + json.dumps(THREAD)


def transfers(page, tick):
    """Confirm only intermediate stops. Leave the last crossing to the caller."""
    visited=[]
    while page.evaluate("!!Director.active?.menu"):
        assert page.locator("#beatTitle").text_content()=="分段行程"
        old=page.evaluate("Seven.coast(s.area)")
        page.keyboard.press("e")
        page.wait_for_function("transition?.loaded",polling=50)
        tick(28)
        new=page.evaluate("Seven.coast(s.area)")
        assert abs(new-old)==1 and new not in visited
        visited.append(new)
        assert page.evaluate("!!onward && !transition")
        page.locator("#nextShore").dispatch_event("click")
    return visited
