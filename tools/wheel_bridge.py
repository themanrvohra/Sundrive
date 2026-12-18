"""Optional local G920 steering and constant-force bridge. See docs/Wheel.md."""
import argparse
import asyncio
import ctypes as ct
import ctypes.util
from importlib.metadata import PackageNotFoundError, distribution
import json
import math
import os
from pathlib import Path
import time

from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed

HOST, PORT = "127.0.0.1", 18492
ORIGINS = ["https://sundrive-9a0.pages.dev", "http://localhost:8000", "http://127.0.0.1:8000",
           "http://localhost:8080", "http://127.0.0.1:8080"]
TIMEOUT = .12
CAP = .20
U8, U16, U32, I16, I32 = ct.c_uint8, ct.c_uint16, ct.c_uint32, ct.c_int16, ct.c_int32
Int, Ptr, Str = ct.c_int, ct.c_void_p, ct.c_char_p


class Direction(ct.Structure):
    _fields_ = [("type", U8), ("dir", I32 * 3)]


class Constant(ct.Structure):
    _fields_ = [("type", U16), ("direction", Direction), ("length", U32),
                ("delay", U16), ("button", U16), ("interval", U16), ("level", I16),
                ("attack_length", U16), ("attack_level", U16),
                ("fade_length", U16), ("fade_level", U16)]


class Effect(ct.Union):
    # SDL2 passes the full union by address. Reserve room for all variants.
    _fields_ = [("constant", Constant), ("reserved", ct.c_uint64 * 32)]


def library():
    dll = Path(__file__).resolve().with_name("SDL2.dll")
    if os.name == "nt":
        if not dll.is_file():
            try:
                package = distribution("pysdl2-dll")
                dll = next((Path(package.locate_file(path)) for path in package.files or ()
                            if path.name.lower() == "sdl2.dll"), dll)
            except PackageNotFoundError:
                pass
        if not dll.is_file():
            raise RuntimeError("Install pysdl2-dll or put SDL2.dll beside wheel_bridge.py.")
        return ct.CDLL(str(dll))
    lib = ctypes.util.find_library("SDL2") or ctypes.util.find_library("SDL2-2.0")
    if not lib:
        raise RuntimeError("SDL 2 is required.")
    return ct.CDLL(lib)


def api(lib):
    def setup(name, result, *args):
        call = getattr(lib, "SDL_" + name)
        call.argtypes, call.restype = args, result
    setup("Init", Int, U32)
    setup("Quit", None)
    setup("GetError", Str)
    setup("SetHint", Int, Str, Str)
    setup("NumJoysticks", Int)
    setup("JoystickNameForIndex", Str, Int)
    setup("JoystickOpen", Ptr, Int)
    setup("JoystickClose", None, Ptr)
    setup("JoystickUpdate", None)
    setup("JoystickEventState", Int, Int)
    setup("JoystickGetAttached", Int, Ptr)
    setup("JoystickNumAxes", Int, Ptr)
    setup("JoystickNumButtons", Int, Ptr)
    setup("JoystickGetAxis", I16, Ptr, Int)
    setup("JoystickGetButton", U8, Ptr, Int)
    setup("HapticOpenFromJoystick", Ptr, Ptr)
    setup("HapticQuery", ct.c_uint, Ptr)
    setup("HapticNewEffect", Int, Ptr, ct.POINTER(Effect))
    setup("HapticUpdateEffect", Int, Ptr, Int, ct.POINTER(Effect))
    setup("HapticRunEffect", Int, Ptr, Int, U32)
    setup("HapticStopEffect", Int, Ptr, Int)
    setup("HapticDestroyEffect", None, Ptr, Int)
    setup("HapticClose", None, Ptr)


class Wheel:
    def __init__(self):
        s = self.sdl = library()
        api(s)
        self.joy = self.haptic = None
        self.effect_id = -1
        self.active = False
        self.ffb = False
        s.SDL_SetHint(b"SDL_JOYSTICK_ALLOW_BACKGROUND_EVENTS", b"1")
        if os.name == "nt":
            # Prefer DirectInput for the native force interface.
            for setting in (b"SDL_JOYSTICK_RAWINPUT", b"SDL_JOYSTICK_HIDAPI", b"SDL_XINPUT_ENABLED"):
                s.SDL_SetHint(setting, b"0")
        if s.SDL_Init(0x200 | 0x1000) < 0:  # joystick, haptic
            raise RuntimeError(s.SDL_GetError())
        try:
            self.open()
        except BaseException:
            self.close()
            raise

    def open(self):
        s = self.sdl
        s.SDL_JoystickEventState(0)
        for i in range(s.SDL_NumJoysticks()):
            name = (s.SDL_JoystickNameForIndex(i) or b"").decode("utf-8", "replace")
            if "G920" in name.upper().replace(" ", ""):
                self.name, self.joy = name, s.SDL_JoystickOpen(i)
                if self.joy:
                    break
        if not self.joy:
            raise RuntimeError("G920 unavailable. Connect power and USB, finish startup and close other games.")
        self.axes = range(min(64, s.SDL_JoystickNumAxes(self.joy)))
        self.buttons = range(min(256, s.SDL_JoystickNumButtons(self.joy)))
        self.haptic = s.SDL_HapticOpenFromJoystick(self.joy)
        if self.haptic and s.SDL_HapticQuery(self.haptic) & 1:
            self.effect = Effect()
            c = self.effect.constant
            c.type = 1  # SDL_HAPTIC_CONSTANT
            c.direction.type = 1  # SDL_HAPTIC_CARTESIAN, incoming from the right
            c.direction.dir[0] = 1
            c.length = round(TIMEOUT * 1000)  # motor-side expiry, even on process loss
            self.effect_id = s.SDL_HapticNewEffect(self.haptic, ct.byref(self.effect))
            self.ffb = self.effect_id >= 0
        if not self.ffb:
            print("Steering only. The driver did not provide a constant-force effect.", s.SDL_GetError())

    def state(self):
        s = self.sdl
        s.SDL_JoystickUpdate()
        if not s.SDL_JoystickGetAttached(self.joy):
            self.apply(0)
            raise RuntimeError("Wheel disconnected. Reconnect and restart the helper.")
        return dict(name=self.name, ffb=self.ffb,
                    axes=[s.SDL_JoystickGetAxis(self.joy, i) / 32768 for i in self.axes],
                    buttons=[s.SDL_JoystickGetButton(self.joy, i) for i in self.buttons])

    def apply(self, force):
        s, h, index = self.sdl, self.haptic, self.effect_id
        if index < 0:
            return
        level = int(32767 * max(-CAP, min(CAP, force))) if math.isfinite(force) and self.ffb else 0
        if not level:
            if self.active:
                s.SDL_HapticStopEffect(h, index)
                self.active = False
            return
        self.effect.constant.level = level
        if (s.SDL_HapticUpdateEffect(h, index, ct.byref(self.effect)) < 0 or
                s.SDL_HapticRunEffect(h, index, 1) < 0):
            s.SDL_HapticStopEffect(h, index)
            self.active = self.ffb = False
            print("Force output stopped.", s.SDL_GetError())
        else:
            self.active = True

    def close(self):
        self.apply(0)
        if self.effect_id >= 0:
            self.sdl.SDL_HapticDestroyEffect(self.haptic, self.effect_id)
        if self.haptic:
            self.sdl.SDL_HapticClose(self.haptic)
        if self.joy:
            self.sdl.SDL_JoystickClose(self.joy)
        self.sdl.SDL_Quit()


class Simulated:
    name = "Simulated G920"
    force = 0

    def state(self):
        return dict(name=self.name, ffb=True, axes=[0, 1, 1, 1], buttons=[0] * 16,
                    simulatedForce=self.force)

    def apply(self, value):
        self.force = value

    def close(self):
        self.force = 0


class Connection:
    def __init__(self, wheel):
        self.wheel = wheel
        self.busy = False

    async def __call__(self, socket):
        if socket.request.path != "/wheel" or self.busy:
            await socket.close(code=1008, reason="Use a single SunDrive tab.")
            return
        self.busy = True
        seq, expires, last = 0, 0, 0
        try:
            while True:
                try:
                    data = await asyncio.wait_for(socket.recv(), TIMEOUT)
                except asyncio.TimeoutError:
                    self.wheel.apply(0)
                    expires = 0
                    continue
                message = json.loads(data)
                if not isinstance(message, dict):
                    raise ValueError()
                value = message.get("force")
                if type(value) not in (float, int) or not math.isfinite(value):
                    raise ValueError()
                now = time.monotonic()
                fresh = message.get("seq") == seq and now < expires
                if not value or not fresh:
                    self.wheel.apply(0)
                elif now - last >= .012:
                    self.wheel.apply(max(-CAP, min(CAP, value)))
                    last = now
                seq += 1
                expires = now + TIMEOUT
                await socket.send(json.dumps(dict(seq=seq, **self.wheel.state())))
        except ConnectionClosed:
            pass
        except (ValueError, OverflowError, RuntimeError) as exc:
            self.wheel.apply(0)
            if isinstance(exc, RuntimeError):
                print(exc)
            await socket.close(code=1008, reason="Check wheel and reconnect.")
        finally:
            self.wheel.apply(0)
            self.busy = False


async def run(wheel):
    async with serve(Connection(wheel), HOST, PORT, origins=ORIGINS, max_size=256,
                     max_queue=2, compression=None, close_timeout=1):
        print(f"{wheel.name} ready on {HOST}:{PORT}. Connect from Driving. Ctrl+C stops the helper.", flush=True)
        await asyncio.Future()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--simulate", action="store_true", help="Test locally without any hardware output")
    device = Simulated() if parser.parse_args().simulate else Wheel()
    try:
        asyncio.run(run(device))
    except KeyboardInterrupt:
        pass
    finally:
        device.close()
