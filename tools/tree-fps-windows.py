"""Launch the FPS benchmark on a consistent Windows CPU class.

Only this short-lived launcher and its children inherit the narrower mask.
The default tree-fps.mjs command still uses the host scheduler unchanged.
"""
import ctypes as c
import os
from pathlib import Path
import struct
import subprocess
import sys


def performance_mask(data, allowed):
    cores = {}
    offset = 0
    while offset < len(data):
        size, kind = struct.unpack_from("<II", data, offset)
        if size < 8 or offset + size > len(data):
            raise ValueError("Invalid CPU set record")
        if kind == 0:
            # SYSTEM_CPU_SET_INFORMATION.CpuSet, after the 8-byte header and Id.
            group, index, efficiency, flags = struct.unpack_from("<HB3xBB", data, offset + 12)
            if group:
                raise ValueError("Multiple processor groups are unsupported")
            if allowed & (1 << index) and not (flags & 2 and not flags & 4):
                cores[efficiency] = cores.get(efficiency, 0) | (1 << index)
        offset += size
    if not cores:
        raise ValueError("No eligible CPUs")
    return cores[max(cores)]


def main():
    kernel = c.WinDLL("kernel32", use_last_error=True)
    current = c.c_void_p(-1)
    allowed, system = c.c_size_t(), c.c_size_t()
    if not kernel.GetProcessAffinityMask(current, c.byref(allowed), c.byref(system)):
        raise c.WinError(c.get_last_error())
    size = c.c_ulong()
    query = kernel.GetSystemCpuSetInformation
    query(None, 0, c.byref(size), current, 0)
    data = c.create_string_buffer(size.value)
    if not query(data, len(data), c.byref(size), current, 0):
        raise c.WinError(c.get_last_error())
    mask = performance_mask(data.raw[:size.value], allowed.value)
    if not kernel.SetProcessAffinityMask(current, c.c_size_t(mask)):
        raise c.WinError(c.get_last_error())
    script = Path(__file__).with_name("tree-fps.mjs")
    return subprocess.call(["node", str(script), *sys.argv[1:]],
                           env={**os.environ, "TREE_CPU_MASK": hex(mask)})


if __name__ == "__main__":
    sys.exit(main())
