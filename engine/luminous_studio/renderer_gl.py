"""
Headless ModernGL 3D ASCII renderer for Luminous Studio.

Renders an array of per-cell attributes `(depth, luma, glyph_slot, is_edge, rgb)`
as depth-sorted instanced 3D quads with perspective camera presets (`dolly`,
`orbit`, `parallax`, `fly-in`), depth fog, mip-sampled optical Depth of Field,
separable multi-scale HDR bloom, optional 2x supersampling (`cinema` 4K60), and
particle-assembled English / shaped RTL Arabic title glyphs.
"""
from __future__ import annotations

import math
import os
from typing import Iterable

import moderngl
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from kernels.numpy_kernels import EDGE_GLYPHS, TONE_RAMP
from engine.luminous_studio.config import StyleProfile


ALL_GLYPHS = list(TONE_RAMP) + list(EDGE_GLYPHS)
ATLAS_COLS = 8
ATLAS_ROWS = 4
ATLAS_CELL = 64

MONO_FONT_CANDIDATES = [
    r"C:\Windows\Fonts\consolab.ttf",
    r"C:\Windows\Fonts\courbd.ttf",
    r"C:\Windows\Fonts\lucon.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
]

FULLSCREEN_VERT = """
#version 330
in vec2 a_pos;
out vec2 v_uv;
void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
}
"""

BACKDROP_FRAG = """
#version 330
in vec2 v_uv;
out vec4 fragColor;
uniform vec3 u_bg_rgb;
uniform vec3 u_fog_rgb;
void main() {
    float g = smoothstep(0.0, 1.0, v_uv.y);
    float rad = length((v_uv - vec2(0.5, 0.45)) * vec2(1.25, 1.0));
    vec3 col = mix(u_fog_rgb * 0.65, u_bg_rgb, clamp(rad * 1.15, 0.0, 1.0));
    col = mix(col, u_bg_rgb * 0.72, g * 0.45);
    fragColor = vec4(col, 1.0);
}
"""

GLYPH_VERT = """
#version 330
in vec2 a_corner;      // [-0.5, 0.5]^2
in vec2 a_grid_ndc;    // (x_ndc, y_ndc) in [-1, 1] at nominal z
in float a_depth;      // [0, 1.15], 1.0 = near subject, 0.0 = far bg
in float a_glyph_id;   // [0..16]
in float a_luma;       // [0..1]
in float a_is_edge;    // 0.0 or 1.0
in float a_title_mix;  // 0.0 (scene) or >0 (title particle)
in vec3 a_rgb;         // enhanced source RGB

uniform mat4 u_mvp;
uniform float u_aspect;
uniform float u_tan_half_fov;
uniform float u_cell_scale_x;
uniform float u_cell_scale_y;
uniform float u_focus_depth;
uniform float u_time_sec;
uniform float u_assemble;

out vec2 v_atlas_uv;
out vec3 v_color;
out float v_alpha;
out float v_coc;
out float v_glow;
out float v_depth_n;
out float v_is_title;

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

void main() {
    // Map normalized disparity [0..1] into world depth [-2.45 .. -1.25]
    float d = clamp(a_depth, 0.0, 1.2);
    float z_world = -mix(2.45, 1.25, d);

    // Overscan scene grid slightly (1.16x) so gentle 2.5D orbit/parallax never reveals frame borders
    float half_h = abs(z_world) * u_tan_half_fov;
    float half_w = half_h * u_aspect;
    float cover = (a_title_mix > 0.05) ? 0.94 : 1.15;

    vec3 center = vec3(a_grid_ndc.x * half_w * cover, a_grid_ndc.y * half_h * cover, z_world);

    // Title particle assembly spiral into connected calligraphy words
    if (a_title_mix > 0.05) {
        float h1 = hash12(a_grid_ndc * 31.7);
        float h2 = hash12(a_grid_ndc * 57.3 + 4.1);
        float scatter = (1.0 - u_assemble);
        float ang = h1 * 6.283185 + scatter * 3.8;
        center.x += cos(ang) * scatter * 0.30;
        center.y += sin(ang) * scatter * 0.18 + sin(u_time_sec * 1.9 + h2 * 6.2831) * 0.003;
        center.z += scatter * 0.38;
    }

    float focus_dist = abs(a_depth - u_focus_depth);
    float coc = a_title_mix > 0.05 ? 0.0 : clamp((focus_dist - 0.14) * 1.55, 0.0, 1.0);
    float dof_expand = 1.0 + coc * 0.55;

    float qw = u_cell_scale_x * half_w * cover * dof_expand;
    float qh = u_cell_scale_y * half_h * cover * dof_expand;

    vec3 world_pos = center + vec3(a_corner.x * qw, a_corner.y * qh, 0.0);
    gl_Position = u_mvp * vec4(world_pos, 1.0);

    // Atlas lookup (Pillow top-to-bottom raw upload => py=0 is v=0)
    int gid = int(floor(a_glyph_id + 0.5));
    int col = gid - (gid / 8) * 8;
    int row = gid / 8;
    float u0 = float(col) / 8.0;
    float u1 = float(col + 1) / 8.0;
    float v_top = float(row) / 4.0;
    float v_bot = float(row + 1) / 4.0;
    vec2 q_uv = a_corner + 0.5;
    v_atlas_uv = vec2(mix(u0, u1, q_uv.x), mix(v_bot, v_top, q_uv.y));

    v_color = a_rgb;
    v_alpha = clamp(max(a_luma, a_title_mix), 0.0, 1.0);
    v_coc = coc;
    v_glow = clamp(a_is_edge * 0.90 + a_title_mix * 0.45 + smoothstep(0.50, 1.0, a_luma) * 0.55, 0.0, 1.4);
    v_depth_n = clamp(d, 0.0, 1.0);
    v_is_title = a_title_mix;
}
"""

GLYPH_FRAG = """
#version 330
in vec2 v_atlas_uv;
in vec3 v_color;
in float v_alpha;
in float v_coc;
in float v_glow;
in float v_depth_n;
in float v_is_title;

out vec4 fragColor;

uniform sampler2D u_atlas;
uniform vec3 u_fog_rgb;
uniform vec3 u_shadow_tint;
uniform vec3 u_rim_rgb;
uniform float u_tint_strength;
uniform float u_edge_boost;
uniform float u_fog_density;

void main() {
    vec2 rg = textureLod(u_atlas, v_atlas_uv, v_coc * 2.0).rg;
    float core = rg.r;
    float halo = rg.g;

    float signal = core * 1.20 + halo * (0.36 + v_glow * 0.30 + v_coc * 0.32);
    if (signal < 0.008) {
        discard;
    }

    // Stylize palette: foreground pops warmer/crisper, edges catch rim_rgb
    vec3 base_col = mix(v_color, u_shadow_tint * (0.42 + 0.85 * v_alpha), u_tint_strength);
    vec3 rimmed = mix(base_col, u_rim_rgb, clamp(v_glow * 0.52 * u_edge_boost, 0.0, 0.88));
    if (v_is_title > 0.05) {
        rimmed = mix(u_rim_rgb, vec3(1.0, 0.96, 0.99), 0.36);
    }

    // Soft depth fog attenuates distant planes while foreground subjects pop cleanly
    vec3 fogged = mix(trimmed_col(rimmed), u_fog_rgb, clamp((1.0 - v_depth_n) * 0.42 * u_fog_density, 0.0, 0.72));
    float depth_pop = (v_is_title > 0.05) ? 0.76 : mix(0.84, 1.32, v_depth_n);
    float energy = (v_is_title > 0.05)
        ? ((0.42 + 0.78 * pow(v_alpha, 0.85)) * depth_pop)
        : ((0.30 + 1.32 * pow(v_alpha, 0.80)) * depth_pop * (1.0 + v_glow * 0.28));
    vec3 hdr = fogged * energy * signal;

    // Subtle dark backing cell alpha ensures foreground glyphs cleanly occlude bright bg
    float out_a = clamp(max(core * 0.96, halo * 0.58) * (0.48 + 0.52 * v_alpha), 0.0, 1.0);
    fragColor = vec4(hdr, out_a);
}
""".replace("trimmed_col(rimmed)", "rimmed")

BRIGHT_FRAG = """
#version 330
in vec2 v_uv;
out vec4 fragColor;
uniform sampler2D u_tex;
void main() {
    vec3 c = texture(u_tex, v_uv).rgb;
    float lum = max(max(c.r, c.g), c.b);
    float w = smoothstep(0.42, 1.15, lum);
    fragColor = vec4(c * w, 1.0);
}
"""

BLUR_FRAG = """
#version 330
in vec2 v_uv;
out vec4 fragColor;
uniform sampler2D u_tex;
uniform vec2 u_dir;
void main() {
    vec3 sum = texture(u_tex, v_uv).rgb * 0.227027;
    sum += texture(u_tex, v_uv + u_dir * 1.384615).rgb * 0.316216;
    sum += texture(u_tex, v_uv - u_dir * 1.384615).rgb * 0.316216;
    sum += texture(u_tex, v_uv + u_dir * 3.230769).rgb * 0.070270;
    sum += texture(u_tex, v_uv - u_dir * 3.230769).rgb * 0.070270;
    fragColor = vec4(sum, 1.0);
}
"""

COMPOSITE_FRAG = """
#version 330
in vec2 v_uv;
out vec4 fragColor;
uniform sampler2D u_scene;
uniform sampler2D u_bloom_a;
uniform sampler2D u_bloom_b;
uniform float u_bloom_gain;

vec3 aces_tonemap(vec3 x) {
    float a = 2.51;
    float b = 0.03;
    float c = 2.43;
    float d = 0.59;
    float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
    vec3 scene = texture(u_scene, v_uv).rgb;
    vec3 bloom = texture(u_bloom_a, v_uv).rgb * 0.65 + texture(u_bloom_b, v_uv).rgb * 0.85;
    vec3 hdr = scene + bloom * u_bloom_gain;

    // Gentle vignette for theatrical depth framing
    vec2 q = v_uv * 2.0 - 1.0;
    float vig = clamp(1.0 - dot(q * vec2(0.42, 0.48), q * vec2(0.42, 0.48)) * 0.36, 0.65, 1.0);
    vec3 mapped = aces_tonemap(hdr * vig * 1.12);
    vec3 srgb = pow(mapped, vec3(1.0 / 2.2));
    fragColor = vec4(srgb, 1.0);
}
"""


def _pick_mono_font(px_size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for p in MONO_FONT_CANDIDATES:
        if os.path.isfile(p):
            try:
                return ImageFont.truetype(p, px_size)
            except OSError:
                continue
    return ImageFont.load_default()


def build_glyph_atlas_bytes() -> tuple[bytes, int, int]:
    """Rasterize crisp + Gaussian-halo glyph atlas into RG8 bytes `(512x256x2)`."""
    w = ATLAS_COLS * ATLAS_CELL
    h = ATLAS_ROWS * ATLAS_CELL
    core_img = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(core_img)
    font = _pick_mono_font(int(ATLAS_CELL * 0.74))

    for idx, ch in enumerate(ALL_GLYPHS):
        if not ch or ch == " ":
            continue
        col = idx % ATLAS_COLS
        row = idx // ATLAS_COLS
        cx = col * ATLAS_CELL + ATLAS_CELL * 0.5
        cy = row * ATLAS_CELL + ATLAS_CELL * 0.5
        bbox = draw.textbbox((0, 0), ch, font=font)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        tx = cx - tw * 0.5 - bbox[0]
        ty = cy - th * 0.5 - bbox[1]
        draw.text((tx, ty), ch, fill=255, font=font)

    halo_img = core_img.filter(ImageFilter.GaussianBlur(radius=4.8))
    core_np = np.asarray(core_img, dtype=np.uint8)
    halo_np = np.clip(np.asarray(halo_img, dtype=np.float32) * 1.45, 0, 255).astype(np.uint8)
    rg = np.stack([core_np, halo_np], axis=-1)
    return np.ascontiguousarray(rg).tobytes(), w, h


def _perspective(fov_y_deg: float, aspect: float, near: float, far: float) -> np.ndarray:
    f = 1.0 / math.tan(math.radians(fov_y_deg) * 0.5)
    m = np.zeros((4, 4), dtype=np.float32)
    m[0, 0] = f / aspect
    m[1, 1] = f
    m[2, 2] = (far + near) / (near - far)
    m[2, 3] = (2.0 * far * near) / (near - far)
    m[3, 2] = -1.0
    return m


def _look_at(eye: np.ndarray, target: np.ndarray, up: np.ndarray) -> np.ndarray:
    fwd = target - eye
    fwd = fwd / max(float(np.linalg.norm(fwd)), 1e-6)
    side = np.cross(fwd, up)
    side = side / max(float(np.linalg.norm(side)), 1e-6)
    up_v = np.cross(side, fwd)

    m = np.eye(4, dtype=np.float32)
    m[0, :3] = side
    m[1, :3] = up_v
    m[2, :3] = -fwd
    m[0, 3] = -float(np.dot(side, eye))
    m[1, 3] = -float(np.dot(up_v, eye))
    m[2, 3] = float(np.dot(fwd, eye))
    return m


def compute_camera_mvp(
    preset: str,
    tau: float,
    aspect: float,
    loop: bool = False,
    fov_y_deg: float = 46.0,
) -> np.ndarray:
    """Compute column-major OpenGL MVP matrix for gentle, hole-free 2.5D camera motion."""
    target = np.array([0.0, 0.0, -1.62], dtype=np.float32)
    up = np.array([0.0, 1.0, 0.0], dtype=np.float32)
    p = preset.lower().strip()

    if p == "dolly":
        phase = 0.5 - 0.5 * math.cos(2.0 * math.pi * tau) if loop else (0.5 - 0.5 * math.cos(math.pi * tau))
        eye = np.array([
            0.03 * math.sin(2.0 * math.pi * tau),
            0.014 * math.sin(2.0 * math.pi * tau),
            0.22 - 0.44 * phase,
        ], dtype=np.float32)
    elif p == "orbit":
        theta = math.radians(4.8) * (math.sin(2.0 * math.pi * tau) if loop else math.sin((tau - 0.5) * math.pi))
        phi = math.radians(1.6) * math.sin(2.0 * math.pi * tau)
        radius = 1.62
        eye = np.array([
            target[0] + radius * math.sin(theta),
            target[1] + radius * math.sin(phi),
            target[2] + radius * math.cos(theta) * math.cos(phi),
        ], dtype=np.float32)
    elif p == "parallax":
        phase_t = 2.0 * math.pi * tau
        eye = np.array([
            0.11 * math.sin(phase_t),
            0.045 * math.cos(phase_t),
            0.02 * math.sin(phase_t),
        ], dtype=np.float32)
    elif p == "fly-in":
        if loop:
            s = 0.5 - 0.5 * math.cos(2.0 * math.pi * tau)
        else:
            t_c = max(0.0, min(1.0, tau))
            s = t_c * t_c * (3.0 - 2.0 * t_c)
        eye = np.array([
            -0.16 * (1.0 - s) + 0.02 * s,
            0.10 * (1.0 - s) - 0.01 * s,
            0.50 * (1.0 - s) - 0.16 * s,
        ], dtype=np.float32)
    else:
        eye = np.array([0.0, 0.0, 0.0], dtype=np.float32)

    proj = _perspective(fov_y_deg, aspect, 0.1, 20.0)
    view = _look_at(eye, target, up)
    return (proj @ view).astype(np.float32)


def _create_standalone_context() -> moderngl.Context:
    attempts = [
        {"require": 330},
        {"require": 330, "backend": "egl"},
        {},
    ]
    last_err: Exception | None = None
    for kw in attempts:
        try:
            return moderngl.create_standalone_context(**kw)
        except Exception as exc:  # pragma: no cover - platform fallback
            last_err = exc
    raise RuntimeError(f"Failed to initialize headless OpenGL context: {last_err}")


class Ascii3DRenderer:
    """Persistent GPU ModernGL renderer for one Studio render job."""

    def __init__(
        self,
        out_w: int,
        out_h: int,
        grid_cols: int,
        grid_rows: int,
        style: StyleProfile,
        supersample: int = 1,
    ) -> None:
        self.out_w = out_w
        self.out_h = out_h
        self.grid_cols = grid_cols
        self.grid_rows = grid_rows
        self.style = style
        self.aspect = out_w / float(out_h)
        self.fov_y_deg = 46.0
        self.tan_half_fov = math.tan(math.radians(self.fov_y_deg) * 0.5)

        self.ctx = _create_standalone_context()
        self.ss = max(1, supersample)

        # Allocate HDR scene FBO (with graceful SS=1 fallback if VRAM tight)
        while True:
            self.scene_w = out_w * self.ss
            self.scene_h = out_h * self.ss
            try:
                self.scene_tex = self.ctx.texture((self.scene_w, self.scene_h), 4, dtype="f2")
                self.scene_tex.filter = (moderngl.LINEAR, moderngl.LINEAR)
                self.scene_fbo = self.ctx.framebuffer([self.scene_tex])
                break
            except Exception:
                if self.ss > 1:
                    self.ss = 1
                else:
                    raise

        bw_a, bh_a = max(160, out_w // 2), max(90, out_h // 2)
        bw_b, bh_b = max(80, out_w // 4), max(45, out_h // 4)
        self.bloom_a1 = self.ctx.texture((bw_a, bh_a), 4, dtype="f2")
        self.bloom_a2 = self.ctx.texture((bw_a, bh_a), 4, dtype="f2")
        self.bloom_b1 = self.ctx.texture((bw_b, bh_b), 4, dtype="f2")
        self.bloom_b2 = self.ctx.texture((bw_b, bh_b), 4, dtype="f2")
        for t in (self.bloom_a1, self.bloom_a2, self.bloom_b1, self.bloom_b2):
            t.filter = (moderngl.LINEAR, moderngl.LINEAR)
            t.repeat_x = False
            t.repeat_y = False

        self.fbo_a1 = self.ctx.framebuffer([self.bloom_a1])
        self.fbo_a2 = self.ctx.framebuffer([self.bloom_a2])
        self.fbo_b1 = self.ctx.framebuffer([self.bloom_b1])
        self.fbo_b2 = self.ctx.framebuffer([self.bloom_b2])

        self.final_tex = self.ctx.texture((out_w, out_h), 4, dtype="f1")
        self.final_fbo = self.ctx.framebuffer([self.final_tex])

        # Atlas texture (RG8 + mipmaps)
        atlas_bytes, aw, ah = build_glyph_atlas_bytes()
        self.atlas_tex = self.ctx.texture((aw, ah), 2, data=atlas_bytes)
        self.atlas_tex.build_mipmaps()
        self.atlas_tex.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR)
        self.atlas_tex.repeat_x = False
        self.atlas_tex.repeat_y = False

        # Programs & geometries
        self.prog_bg = self.ctx.program(vertex_shader=FULLSCREEN_VERT, fragment_shader=BACKDROP_FRAG)
        self.prog_glyph = self.ctx.program(vertex_shader=GLYPH_VERT, fragment_shader=GLYPH_FRAG)
        self.prog_bright = self.ctx.program(vertex_shader=FULLSCREEN_VERT, fragment_shader=BRIGHT_FRAG)
        self.prog_blur = self.ctx.program(vertex_shader=FULLSCREEN_VERT, fragment_shader=BLUR_FRAG)
        self.prog_comp = self.ctx.program(vertex_shader=FULLSCREEN_VERT, fragment_shader=COMPOSITE_FRAG)

        fs_quad = np.array([-1.0, -1.0, 1.0, -1.0, -1.0, 1.0, 1.0, 1.0], dtype=np.float32)
        self.fs_vbo = self.ctx.buffer(fs_quad.tobytes())
        self.vao_bg = self.ctx.vertex_array(self.prog_bg, [(self.fs_vbo, "2f", "a_pos")])
        self.vao_bright = self.ctx.vertex_array(self.prog_bright, [(self.fs_vbo, "2f", "a_pos")])
        self.vao_blur = self.ctx.vertex_array(self.prog_blur, [(self.fs_vbo, "2f", "a_pos")])
        self.vao_comp = self.ctx.vertex_array(self.prog_comp, [(self.fs_vbo, "2f", "a_pos")])

        cell_quad = np.array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5], dtype=np.float32)
        self.cell_vbo = self.ctx.buffer(cell_quad.tobytes())

        max_cells = grid_cols * grid_rows * 2
        self.instance_floats = 10  # x_ndc, y_ndc, depth, glyph_id, luma, is_edge, title_mix, r, g, b
        self.instance_vbo = self.ctx.buffer(reserve=max_cells * self.instance_floats * 4, dynamic=True)
        self.vao_glyph = self.ctx.vertex_array(
            self.prog_glyph,
            [
                (self.cell_vbo, "2f", "a_corner"),
                (
                    self.instance_vbo,
                    "2f 1f 1f 1f 1f 1f 3f/i",
                    "a_grid_ndc",
                    "a_depth",
                    "a_glyph_id",
                    "a_luma",
                    "a_is_edge",
                    "a_title_mix",
                    "a_rgb",
                ),
            ],
        )

        # Precompute grid NDC coordinates once
        xs = (2.0 * (np.arange(grid_cols, dtype=np.float32) + 0.5) / grid_cols) - 1.0
        ys = 1.0 - (2.0 * (np.arange(grid_rows, dtype=np.float32) + 0.5) / grid_rows)
        gx, gy = np.meshgrid(xs, ys)
        self.grid_ndc = np.stack([gx, gy], axis=-1).astype(np.float32)  # [H, W, 2]

        self._focus_ema: float | None = None

    def render_frame(
        self,
        depth: np.ndarray,
        luma: np.ndarray,
        tone_bin: np.ndarray,
        is_edge: np.ndarray,
        edge_slot: np.ndarray,
        color_rgb: np.ndarray,
        camera_preset: str,
        tau: float,
        time_sec: float,
        loop: bool = False,
        title_mask: np.ndarray | None = None,
    ) -> np.ndarray:
        """
        Render one frame and return contiguous `uint8[out_h, out_w, 3]` RGB buffer.
        """
        gh, gw = self.grid_rows, self.grid_cols
        n_ramp = len(TONE_RAMP)

        # Choose final glyph ID per cell: edge glyphs sit at [n_ramp .. n_ramp+4]
        glyph_id = np.where(is_edge, n_ramp + edge_slot, tone_bin).astype(np.float32)
        edge_f = is_edge.astype(np.float32)
        eff_luma = np.where(is_edge, np.clip(luma * 1.28 + 0.14, 0.0, 1.0), luma).astype(np.float32)

        # Track smooth focal plane depth around central subject
        ch0, ch1 = gh // 5, (gh * 4) // 5
        cw0, cw1 = gw // 5, (gw * 4) // 5
        focus_raw = float(np.percentile(depth[ch0:ch1, cw0:cw1], 78))
        if self._focus_ema is None:
            self._focus_ema = focus_raw
        else:
            self._focus_ema = 0.88 * self._focus_ema + 0.12 * focus_raw

        # Keep non-empty scene cells (`glyph_id > 0` or sufficient background glow)
        keep = (glyph_id > 0.5) | (eff_luma > 0.04) | (depth > 0.25)
        n_scene = int(np.count_nonzero(keep))

        scene_inst = np.empty((n_scene, self.instance_floats), dtype=np.float32)
        scene_inst[:, 0:2] = self.grid_ndc[keep]
        scene_inst[:, 2] = depth[keep]
        scene_inst[:, 3] = glyph_id[keep]
        scene_inst[:, 4] = eff_luma[keep]
        scene_inst[:, 5] = edge_f[keep]
        scene_inst[:, 6] = 0.0
        scene_inst[:, 7:10] = color_rgb[keep]

        # Back-to-front sort for clean alpha + DoF occlusion
        order = np.argsort(scene_inst[:, 2], kind="mergesort")
        scene_inst = scene_inst[order]

        # Append foreground particle-assembled title glyphs if requested
        if title_mask is not None and float(title_mask.max()) > 0.10:
            t_keep = title_mask > 0.14
            nt = int(np.count_nonzero(t_keep))
            if nt > 0:
                t_val = title_mask[t_keep]
                t_inst = np.empty((nt, self.instance_floats), dtype=np.float32)
                t_inst[:, 0:2] = self.grid_ndc[t_keep]
                t_inst[:, 2] = 1.06
                t_inst[:, 3] = np.clip(np.round(t_val * (n_ramp - 3) + 5.0), 5.0, n_ramp - 1).astype(np.float32)
                t_inst[:, 4] = np.clip(0.68 + t_val * 0.32, 0.0, 1.0)
                t_inst[:, 5] = 1.0
                t_inst[:, 6] = t_val
                t_inst[:, 7:10] = np.array(self.style.rim_rgb, dtype=np.float32)
                all_inst = np.concatenate([scene_inst, t_inst], axis=0)
            else:
                all_inst = scene_inst
        else:
            all_inst = scene_inst

        n_instances = int(all_inst.shape[0])
        self.instance_vbo.write(np.ascontiguousarray(all_inst, dtype=np.float32).tobytes())

        # Compute MVP + animation assembly factor
        mvp = compute_camera_mvp(camera_preset, tau, self.aspect, loop=loop, fov_y_deg=self.fov_y_deg)
        if loop:
            assemble = 1.0 - 0.15 * max(0.0, math.cos(2.0 * math.pi * tau) - 0.65) / 0.35
        else:
            t_a = min(1.0, max(0.0, time_sec / 0.65))
            assemble = 1.0 - pow(1.0 - t_a, 3.0)

        # 1. Backdrop gradient pass
        self.scene_fbo.use()
        self.ctx.viewport = (0, 0, self.scene_w, self.scene_h)
        self.ctx.disable(moderngl.BLEND)
        self.ctx.clear(*self.style.bg_rgb, 1.0)
        self.prog_bg["u_bg_rgb"].value = self.style.bg_rgb
        self.prog_bg["u_fog_rgb"].value = self.style.fog_rgb
        self.vao_bg.render(moderngl.TRIANGLE_STRIP)

        # 2. Instanced 3D glyphs pass
        if n_instances > 0:
            self.ctx.enable(moderngl.BLEND)
            self.ctx.blend_func = moderngl.SRC_ALPHA, moderngl.ONE_MINUS_SRC_ALPHA
            self.atlas_tex.use(location=0)
            self.prog_glyph["u_atlas"].value = 0
            self.prog_glyph["u_mvp"].write(mvp.T.tobytes())
            self.prog_glyph["u_aspect"].value = self.aspect
            self.prog_glyph["u_tan_half_fov"].value = self.tan_half_fov
            # Subtle quad oversizing closes tiny 2.5D silhouette seams cleanly
            self.prog_glyph["u_cell_scale_x"].value = 2.52 / gw
            self.prog_glyph["u_cell_scale_y"].value = 2.52 / gh
            self.prog_glyph["u_focus_depth"].value = self._focus_ema
            self.prog_glyph["u_time_sec"].value = time_sec
            self.prog_glyph["u_assemble"].value = assemble
            self.prog_glyph["u_fog_rgb"].value = self.style.fog_rgb
            self.prog_glyph["u_shadow_tint"].value = self.style.shadow_tint
            self.prog_glyph["u_rim_rgb"].value = self.style.rim_rgb
            self.prog_glyph["u_tint_strength"].value = self.style.tint_strength
            self.prog_glyph["u_edge_boost"].value = self.style.edge_boost
            self.prog_glyph["u_fog_density"].value = self.style.fog_density
            self.vao_glyph.render(moderngl.TRIANGLE_STRIP, instances=n_instances)

        self.ctx.disable(moderngl.BLEND)

        # 3. Dual-scale separable HDR bloom
        self.fbo_a1.use()
        self.ctx.viewport = (0, 0, self.bloom_a1.width, self.bloom_a1.height)
        self.scene_tex.use(location=0)
        self.prog_bright["u_tex"].value = 0
        self.vao_bright.render(moderngl.TRIANGLE_STRIP)

        self._blur_pass(self.bloom_a1, self.fbo_a2, (1.0 / self.bloom_a1.width, 0.0))
        self._blur_pass(self.bloom_a2, self.fbo_a1, (0.0, 1.0 / self.bloom_a1.height))

        self._blur_pass(self.bloom_a1, self.fbo_b1, (1.5 / self.bloom_b1.width, 0.0))
        self._blur_pass(self.bloom_b1, self.fbo_b2, (0.0, 1.5 / self.bloom_b1.height))

        # 4. ACES Tonemapping + Bloom composite + Supersample Resolve
        self.final_fbo.use()
        self.ctx.viewport = (0, 0, self.out_w, self.out_h)
        self.scene_tex.use(location=0)
        self.bloom_a1.use(location=1)
        self.bloom_b2.use(location=2)
        self.prog_comp["u_scene"].value = 0
        self.prog_comp["u_bloom_a"].value = 1
        self.prog_comp["u_bloom_b"].value = 2
        self.prog_comp["u_bloom_gain"].value = self.style.bloom_gain
        self.vao_comp.render(moderngl.TRIANGLE_STRIP)

        raw = self.final_fbo.read(components=3, alignment=1)
        arr = np.frombuffer(raw, dtype=np.uint8).reshape(self.out_h, self.out_w, 3)
        return np.ascontiguousarray(arr[::-1])

    def _blur_pass(
        self,
        src_tex: moderngl.Texture,
        dst_fbo: moderngl.Framebuffer,
        direction: tuple[float, float],
    ) -> None:
        dst_fbo.use()
        self.ctx.viewport = (0, 0, dst_fbo.width, dst_fbo.height)
        src_tex.use(location=0)
        self.prog_blur["u_tex"].value = 0
        self.prog_blur["u_dir"].value = direction
        self.vao_blur.render(moderngl.TRIANGLE_STRIP)

    def close(self) -> None:
        for obj in (
            self.vao_bg,
            self.vao_bright,
            self.vao_blur,
            self.vao_comp,
            self.vao_glyph,
            self.fs_vbo,
            self.cell_vbo,
            self.instance_vbo,
            self.scene_fbo,
            self.fbo_a1,
            self.fbo_a2,
            self.fbo_b1,
            self.fbo_b2,
            self.final_fbo,
            self.scene_tex,
            self.bloom_a1,
            self.bloom_a2,
            self.bloom_b1,
            self.bloom_b2,
            self.final_tex,
            self.atlas_tex,
            self.prog_bg,
            self.prog_glyph,
            self.prog_bright,
            self.prog_blur,
            self.prog_comp,
            self.ctx,
        ):
            try:
                obj.release()
            except Exception:
                pass
