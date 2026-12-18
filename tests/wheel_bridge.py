"""Local, hardware-free transport, effect packing, cap and failsafe checks."""
import asyncio
import ctypes
import json
import logging
from pathlib import Path
import sys

from websockets.asyncio.client import connect
from websockets.exceptions import InvalidStatus
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import wheel_bridge as bridge


class Driver:
    def __init__(self):
        self.levels = []

    def SDL_HapticUpdateEffect(self, h, i, effect):
        c = ctypes.cast(effect, ctypes.POINTER(bridge.Effect)).contents.constant
        assert c.length == 120 and c.type == 1
        self.levels.append(c.level)
        return 0

    def SDL_HapticRunEffect(self, h, i, loops):
        assert loops == 1
        return 0

    def SDL_HapticStopEffect(self, h, i):
        self.levels.append(0)


def effects():
    fake = bridge.Wheel.__new__(bridge.Wheel)
    fake.sdl = Driver()
    fake.haptic, fake.effect_id = 1, 2
    fake.ffb, fake.active = True, False
    fake.effect = bridge.Effect()
    fake.effect.constant.type = 1
    fake.effect.constant.length = 120
    assert bridge.Constant.level.offset == 30
    for force in (1, -.4, float("nan")):
        fake.apply(force)
    assert fake.sdl.levels == [6553, -6553, 0]


async def transport():
    logging.getLogger("websockets.server").setLevel(logging.CRITICAL)
    wheel = bridge.Simulated()
    handler = bridge.Connection(wheel)
    async with bridge.serve(handler, bridge.HOST, 0, origins=bridge.ORIGINS) as server:
        url = 'ws://127.0.0.1:{}/wheel'.format(server.sockets[0].getsockname()[1])
        try:
            async with connect(url, origin="https://example.org"):
                raise AssertionError("Unexpected origin accepted")
        except InvalidStatus:
            pass
        async with connect(url, origin=bridge.ORIGINS[0]) as client:
            async def send(seq, force):
                await client.send(json.dumps(dict(force=force, seq=seq)))
                return json.loads(await client.recv())
            a = await send(0, .8)
            assert a["simulatedForce"] == 0 and a["ffb"]
            b = await send(a["seq"], -.8)
            assert b["simulatedForce"] == -.2
            await asyncio.sleep(.2)
            assert wheel.force == 0
            c = await send(b["seq"], .1)
            assert c["simulatedForce"] == 0
            d = await send(c["seq"], .13)
            assert d["simulatedForce"] == .13
            async with connect(url, origin=bridge.ORIGINS[0]) as guest:
                await guest.wait_closed()
                assert guest.close_code == 1008
        await asyncio.sleep(.02)
        assert wheel.force == 0 and not handler.busy


if __name__ == "__main__":
    effects()
    asyncio.run(transport())
    print("SDL2 effect packing, direction, clamps, origins, single driver, timeout, reconnect and disconnect passed")
