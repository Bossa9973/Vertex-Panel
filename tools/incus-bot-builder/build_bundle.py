#!/usr/bin/env python3
"""
Fast (~2s) Encrypted Bundle Builder for Vertex Incus Discord Bot + VMGuard.

Takes editable Python source under tools/incus-bot-builder/src/{bot,guard},
packages all Python modules + data/SQL files into an in-memory ZIP, encrypts it
with RFC 8439 ChaCha20-Poly1305 AEAD, embeds the ciphertext + split-obfuscated
key inside a tiny statically-linked stripped x86_64 Linux ELF launcher
(compiled via WSL gcc -static -O2 -s), and outputs:

    resources/bundles/vertex-incus-bot.tar.gz

Zero .py or .pyc files ever touch disk on the target VPS; Python loads every
module straight from RAM over an anonymous kernel pipe via MetaPathFinder.
"""

from __future__ import annotations

import io
import os
import pathlib
import secrets
import struct
import subprocess
import tarfile
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
BUILDER_DIR = pathlib.Path(__file__).resolve().parent
SRC_DIR = BUILDER_DIR / "src"
BUILD_DIR = BUILDER_DIR / "build"
OUT_TARBALL = ROOT / "resources" / "bundles" / "vertex-incus-bot.tar.gz"


# ---------------------------------------------------------------------------
# Pure-Python RFC 8439 ChaCha20-Poly1305 (zero external pip deps on Windows)
# ---------------------------------------------------------------------------
def _rotl32(v: int, c: int) -> int:
    return ((v << c) & 0xFFFFFFFF) | (v >> (32 - c))


def _qround(s: list[int], a: int, b: int, c: int, d: int) -> None:
    s[a] = (s[a] + s[b]) & 0xFFFFFFFF; s[d] = _rotl32(s[d] ^ s[a], 16)
    s[c] = (s[c] + s[d]) & 0xFFFFFFFF; s[b] = _rotl32(s[b] ^ s[c], 12)
    s[a] = (s[a] + s[b]) & 0xFFFFFFFF; s[d] = _rotl32(s[d] ^ s[a], 8)
    s[c] = (s[c] + s[d]) & 0xFFFFFFFF; s[b] = _rotl32(s[b] ^ s[c], 7)


def _chacha20_block(key: bytes, counter: int, nonce: bytes) -> bytes:
    state = list(struct.unpack("<4I8I", b"expand 32-byte k" + key))
    state.append(counter & 0xFFFFFFFF)
    state.extend(struct.unpack("<3I", nonce))
    w = state[:]
    for _ in range(10):
        _qround(w, 0, 4, 8, 12); _qround(w, 1, 5, 9, 13)
        _qround(w, 2, 6, 10, 14); _qround(w, 3, 7, 11, 15)
        _qround(w, 0, 5, 10, 15); _qround(w, 1, 6, 11, 12)
        _qround(w, 2, 7, 8, 13); _qround(w, 3, 4, 9, 14)
    return struct.pack("<16I", *((w[i] + state[i]) & 0xFFFFFFFF for i in range(16)))


def _chacha20_xor(key: bytes, counter: int, nonce: bytes, data: bytes) -> bytes:
    out = bytearray(len(data))
    mv = memoryview(data)
    pos = 0
    blk = counter
    while pos < len(data):
        ks = _chacha20_block(key, blk, nonce)
        chunk = mv[pos:pos + 64]
        for i in range(len(chunk)):
            out[pos + i] = chunk[i] ^ ks[i]
        pos += 64
        blk = (blk + 1) & 0xFFFFFFFF
    return bytes(out)


def _poly1305_mac(otk: bytes, msg: bytes) -> bytes:
    r = int.from_bytes(otk[:16], "little") & 0x0FFFFFFC0FFFFFFC0FFFFFFC0FFFFFFF
    s = int.from_bytes(otk[16:32], "little")
    p = (1 << 130) - 5
    acc = 0
    for i in range(0, len(msg), 16):
        block = msg[i:i + 16]
        n = int.from_bytes(block + b"\x01", "little")
        acc = ((acc + n) * r) % p
    return ((acc + s) & ((1 << 128) - 1)).to_bytes(16, "little")


def aead_encrypt(key: bytes, nonce: bytes, plaintext: bytes) -> tuple[bytes, bytes]:
    otk = _chacha20_block(key, 0, nonce)[:32]
    ct = _chacha20_xor(key, 1, nonce, plaintext)
    pad = (-len(ct)) % 16
    mac_data = ct + (b"\x00" * pad) + struct.pack("<QQ", 0, len(ct))
    tag = _poly1305_mac(otk, mac_data)
    return ct, tag


def pack_python_zip() -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        # Pack bot/bot/** -> bot/**
        bot_pkg = SRC_DIR / "bot" / "bot"
        for p in sorted(bot_pkg.rglob("*")):
            if p.is_dir() or "__pycache__" in p.parts:
                continue
            rel = pathlib.PurePosixPath("bot") / pathlib.PurePosixPath(p.relative_to(bot_pkg).as_posix())
            zf.writestr(str(rel), p.read_bytes().replace(b"\r\n", b"\n"))

        # Pack guard/vmguard/** -> vmguard/**
        guard_pkg = SRC_DIR / "guard" / "vmguard"
        for p in sorted(guard_pkg.rglob("*")):
            if p.is_dir() or "__pycache__" in p.parts:
                continue
            rel = pathlib.PurePosixPath("vmguard") / pathlib.PurePosixPath(p.relative_to(guard_pkg).as_posix())
            zf.writestr(str(rel), p.read_bytes().replace(b"\r\n", b"\n"))
    return buf.getvalue()


def _c_array(name: str, data: bytes, per_line: int = 16) -> str:
    lines = [f"static const unsigned char {name}[{len(data)}] = {{"]
    for i in range(0, len(data), per_line):
        chunk = data[i:i + per_line]
        lines.append("  " + ", ".join(f"0x{b:02x}" for b in chunk) + ",")
    lines.append("};")
    return "\n".join(lines)


BOOTSTRAP_PY = r'''
import importlib.abc, importlib.machinery, io, os, runpy, struct, sys, zipfile

fd = int(sys.argv[1])
mode = sys.argv[2]
sys.argv = [mode] + sys.argv[3:]

with os.fdopen(fd, "rb") as stream:
    hdr = stream.read(4)
    if len(hdr) != 4:
        sys.exit(97)
    size = struct.unpack("<I", hdr)[0]
    raw = bytearray()
    while len(raw) < size:
        chunk = stream.read(size - len(raw))
        if not chunk:
            break
        raw.extend(chunk)

if len(raw) != size:
    sys.exit(98)

zf = zipfile.ZipFile(io.BytesIO(raw), "r")
files = {name: zf.read(name) for name in zf.namelist()}
sys._vertex_bundle_files = files

class _MemLoader(importlib.abc.InspectLoader):
    def __init__(self, path, is_pkg):
        self._path = path
        self._is_pkg = is_pkg
    def is_package(self, fullname):
        return self._is_pkg
    def get_filename(self, fullname):
        return f"<vertex-encrypted>/{self._path}"
    def get_source(self, fullname):
        return files[self._path].decode("utf-8")
    def get_code(self, fullname):
        return compile(files[self._path], self.get_filename(fullname), "exec")
    def create_module(self, spec):
        return None
    def exec_module(self, module):
        module.__file__ = self.get_filename(module.__name__)
        if self._is_pkg:
            module.__path__ = [f"<vertex-encrypted>/{self._path.rsplit('/', 1)[0]}"]
        exec(self.get_code(module.__name__), module.__dict__)

class _MemFinder(importlib.abc.MetaPathFinder):
    def find_spec(self, fullname, path, target=None):
        rel = fullname.replace(".", "/")
        pkg_init = f"{rel}/__init__.py"
        if pkg_init in files:
            spec = importlib.machinery.ModuleSpec(fullname, _MemLoader(pkg_init, True), is_package=True)
            spec.submodule_search_locations = [f"<vertex-encrypted>/{rel}"]
            return spec
        mod_file = f"{rel}.py"
        if mod_file in files:
            return importlib.machinery.ModuleSpec(fullname, _MemLoader(mod_file, False), is_package=False)
        return None

sys.meta_path.insert(0, _MemFinder())

if mode == "bot":
    runpy.run_module("bot", run_name="__main__")
elif mode == "doctor":
    runpy.run_module("bot.doctor", run_name="__main__")
elif mode == "secrets":
    runpy.run_module("bot.security.secrets", run_name="__main__")
elif mode == "vmguard":
    from vmguard.cli import main as _vmguard_main
    sys.exit(_vmguard_main())
else:
    sys.stderr.write(f"Unknown launcher mode: {mode}\n")
    sys.exit(2)
'''.strip()


LAUNCHER_C_TEMPLATE = r'''
#define _GNU_SOURCE
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <sys/types.h>

__ARRAYS__

static inline uint32_t rotl32(uint32_t v, int c) { return (v << c) | (v >> (32 - c)); }
static inline uint32_t load32_le(const uint8_t *p) {
    return (uint32_t)p[0] | ((uint32_t)p[1] << 8) | ((uint32_t)p[2] << 16) | ((uint32_t)p[3] << 24);
}
static inline void store32_le(uint8_t *p, uint32_t v) {
    p[0] = (uint8_t)(v & 0xff); p[1] = (uint8_t)((v >> 8) & 0xff);
    p[2] = (uint8_t)((v >> 16) & 0xff); p[3] = (uint8_t)((v >> 24) & 0xff);
}
static inline void store64_le(uint8_t *p, uint64_t v) {
    for (int i = 0; i < 8; i++) p[i] = (uint8_t)((v >> (8 * i)) & 0xff);
}

#define QR(a,b,c,d) do { \
    a += b; d ^= a; d = rotl32(d, 16); \
    c += d; b ^= c; b = rotl32(b, 12); \
    a += b; d ^= a; d = rotl32(d, 8);  \
    c += d; b ^= c; b = rotl32(b, 7);  \
} while (0)

static void chacha20_block(const uint8_t key[32], uint32_t counter, const uint8_t nonce[12], uint8_t out[64]) {
    uint32_t st[16], w[16];
    st[0] = 0x61707865U; st[1] = 0x3320646eU; st[2] = 0x79622d32U; st[3] = 0x6b206574U;
    for (int i = 0; i < 8; i++) st[4 + i] = load32_le(key + 4 * i);
    st[12] = counter;
    st[13] = load32_le(nonce); st[14] = load32_le(nonce + 4); st[15] = load32_le(nonce + 8);
    memcpy(w, st, sizeof(st));
    for (int i = 0; i < 10; i++) {
        QR(w[0], w[4], w[8],  w[12]); QR(w[1], w[5], w[9],  w[13]);
        QR(w[2], w[6], w[10], w[14]); QR(w[3], w[7], w[11], w[15]);
        QR(w[0], w[5], w[10], w[15]); QR(w[1], w[6], w[11], w[12]);
        QR(w[2], w[7], w[8],  w[13]); QR(w[3], w[4], w[9],  w[14]);
    }
    for (int i = 0; i < 16; i++) store32_le(out + 4 * i, w[i] + st[i]);
}

static void chacha20_xor(const uint8_t key[32], uint32_t counter, const uint8_t nonce[12],
                         const uint8_t *in, uint8_t *out, size_t len) {
    uint8_t ks[64];
    size_t pos = 0;
    while (pos < len) {
        chacha20_block(key, counter++, nonce, ks);
        size_t n = (len - pos < 64) ? (len - pos) : 64;
        for (size_t i = 0; i < n; i++) out[pos + i] = in[pos + i] ^ ks[i];
        pos += n;
    }
    memset(ks, 0, sizeof(ks));
}

/* Poly1305 (Donna 32-bit limbs, RFC 8439 compliant) */
static void poly1305_mac(const uint8_t otk[32], const uint8_t *msg, size_t len, uint8_t tag[16]) {
    uint32_t r0 = (load32_le(otk + 0)) & 0x3ffffff;
    uint32_t r1 = (load32_le(otk + 3) >> 2) & 0x3ffff03;
    uint32_t r2 = (load32_le(otk + 6) >> 4) & 0x3ffc0ff;
    uint32_t r3 = (load32_le(otk + 9) >> 6) & 0x3f03fff;
    uint32_t r4 = (load32_le(otk + 12) >> 8) & 0x00fffff;

    uint32_t s1 = r1 * 5, s2 = r2 * 5, s3 = r3 * 5, s4 = r4 * 5;
    uint32_t h0 = 0, h1 = 0, h2 = 0, h3 = 0, h4 = 0;

    size_t pos = 0;
    while (pos < len) {
        uint8_t blk[16];
        size_t n = (len - pos < 16) ? (len - pos) : 16;
        memset(blk, 0, 16);
        memcpy(blk, msg + pos, n);
        uint32_t hibit = (n == 16) ? (1U << 24) : 0;
        if (n < 16) blk[n] = 1;

        h0 += (load32_le(blk + 0)) & 0x3ffffff;
        h1 += (load32_le(blk + 3) >> 2) & 0x3ffffff;
        h2 += (load32_le(blk + 6) >> 4) & 0x3ffffff;
        h3 += (load32_le(blk + 9) >> 6) & 0x3ffffff;
        h4 += (load32_le(blk + 12) >> 8) | hibit;

        uint64_t d0 = (uint64_t)h0*r0 + (uint64_t)h1*s4 + (uint64_t)h2*s3 + (uint64_t)h3*s2 + (uint64_t)h4*s1;
        uint64_t d1 = (uint64_t)h0*r1 + (uint64_t)h1*r0 + (uint64_t)h2*s4 + (uint64_t)h3*s3 + (uint64_t)h4*s2;
        uint64_t d2 = (uint64_t)h0*r2 + (uint64_t)h1*r1 + (uint64_t)h2*r0 + (uint64_t)h3*s4 + (uint64_t)h4*s3;
        uint64_t d3 = (uint64_t)h0*r3 + (uint64_t)h1*r2 + (uint64_t)h2*r1 + (uint64_t)h3*r0 + (uint64_t)h4*s4;
        uint64_t d4 = (uint64_t)h0*r4 + (uint64_t)h1*r3 + (uint64_t)h2*r2 + (uint64_t)h3*r1 + (uint64_t)h4*r0;

        uint32_t c;
        c = (uint32_t)(d0 >> 26); h0 = (uint32_t)d0 & 0x3ffffff; d1 += c;
        c = (uint32_t)(d1 >> 26); h1 = (uint32_t)d1 & 0x3ffffff; d2 += c;
        c = (uint32_t)(d2 >> 26); h2 = (uint32_t)d2 & 0x3ffffff; d3 += c;
        c = (uint32_t)(d3 >> 26); h3 = (uint32_t)d3 & 0x3ffffff; d4 += c;
        c = (uint32_t)(d4 >> 26); h4 = (uint32_t)d4 & 0x3ffffff; h0 += c * 5;
        c = h0 >> 26; h0 &= 0x3ffffff; h1 += c;
        pos += n;
    }

    uint32_t c = h1 >> 26; h1 &= 0x3ffffff; h2 += c;
    c = h2 >> 26; h2 &= 0x3ffffff; h3 += c;
    c = h3 >> 26; h3 &= 0x3ffffff; h4 += c;
    c = h4 >> 26; h4 &= 0x3ffffff; h0 += c * 5;
    c = h0 >> 26; h0 &= 0x3ffffff; h1 += c;

    uint32_t g0 = h0 + 5; c = g0 >> 26; g0 &= 0x3ffffff;
    uint32_t g1 = h1 + c; c = g1 >> 26; g1 &= 0x3ffffff;
    uint32_t g2 = h2 + c; c = g2 >> 26; g2 &= 0x3ffffff;
    uint32_t g3 = h3 + c; c = g3 >> 26; g3 &= 0x3ffffff;
    uint32_t g4 = h4 + c - (1U << 26);

    uint32_t mask = (g4 >> 31) - 1;
    g0 &= mask; g1 &= mask; g2 &= mask; g3 &= mask; g4 &= mask;
    mask = ~mask;
    h0 = (h0 & mask) | g0; h1 = (h1 & mask) | g1; h2 = (h2 & mask) | g2;
    h3 = (h3 & mask) | g3; h4 = (h4 & mask) | g4;

    uint64_t f0 = ((uint64_t)(h0 | (h1 << 26)) & 0xffffffffULL) + load32_le(otk + 16);
    uint64_t f1 = ((uint64_t)((h1 >> 6) | (h2 << 20)) & 0xffffffffULL) + load32_le(otk + 20) + (f0 >> 32);
    uint64_t f2 = ((uint64_t)((h2 >> 12) | (h3 << 14)) & 0xffffffffULL) + load32_le(otk + 24) + (f1 >> 32);
    uint64_t f3 = ((uint64_t)((h3 >> 18) | (h4 << 8)) & 0xffffffffULL) + load32_le(otk + 28) + (f2 >> 32);

    store32_le(tag + 0, (uint32_t)f0);
    store32_le(tag + 4, (uint32_t)f1);
    store32_le(tag + 8, (uint32_t)f2);
    store32_le(tag + 12, (uint32_t)f3);
}

static int verify_and_decrypt(const uint8_t key[32], const uint8_t nonce[12],
                              const uint8_t *ct, size_t ct_len, const uint8_t expected_tag[16],
                              uint8_t **out_buf) {
    uint8_t otk_block[64];
    chacha20_block(key, 0, nonce, otk_block);

    size_t pad = (16 - (ct_len % 16)) % 16;
    size_t mac_len = ct_len + pad + 16;
    uint8_t *mac_in = (uint8_t *)calloc(1, mac_len);
    if (!mac_in) return -1;
    memcpy(mac_in, ct, ct_len);
    store64_le(mac_in + ct_len + pad, 0);
    store64_le(mac_in + ct_len + pad + 8, (uint64_t)ct_len);

    uint8_t computed[16];
    poly1305_mac(otk_block, mac_in, mac_len, computed);
    memset(otk_block, 0, sizeof(otk_block));
    free(mac_in);

    uint8_t diff = 0;
    for (int i = 0; i < 16; i++) diff |= (uint8_t)(computed[i] ^ expected_tag[i]);
    if (diff != 0) return -2;

    uint8_t *pt = (uint8_t *)malloc(ct_len + 1);
    if (!pt) return -1;
    chacha20_xor(key, 1, nonce, ct, pt, ct_len);
    pt[ct_len] = 0;
    *out_buf = pt;
    return 0;
}

static int write_all(int fd, const uint8_t *buf, size_t len) {
    size_t written = 0;
    while (written < len) {
        ssize_t n = write(fd, buf + written, len - written);
        if (n <= 0) return -1;
        written += (size_t)n;
    }
    return 0;
}

int main(int argc, char **argv) {
    const char *mode = (argc >= 2) ? argv[1] : "bot";

    uint8_t key[32];
    for (int i = 0; i < 32; i++) {
        key[i] = (uint8_t)(KEY_A[i] ^ KEY_B[i]);
    }

    uint8_t *payload = NULL;
    if (verify_and_decrypt(key, PAYLOAD_NONCE, PAYLOAD_CT, sizeof(PAYLOAD_CT), PAYLOAD_TAG, &payload) != 0) {
        fprintf(stderr, "Integrity verification failed.\n");
        memset(key, 0, sizeof(key));
        return 99;
    }

    uint8_t *boot_code = NULL;
    if (verify_and_decrypt(key, BOOT_NONCE, BOOT_CT, sizeof(BOOT_CT), BOOT_TAG, &boot_code) != 0) {
        fprintf(stderr, "Bootstrap verification failed.\n");
        memset(key, 0, sizeof(key));
        free(payload);
        return 99;
    }
    memset(key, 0, sizeof(key));

    int fds[2];
    if (pipe(fds) != 0) {
        perror("pipe");
        return 96;
    }

    pid_t pid = fork();
    if (pid < 0) {
        perror("fork");
        return 95;
    }
    if (pid == 0) {
        close(fds[0]);
        uint8_t hdr[4];
        store32_le(hdr, (uint32_t)sizeof(PAYLOAD_CT));
        write_all(fds[1], hdr, 4);
        write_all(fds[1], payload, sizeof(PAYLOAD_CT));
        memset(payload, 0, sizeof(PAYLOAD_CT));
        close(fds[1]);
        _exit(0);
    }

    close(fds[1]);
    memset(payload, 0, sizeof(PAYLOAD_CT));
    free(payload);

    const char *pybin = getenv("VERTEX_PYTHON_BIN");
    if (!pybin || !pybin[0]) {
        if (access("/opt/vertex-incus-bot/.venv/bin/python", X_OK) == 0) {
            pybin = "/opt/vertex-incus-bot/.venv/bin/python";
        } else {
            pybin = "/usr/bin/python3";
        }
    }

    char fd_str[16];
    snprintf(fd_str, sizeof(fd_str), "%d", fds[0]);

    int extra = (argc > 2) ? (argc - 2) : 0;
    char **py_argv = (char **)calloc((size_t)(extra + 6), sizeof(char *));
    if (!py_argv) return 94;
    py_argv[0] = (char *)pybin;
    py_argv[1] = "-c";
    py_argv[2] = (char *)boot_code;
    py_argv[3] = fd_str;
    py_argv[4] = (char *)mode;
    for (int i = 0; i < extra; i++) {
        py_argv[5 + i] = argv[2 + i];
    }
    py_argv[5 + extra] = NULL;

    execv(pybin, py_argv);
    perror("execv");
    return 93;
}
'''


def main() -> None:
    if not SRC_DIR.exists():
        raise SystemExit(f"Source directory not found: {SRC_DIR}")

    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    OUT_TARBALL.parent.mkdir(parents=True, exist_ok=True)

    payload_zip = pack_python_zip()
    print(f"Packed Python payload zip: {len(payload_zip):,} bytes")

    key = secrets.token_bytes(32)
    mask = secrets.token_bytes(32)
    key_a = bytes(k ^ m for k, m in zip(key, mask))
    key_b = mask

    payload_nonce = secrets.token_bytes(12)
    payload_ct, payload_tag = aead_encrypt(key, payload_nonce, payload_zip)

    boot_nonce = secrets.token_bytes(12)
    boot_ct, boot_tag = aead_encrypt(key, boot_nonce, BOOTSTRAP_PY.encode("utf-8"))

    arrays = "\n\n".join([
        _c_array("KEY_A", key_a),
        _c_array("KEY_B", key_b),
        _c_array("PAYLOAD_NONCE", payload_nonce),
        _c_array("PAYLOAD_TAG", payload_tag),
        _c_array("PAYLOAD_CT", payload_ct),
        _c_array("BOOT_NONCE", boot_nonce),
        _c_array("BOOT_TAG", boot_tag),
        _c_array("BOOT_CT", boot_ct),
    ])

    c_path = BUILD_DIR / "launcher.c"
    bin_path = BUILD_DIR / "vertex-incus-runner"
    c_path.write_text(LAUNCHER_C_TEMPLATE.replace("__ARRAYS__", arrays), encoding="utf-8")

    # Compile statically for universal Linux x86_64 compatibility (Ubuntu 22.04/24.04, Debian 11/12+)
    if os.name == "posix":
        print("Compiling statically-linked stripped ELF launcher via gcc...")
        subprocess.run(
            ["gcc", "-static", "-O2", "-s", "-Wall", "-Wextra", str(c_path), "-o", str(bin_path)],
            check=True,
        )
    else:
        wsl_c = subprocess.check_output(["wsl", "wslpath", "-u", str(c_path)], text=True).strip()
        wsl_bin = subprocess.check_output(["wsl", "wslpath", "-u", str(bin_path)], text=True).strip()
        print("Compiling statically-linked stripped ELF launcher via WSL gcc...")
        subprocess.run(
            ["wsl", "gcc", "-static", "-O2", "-s", "-Wall", "-Wextra", wsl_c, "-o", wsl_bin],
            check=True,
        )
    print(f"Compiled {bin_path.name}: {bin_path.stat().st_size:,} bytes")

    # Package final tarball for Vertex Panel distribution (zero .py files!)
    with tarfile.open(OUT_TARBALL, "w:gz") as tf:
        info = tarfile.TarInfo("vertex-incus-runner")
        data = bin_path.read_bytes()
        info.size = len(data)
        info.mode = 0o700
        tf.addfile(info, io.BytesIO(data))

        # Include requirements + VMGuard config/logrotate (no .py source!)
        extra_files = [
            (SRC_DIR / "bot" / "requirements.txt", "requirements-bot.txt", 0o644),
            (SRC_DIR / "guard" / "requirements.txt", "requirements-guard.txt", 0o644),
            (SRC_DIR / "guard" / "config.yaml", "vmguard-config.yaml", 0o644),
            (SRC_DIR / "guard" / "vmguard.logrotate", "vmguard.logrotate", 0o644),
        ]
        for src_p, arcname, mode in extra_files:
            raw = src_p.read_bytes().replace(b"\r\n", b"\n")
            ti = tarfile.TarInfo(arcname)
            ti.size = len(raw)
            ti.mode = mode
            tf.addfile(ti, io.BytesIO(raw))

    print(f"Wrote {OUT_TARBALL} ({OUT_TARBALL.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
